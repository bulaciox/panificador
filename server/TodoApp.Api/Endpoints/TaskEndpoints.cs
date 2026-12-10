using Microsoft.EntityFrameworkCore;
using TodoApp.Api.Data;
using TodoApp.Api.Models;

namespace TodoApp.Api.Endpoints;

internal static class TaskEndpoints
{
    public static void MapTaskEndpoints(this RouteGroupBuilder api)
    {
        // Vista de un día: lo asignado a ese día, lo que se arrastra de días anteriores
        // (solo cuando miras hoy) y lo que se completó justo ese día.
        api.MapGet("/days/{date}", async (DateOnly date, TodoDbContext db) =>
        {
            var today = EndpointHelpers.Today();
            var excludedFolderIds = await EndpointHelpers.ExcludedFolderIdsAsync(db);
            var isToday = date == today;

            var roots = (await db.Tasks.AsNoTracking()
                .Where(t => !t.IsArchived
                            && t.ParentId == null
                            && t.HiddenOn != date
                            && (t.FolderId == null || !excludedFolderIds.Contains(t.FolderId.Value))
                            && ((t.ScheduledDate == date && t.CompletedOn == null)
                                || t.CompletedOn == date
                                || (isToday && t.ScheduledDate < date && t.CompletedOn == null)))
                .ToListAsync())
                .OrderBy(t => t.SortOrder)
                .ThenBy(t => t.CreatedAt)
                .ToList();

            var descendants = await EndpointHelpers.DescendantsOfAsync(
                db,
                roots.Select(r => r.Id).ToList(),
                excludeHiddenOn: date);

            var childrenByParent = TaskMapper.GroupChildren(descendants);
            var dtos = roots.Select(r => TaskMapper.ToDto(r, date, childrenByParent)).ToList();

            return Results.Ok(new DayDto(date, dtos));
        });

        // Lo que se ocultó "por hoy", para poder recuperarlo el mismo día.
        api.MapGet("/days/{date}/hidden", async (DateOnly date, TodoDbContext db) =>
        {
            var excludedFolderIds = await EndpointHelpers.ExcludedFolderIdsAsync(db);

            var hidden = await db.Tasks.AsNoTracking()
                .Where(t => !t.IsArchived && t.HiddenOn == date && t.ParentId == null
                            && (t.FolderId == null || !excludedFolderIds.Contains(t.FolderId.Value)))
                .OrderBy(t => t.ScheduledDate)
                .ToListAsync();

            var dtos = hidden
                .Select(t => TaskMapper.ToDto(t, date, new Dictionary<Guid, List<TodoTask>>()))
                .ToList();

            return Results.Ok(dtos);
        });

        // "Futuras": todo lo pendiente de días posteriores a hoy, agrupado por día.
        api.MapGet("/upcoming", async (TodoDbContext db) =>
        {
            var today = EndpointHelpers.Today();
            var excludedFolderIds = await EndpointHelpers.ExcludedFolderIdsAsync(db);

            var roots = await db.Tasks.AsNoTracking()
                .Where(t => !t.IsArchived
                            && t.ParentId == null
                            && t.CompletedOn == null
                            && t.ScheduledDate > today
                            && (t.FolderId == null || !excludedFolderIds.Contains(t.FolderId.Value)))
                .ToListAsync();

            var descendants = await EndpointHelpers.DescendantsOfAsync(db, roots.Select(r => r.Id).ToList());
            var childrenByParent = TaskMapper.GroupChildren(descendants);

            var groups = roots
                .GroupBy(t => t.ScheduledDate)
                .OrderBy(group => group.Key)
                .Select(group => new DayDto(
                    group.Key,
                    group.OrderBy(t => t.SortOrder).ThenBy(t => t.CreatedAt)
                         .Select(t => TaskMapper.ToDto(t, group.Key, childrenByParent))
                         .ToList()))
                .ToList();

            return Results.Ok(groups);
        });

        // Contadores de la barra lateral (solo tareas raíz para mantener coherencia con las listas).
        api.MapGet("/counts", async (TodoDbContext db) =>
        {
            var today = EndpointHelpers.Today();
            var excludedFolderIds = await EndpointHelpers.ExcludedFolderIdsAsync(db);

            var todayCount = await db.Tasks.AsNoTracking().CountAsync(t =>
                !t.IsArchived && t.ParentId == null && t.CompletedOn == null &&
                t.HiddenOn != today && t.ScheduledDate <= today &&
                (t.FolderId == null || !excludedFolderIds.Contains(t.FolderId.Value)));

            var upcoming = await db.Tasks.AsNoTracking().CountAsync(t =>
                !t.IsArchived && t.ParentId == null && t.CompletedOn == null &&
                t.ScheduledDate > today &&
                (t.FolderId == null || !excludedFolderIds.Contains(t.FolderId.Value)));

            var archived = await db.Tasks.AsNoTracking().CountAsync(t =>
                t.IsArchived && t.ParentId == null);

            var stale = await db.Tasks.AsNoTracking().CountAsync(t =>
                !t.IsArchived && t.ParentId == null && t.CompletedOn == null &&
                (t.FolderId == null || !excludedFolderIds.Contains(t.FolderId.Value)));

            return Results.Ok(new CountsDto(todayCount, upcoming, archived, stale));
        });

        // Carpeta "Archivo".
        api.MapGet("/archive", async (TodoDbContext db) =>
        {
            var archived = await db.Tasks.AsNoTracking().Where(t => t.IsArchived).ToListAsync();
            var childrenByParent = TaskMapper.GroupChildren(archived);
            var today = EndpointHelpers.Today();
            var archivedIds = archived.Select(a => a.Id).ToHashSet();

            // Raíz del archivo = tarea archivada cuyo padre no está archivado (o no tiene padre).
            var roots = archived
                .Where(t => t.ParentId is null || !archivedIds.Contains(t.ParentId.Value))
                .OrderByDescending(t => t.ArchivedAt)
                .Select(t => TaskMapper.ToDto(t, today, childrenByParent))
                .ToList();

            return Results.Ok(roots);
        });

        api.MapPost("/tasks", async (CreateTaskRequest req, TodoDbContext db) =>
        {
            if (string.IsNullOrWhiteSpace(req.Title))
                return Results.BadRequest(new { error = "El título no puede estar vacío." });

            TodoTask? parent = null;
            if (req.ParentId is Guid parentId)
            {
                parent = await db.Tasks.FindAsync(parentId);
                if (parent is null) return Results.NotFound(new { error = "La tarea padre no existe." });
            }

            // Las subtareas viven en el día y la carpeta de su tarea padre.
            var date = parent?.ScheduledDate ?? req.ScheduledDate ?? EndpointHelpers.Today();
            var folderId = parent is not null ? parent.FolderId : req.FolderId;

            if (folderId is Guid fid && !await db.Folders.AnyAsync(f => f.Id == fid))
                return Results.NotFound(new { error = "La carpeta no existe." });

            var maxSort = await db.Tasks
                .Where(t => t.ParentId == req.ParentId && t.ScheduledDate == date)
                .Select(t => (int?)t.SortOrder)
                .MaxAsync();

            var task = new TodoTask
            {
                Title = req.Title.Trim(),
                Notes = req.Notes,
                ScheduledDate = date,
                Priority = req.Priority ?? Priority.None,
                FolderId = folderId,
                ParentId = req.ParentId,
                SortOrder = maxSort is int m ? m + 1 : 0
            };

            db.Tasks.Add(task);
            await db.SaveChangesAsync();

            return Results.Created($"/api/tasks/{task.Id}",
                TaskMapper.ToDto(task, date, new Dictionary<Guid, List<TodoTask>>()));
        });

        api.MapPatch("/tasks/{id:guid}", async (Guid id, UpdateTaskRequest req, TodoDbContext db) =>
        {
            var task = await db.Tasks.FindAsync(id);
            if (task is null) return Results.NotFound();

            if (req.Title is not null)
            {
                if (string.IsNullOrWhiteSpace(req.Title))
                    return Results.BadRequest(new { error = "El título no puede estar vacío." });
                task.Title = req.Title.Trim();
            }

            if (req.Notes is not null) task.Notes = req.Notes;
            if (req.Priority is Priority p) task.Priority = p;

            // Reasignar a otro día arrastra también a las subtareas.
            if (req.ScheduledDate is DateOnly newDate && newDate != task.ScheduledDate)
            {
                task.ScheduledDate = newDate;
                task.HiddenOn = null;
                task.PlannedOn = null;
                task.StartTime = null;
                task.DurationMinutes = null;
                foreach (var child in await EndpointHelpers.DescendantsAsync(db, task.Id))
                {
                    child.ScheduledDate = newDate;
                    child.HiddenOn = null;
                    child.PlannedOn = null;
                    child.StartTime = null;
                    child.DurationMinutes = null;
                }
            }

            await db.SaveChangesAsync();
            return Results.Ok(await EndpointHelpers.LoadDtoAsync(db, task.Id, task.ScheduledDate));
        });

        api.MapPost("/tasks/{id:guid}/folder", async (Guid id, FolderRequest req, TodoDbContext db) =>
        {
            var task = await db.Tasks.FindAsync(id);
            if (task is null) return Results.NotFound();

            if (req.FolderId is Guid folderId && !await db.Folders.AnyAsync(f => f.Id == folderId))
                return Results.NotFound(new { error = "La carpeta no existe." });

            task.FolderId = req.FolderId;
            foreach (var child in await EndpointHelpers.DescendantsAsync(db, task.Id))
                child.FolderId = req.FolderId;

            await db.SaveChangesAsync();
            return Results.Ok(await EndpointHelpers.LoadDtoAsync(db, task.Id, task.ScheduledDate));
        });

        api.MapPost("/tasks/{id:guid}/complete", async (Guid id, DateRequest? req, TodoDbContext db) =>
        {
            var task = await db.Tasks.FindAsync(id);
            if (task is null) return Results.NotFound();

            var when = req?.Date ?? EndpointHelpers.Today();
            var now = DateTimeOffset.Now;
            task.CompletedOn = when;
            task.CompletedAt = now;

            foreach (var child in await EndpointHelpers.DescendantsAsync(db, task.Id))
            {
                if (child.CompletedOn is null)
                {
                    child.CompletedOn = when;
                    child.CompletedAt = now;
                }
            }

            await db.SaveChangesAsync();
            return Results.Ok(await EndpointHelpers.LoadDtoAsync(db, task.Id, when));
        });

        api.MapPost("/tasks/{id:guid}/uncomplete", async (Guid id, DateRequest? req, TodoDbContext db) =>
        {
            var task = await db.Tasks.FindAsync(id);
            if (task is null) return Results.NotFound();

            task.CompletedOn = null;
            task.CompletedAt = null;

            // Si una subtarea se reabre, sus padres no pueden seguir hechos.
            var parentId = task.ParentId;
            while (parentId is Guid pid)
            {
                var parent = await db.Tasks.FindAsync(pid);
                if (parent is null) break;
                parent.CompletedOn = null;
                parent.CompletedAt = null;
                parentId = parent.ParentId;
            }

            await db.SaveChangesAsync();
            return Results.Ok(await EndpointHelpers.LoadDtoAsync(db, task.Id, req?.Date ?? EndpointHelpers.Today()));
        });

        api.MapPost("/tasks/{id:guid}/archive", async (Guid id, TodoDbContext db) =>
        {
            var task = await db.Tasks.FindAsync(id);
            if (task is null) return Results.NotFound();

            var now = DateTimeOffset.Now;
            task.IsArchived = true;
            task.ArchivedAt = now;

            foreach (var child in await EndpointHelpers.DescendantsAsync(db, task.Id))
            {
                child.IsArchived = true;
                child.ArchivedAt = now;
            }

            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapPost("/tasks/{id:guid}/unarchive", async (Guid id, DateRequest? req, TodoDbContext db) =>
        {
            var task = await db.Tasks.FindAsync(id);
            if (task is null) return Results.NotFound();

            var date = req?.Date ?? EndpointHelpers.Today();
            task.IsArchived = false;
            task.ArchivedAt = null;
            task.HiddenOn = null;
            task.ScheduledDate = date;

            foreach (var child in await EndpointHelpers.DescendantsAsync(db, task.Id))
            {
                child.IsArchived = false;
                child.ArchivedAt = null;
                child.HiddenOn = null;
                child.ScheduledDate = date;
            }

            await db.SaveChangesAsync();
            return Results.Ok(await EndpointHelpers.LoadDtoAsync(db, task.Id, date));
        });

        api.MapPost("/tasks/{id:guid}/hide", async (Guid id, DateRequest? req, TodoDbContext db) =>
        {
            var task = await db.Tasks.FindAsync(id);
            if (task is null) return Results.NotFound();

            var date = req?.Date ?? EndpointHelpers.Today();
            task.HiddenOn = date;
            foreach (var child in await EndpointHelpers.DescendantsAsync(db, task.Id))
                child.HiddenOn = date;

            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapPost("/tasks/{id:guid}/unhide", async (Guid id, TodoDbContext db) =>
        {
            var task = await db.Tasks.FindAsync(id);
            if (task is null) return Results.NotFound();

            task.HiddenOn = null;
            foreach (var child in await EndpointHelpers.DescendantsAsync(db, task.Id))
                child.HiddenOn = null;

            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapPost("/tasks/{id:guid}/plan", async (Guid id, PlanRequest req, TodoDbContext db) =>
        {
            var task = await db.Tasks.FindAsync(id);
            if (task is null) return Results.NotFound();
            if (task.IsArchived) return Results.BadRequest(new { error = "Una tarea archivada no se puede planificar." });

            if (!TimeOnly.TryParseExact(req.StartTime, "HH:mm", out var startTime))
                return Results.BadRequest(new { error = "La hora de inicio no tiene el formato correcto (HH:mm)." });

            if (req.DurationMinutes < 5 || req.DurationMinutes > 720 || req.DurationMinutes % 5 != 0)
                return Results.BadRequest(new { error = "La duración debe ser un múltiplo de 5 entre 5 y 720 minutos." });

            var endMinutes = startTime.Hour * 60 + startTime.Minute + req.DurationMinutes;
            if (endMinutes > 1440)
                return Results.BadRequest(new { error = "El bloque no cabe en el día (cruza la medianoche)." });

            var date = req.Date ?? EndpointHelpers.Today();
            task.PlannedOn = date;
            task.StartTime = startTime;
            task.DurationMinutes = req.DurationMinutes;

            await db.SaveChangesAsync();
            return Results.Ok(await EndpointHelpers.LoadDtoAsync(db, task.Id, date));
        });

        api.MapPost("/tasks/{id:guid}/unplan", async (Guid id, TodoDbContext db) =>
        {
            var task = await db.Tasks.FindAsync(id);
            if (task is null) return Results.NotFound();

            task.PlannedOn = null;
            task.StartTime = null;
            task.DurationMinutes = null;

            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapPost("/tasks/reorder", async (ReorderRequest req, TodoDbContext db) =>
        {
            var tasks = await db.Tasks.Where(t => req.OrderedIds.Contains(t.Id)).ToListAsync();
            var byId = tasks.ToDictionary(t => t.Id);
            for (var i = 0; i < req.OrderedIds.Count; i++)
            {
                if (byId.TryGetValue(req.OrderedIds[i], out var task))
                    task.SortOrder = i;
            }

            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapDelete("/tasks/{id:guid}", async (Guid id, TodoDbContext db) =>
        {
            var task = await db.Tasks.FindAsync(id);
            if (task is null) return Results.NotFound();

            db.Tasks.Remove(task); // las subtareas caen en cascada
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }
}
