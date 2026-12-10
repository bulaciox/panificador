using System.Globalization;
using Microsoft.EntityFrameworkCore;
using TodoApp.Api.Data;

namespace TodoApp.Api.Endpoints;

internal static class AnalyticsEndpoints
{
    private static readonly CultureInfo SpanishCulture = new("es-ES");

    public static void MapAnalyticsEndpoints(this RouteGroupBuilder api)
    {
        // Análisis de productividad: heatmap del mes actual y desglose de tareas hechas los últimos 5 días.
        api.MapGet("/analytics", async (DateOnly? from, DateOnly? to, TodoDbContext db) =>
        {
            var today = EndpointHelpers.Today();
            var monthStart = new DateOnly(today.Year, today.Month, 1);
            var monthEnd = monthStart.AddMonths(1).AddDays(-1);
            var weekStart = today.AddDays(-4);

            var end = to ?? today;
            var start = from ?? (monthStart < today.AddDays(-29) ? monthStart : today.AddDays(-29));

            // Conteos diarios en SQL para el rango necesario (evita cargar columnas de texto de todo el histórico).
            var earliest = start < monthStart ? start : monthStart;
            var latest = end > monthEnd ? end : monthEnd;

            var rangeCounts = await db.Tasks.AsNoTracking()
                .Where(t => t.CompletedOn != null && t.CompletedOn >= earliest && t.CompletedOn <= latest)
                .GroupBy(t => t.CompletedOn!.Value)
                .Select(g => new { Date = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.Date, x => x.Count);

            var monthDays = new List<AnalyticsDayDto>();
            var monthTotal = 0;
            for (var d = monthStart; d <= monthEnd; d = d.AddDays(1))
            {
                var c = rangeCounts.TryGetValue(d, out var count) ? count : 0;
                monthTotal += c;
                monthDays.Add(new AnalyticsDayDto(d, c));
            }

            // Solo cargamos el detalle de tareas completadas en los últimos 5 días.
            var weekTasks = await db.Tasks.AsNoTracking()
                .Where(t => t.CompletedOn != null && t.CompletedOn >= weekStart && t.CompletedOn <= today)
                .ToListAsync();

            var folderIds = weekTasks
                .Where(t => t.FolderId != null)
                .Select(t => t.FolderId!.Value)
                .Distinct()
                .ToList();

            var folders = folderIds.Count > 0
                ? await db.Folders.AsNoTracking()
                    .Where(f => folderIds.Contains(f.Id))
                    .ToDictionaryAsync(f => f.Id, f => (f.Name, f.Color))
                : [];

            var weekCompletedDays = new List<AnalyticsCompletedDayDto>();
            for (var d = today; d >= weekStart; d = d.AddDays(-1))
            {
                var dayTasks = weekTasks
                    .Where(t => t.CompletedOn == d)
                    .OrderBy(t => t.SortOrder)
                    .ThenBy(t => t.CreatedAt)
                    .Select(t =>
                    {
                        var hasFolder = t.FolderId != null && folders.TryGetValue(t.FolderId.Value, out var f);
                        return new AnalyticsCompletedTaskDto(
                            t.Id,
                            t.Title,
                            t.CompletedOn!.Value,
                            t.FolderId,
                            hasFolder ? folders[t.FolderId!.Value].Name : null,
                            hasFolder ? folders[t.FolderId!.Value].Color : null,
                            t.Priority
                        );
                    })
                    .ToList();

                weekCompletedDays.Add(new AnalyticsCompletedDayDto(d, dayTasks));
            }

            // Estadísticas de periodo (compatibilidad con AnalyticsDto).
            var days = new List<AnalyticsDayDto>();
            for (var d = start; d <= end; d = d.AddDays(1))
                days.Add(new AnalyticsDayDto(d, rangeCounts.TryGetValue(d, out var c) ? c : 0));

            var total = days.Sum(x => x.Count);
            var bestDay = days.Count > 0 ? days.Max(x => x.Count) : 0;
            var average = Math.Round((double)total / Math.Max(1, days.Count), 1);

            // Racha consultando solo las fechas distintas con tareas completadas.
            var completedDates = (await db.Tasks.AsNoTracking()
                .Where(t => t.CompletedOn != null && t.CompletedOn <= today)
                .Select(t => t.CompletedOn!.Value)
                .Distinct()
                .ToListAsync())
                .ToHashSet();

            var streak = 0;
            var cursor = today;
            if (!completedDates.Contains(today) && completedDates.Contains(today.AddDays(-1)))
                cursor = today.AddDays(-1);
            while (completedDates.Contains(cursor))
            {
                streak++;
                cursor = cursor.AddDays(-1);
            }

            var rawMonthName = SpanishCulture.DateTimeFormat.GetMonthName(today.Month);
            var monthName = char.ToUpper(rawMonthName[0], SpanishCulture) + rawMonthName[1..] + " " + today.Year;

            return Results.Ok(new AnalyticsDto(
                days,
                total,
                bestDay,
                streak,
                average,
                monthTotal,
                monthName,
                monthDays,
                weekCompletedDays
            ));
        });

        // Tareas pendientes ordenadas por antigüedad (con sus subtareas / micro-pasos).
        api.MapGet("/analytics/stale", async (TodoDbContext db) =>
        {
            var today = EndpointHelpers.Today();
            var excludedFolderIds = await EndpointHelpers.ExcludedFolderIdsAsync(db);

            var roots = (await db.Tasks.AsNoTracking()
                .Where(t => !t.IsArchived
                            && t.CompletedOn == null
                            && t.ParentId == null
                            && (t.FolderId == null || !excludedFolderIds.Contains(t.FolderId.Value)))
                .ToListAsync())
                .OrderBy(t => t.CreatedAt)
                .Take(100)
                .ToList();

            var descendants = await EndpointHelpers.DescendantsOfAsync(db, roots.Select(r => r.Id).ToList());
            var childrenByParent = TaskMapper.GroupChildren(descendants);

            var results = roots
                .Select(t => TaskMapper.ToDto(t, today, childrenByParent))
                .ToList();

            return Results.Ok(results);
        });
    }
}
