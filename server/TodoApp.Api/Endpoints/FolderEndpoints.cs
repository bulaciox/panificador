using Microsoft.EntityFrameworkCore;
using TodoApp.Api.Data;
using TodoApp.Api.Models;

namespace TodoApp.Api.Endpoints;

internal static class FolderEndpoints
{
    public static void MapFolderEndpoints(this RouteGroupBuilder api)
    {
        api.MapGet("/folders", async (TodoDbContext db) =>
        {
            // SQLite no sabe ordenar por DateTimeOffset, así que el desempate se hace en memoria.
            var folders = (await db.Folders.AsNoTracking().ToListAsync())
                .OrderBy(f => f.SortOrder)
                .ThenBy(f => f.CreatedAt)
                .ToList();

            var pending = await db.Tasks.AsNoTracking()
                .Where(t => !t.IsArchived && t.ParentId == null && t.CompletedOn == null && t.FolderId != null)
                .GroupBy(t => t.FolderId!.Value)
                .Select(g => new { FolderId = g.Key, Count = g.Count() })
                .ToListAsync();

            var counts = pending.ToDictionary(p => p.FolderId, p => p.Count);

            return Results.Ok(folders
                .Select(f => new FolderDto(f.Id, f.Name, f.Color, f.SortOrder,
                    counts.TryGetValue(f.Id, out var count) ? count : 0, f.IsExcluded))
                .ToList());
        });

        api.MapGet("/folders/{id:guid}/tasks", async (Guid id, TodoDbContext db) =>
        {
            if (!await db.Folders.AnyAsync(f => f.Id == id)) return Results.NotFound();

            var today = EndpointHelpers.Today();
            var all = await db.Tasks.AsNoTracking().Where(t => !t.IsArchived && t.FolderId == id).ToListAsync();
            var childrenByParent = TaskMapper.GroupChildren(all);

            var roots = all
                .Where(t => t.ParentId is null)
                .OrderBy(t => t.ScheduledDate)
                .ThenBy(t => t.SortOrder)
                .Select(t => TaskMapper.ToDto(t, today, childrenByParent))
                .ToList();

            return Results.Ok(roots);
        });

        api.MapPost("/folders", async (CreateFolderRequest req, TodoDbContext db) =>
        {
            if (string.IsNullOrWhiteSpace(req.Name))
                return Results.BadRequest(new { error = "La carpeta necesita un nombre." });

            var count = await db.Folders.CountAsync();
            var folder = new Folder
            {
                Name = req.Name.Trim(),
                Color = string.IsNullOrWhiteSpace(req.Color) ? "blue" : req.Color.Trim(),
                SortOrder = count
            };

            db.Folders.Add(folder);
            await db.SaveChangesAsync();

            return Results.Created($"/api/folders/{folder.Id}",
                new FolderDto(folder.Id, folder.Name, folder.Color, folder.SortOrder, 0, false));
        });

        api.MapPatch("/folders/{id:guid}", async (Guid id, UpdateFolderRequest req, TodoDbContext db) =>
        {
            var folder = await db.Folders.FindAsync(id);
            if (folder is null) return Results.NotFound();

            if (req.Name is not null)
            {
                if (string.IsNullOrWhiteSpace(req.Name))
                    return Results.BadRequest(new { error = "La carpeta necesita un nombre." });
                folder.Name = req.Name.Trim();
            }

            if (!string.IsNullOrWhiteSpace(req.Color)) folder.Color = req.Color.Trim();
            if (req.IsExcluded is not null) folder.IsExcluded = req.IsExcluded.Value;

            await db.SaveChangesAsync();
            var pending = await db.Tasks.AsNoTracking()
                .CountAsync(t => !t.IsArchived && t.ParentId == null && t.CompletedOn == null && t.FolderId == id);

            return Results.Ok(new FolderDto(folder.Id, folder.Name, folder.Color, folder.SortOrder, pending, folder.IsExcluded));
        });

        // Borrar la carpeta no borra sus tareas: se quedan sin carpeta.
        api.MapDelete("/folders/{id:guid}", async (Guid id, TodoDbContext db) =>
        {
            var folder = await db.Folders.FindAsync(id);
            if (folder is null) return Results.NotFound();

            foreach (var task in await db.Tasks.Where(t => t.FolderId == id).ToListAsync())
                task.FolderId = null;

            db.Folders.Remove(folder);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }
}
