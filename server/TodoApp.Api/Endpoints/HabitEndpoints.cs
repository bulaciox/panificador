using Microsoft.EntityFrameworkCore;
using TodoApp.Api.Data;
using TodoApp.Api.Models;

namespace TodoApp.Api.Endpoints;

internal static class HabitEndpoints
{
    public static void MapHabitEndpoints(this RouteGroupBuilder api)
    {
        api.MapGet("/habits", async (DateOnly? from, DateOnly? to, TodoDbContext db) =>
        {
            var today = EndpointHelpers.Today();
            var end = to ?? today;
            var start = from ?? end.AddDays(-13);

            var habits = (await db.Habits.AsNoTracking().ToListAsync())
                .OrderBy(h => h.SortOrder)
                .ThenBy(h => h.CreatedAt)
                .ToList();

            var entriesByHabit = (await db.HabitEntries.AsNoTracking().ToListAsync())
                .GroupBy(e => e.HabitId)
                .ToDictionary(g => g.Key, g => g.ToList());

            var dtos = habits
                .Select(h => HabitMapper.ToDto(
                    h,
                    entriesByHabit.TryGetValue(h.Id, out var list) ? list : [],
                    start,
                    end,
                    today))
                .ToList();

            return Results.Ok(dtos);
        });

        api.MapPost("/habits", async (CreateHabitRequest req, TodoDbContext db) =>
        {
            if (string.IsNullOrWhiteSpace(req.Name))
                return Results.BadRequest(new { error = "El hábito necesita un nombre." });

            var count = await db.Habits.CountAsync();
            var habit = new Habit
            {
                Name = req.Name.Trim(),
                Color = string.IsNullOrWhiteSpace(req.Color) ? "red" : req.Color.Trim(),
                SortOrder = count
            };

            db.Habits.Add(habit);
            await db.SaveChangesAsync();

            var today = EndpointHelpers.Today();
            return Results.Created($"/api/habits/{habit.Id}",
                HabitMapper.ToDto(habit, [], today.AddDays(-13), today, today));
        });

        api.MapPatch("/habits/{id:guid}", async (Guid id, UpdateHabitRequest req, TodoDbContext db) =>
        {
            var habit = await db.Habits.FindAsync(id);
            if (habit is null) return Results.NotFound();

            if (req.Name is not null)
            {
                if (string.IsNullOrWhiteSpace(req.Name))
                    return Results.BadRequest(new { error = "El hábito necesita un nombre." });
                habit.Name = req.Name.Trim();
            }

            if (!string.IsNullOrWhiteSpace(req.Color)) habit.Color = req.Color.Trim();

            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapPost("/habits/reorder", async (ReorderRequest req, TodoDbContext db) =>
        {
            var habits = await db.Habits.Where(h => req.OrderedIds.Contains(h.Id)).ToListAsync();
            var byId = habits.ToDictionary(h => h.Id);
            for (var i = 0; i < req.OrderedIds.Count; i++)
            {
                if (byId.TryGetValue(req.OrderedIds[i], out var habit))
                    habit.SortOrder = i;
            }

            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapDelete("/habits/{id:guid}", async (Guid id, TodoDbContext db) =>
        {
            var habit = await db.Habits.FindAsync(id);
            if (habit is null) return Results.NotFound();

            db.Habits.Remove(habit);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        api.MapPost("/habits/{id:guid}/entries", async (Guid id, HabitEntryRequest? req, TodoDbContext db) =>
        {
            var habit = await db.Habits.FindAsync(id);
            if (habit is null) return Results.NotFound();

            var today = EndpointHelpers.Today();
            var date = req?.Date ?? today;
            if (date > today)
                return Results.BadRequest(new { error = "Todavía no puedes marcar un día que no ha llegado." });

            var entries = await db.HabitEntries.Where(e => e.HabitId == id).ToListAsync();
            var entry = entries.FirstOrDefault(e => e.Date == date);

            if (entry is null)
            {
                db.HabitEntries.Add(new HabitEntry { HabitId = id, Date = date, State = HabitEntryState.Done });
            }
            else if (entry.State == HabitEntryState.Done)
            {
                var byDate = entries.ToDictionary(e => e.Date, e => e.State);
                if (HabitMapper.SkipRunLength(byDate, date) > HabitMapper.MaxConsecutiveSkips)
                {
                    return Results.BadRequest(new
                    {
                        error = $"No puedes saltarte más de {HabitMapper.MaxConsecutiveSkips} días seguidos."
                    });
                }

                entry.State = HabitEntryState.Skipped;
            }
            else
            {
                db.HabitEntries.Remove(entry);
            }

            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }
}
