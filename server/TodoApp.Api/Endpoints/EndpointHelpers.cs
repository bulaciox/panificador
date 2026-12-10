using Microsoft.EntityFrameworkCore;
using TodoApp.Api.Data;
using TodoApp.Api.Models;

namespace TodoApp.Api.Endpoints;

internal static class EndpointHelpers
{
    public static DateOnly Today() => DateOnly.FromDateTime(DateTime.Now);

    public static async Task<HashSet<Guid>> ExcludedFolderIdsAsync(TodoDbContext db) =>
        (await db.Folders.AsNoTracking()
            .Where(f => f.IsExcluded)
            .Select(f => f.Id)
            .ToListAsync())
            .ToHashSet();

    /// <summary>Descendientes de una tarea (tracked), para completar / archivar / mover en cascada.</summary>
    public static async Task<List<TodoTask>> DescendantsAsync(TodoDbContext db, Guid rootId)
    {
        var result = new List<TodoTask>();
        var frontier = new List<Guid> { rootId };

        while (frontier.Count > 0)
        {
            var children = await db.Tasks
                .Where(t => t.ParentId != null && frontier.Contains(t.ParentId.Value))
                .ToListAsync();

            if (children.Count == 0) break;
            result.AddRange(children);
            frontier = children.Select(c => c.Id).ToList();
        }

        return result;
    }

    /// <summary>Descendientes no rastreados de un lote de tareas raíz, evitando cargar la tabla entera.</summary>
    public static async Task<List<TodoTask>> DescendantsOfAsync(
        TodoDbContext db,
        IReadOnlyCollection<Guid> rootIds,
        DateOnly? excludeHiddenOn = null,
        bool excludeArchived = true)
    {
        if (rootIds.Count == 0) return [];

        var result = new List<TodoTask>();
        var frontier = rootIds.ToList();

        while (frontier.Count > 0)
        {
            var query = db.Tasks.AsNoTracking()
                .Where(t => t.ParentId != null && frontier.Contains(t.ParentId.Value));

            if (excludeArchived)
                query = query.Where(t => !t.IsArchived);

            if (excludeHiddenOn is DateOnly hiddenDate)
                query = query.Where(t => t.HiddenOn != hiddenDate);

            var children = await query.ToListAsync();
            if (children.Count == 0) break;

            result.AddRange(children);
            frontier = children.Select(c => c.Id).ToList();
        }

        return result;
    }

    public static async Task<TaskDto?> LoadDtoAsync(TodoDbContext db, Guid id, DateOnly viewedDate)
    {
        var task = await db.Tasks.AsNoTracking().FirstOrDefaultAsync(t => t.Id == id);
        if (task is null) return null;

        var descendants = await DescendantsOfAsync(db, [id], excludeArchived: false);
        return TaskMapper.ToDto(task, viewedDate, TaskMapper.GroupChildren(descendants));
    }
}
