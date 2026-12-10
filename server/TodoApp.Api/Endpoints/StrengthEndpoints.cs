using Microsoft.EntityFrameworkCore;
using TodoApp.Api.Data;
using TodoApp.Api.Models;

namespace TodoApp.Api.Endpoints;

internal static class StrengthEndpoints
{
    public static void MapStrengthEndpoints(this RouteGroupBuilder api)
    {
        api.MapGet("/strengths", async (TodoDbContext db) =>
        {
            var today = EndpointHelpers.Today();
            var all = await db.StrengthNotes.AsNoTracking().ToListAsync();

            var days = all
                .GroupBy(note => note.Date)
                .OrderByDescending(group => group.Key)
                .Select(group => new StrengthDayDto(
                    group.Key,
                    group.OrderByDescending(note => note.CreatedAt)
                         .Select(note => new StrengthNoteDto(note.Id, note.Text, note.Label, note.Date, note.CreatedAt))
                         .ToList()))
                .ToList();

            var labels = all
                .Where(note => !string.IsNullOrWhiteSpace(note.Label))
                .GroupBy(note => note.Label!)
                .Select(group => new StrengthLabelDto(group.Key, group.Count()))
                .OrderByDescending(label => label.Count)
                .ThenBy(label => label.Name)
                .Take(12)
                .ToList();

            return Results.Ok(new StrengthFeedDto(days, labels, all.Count(note => note.Date == today)));
        });

        api.MapPost("/strengths", async (CreateStrengthRequest req, TodoDbContext db) =>
        {
            if (string.IsNullOrWhiteSpace(req.Text))
                return Results.BadRequest(new { error = "Escribe en qué has sido fuerte." });

            var note = new StrengthNote
            {
                Text = req.Text.Trim(),
                Label = string.IsNullOrWhiteSpace(req.Label) ? null : req.Label.Trim(),
                Date = req.Date ?? EndpointHelpers.Today()
            };

            db.StrengthNotes.Add(note);
            await db.SaveChangesAsync();

            return Results.Created($"/api/strengths/{note.Id}",
                new StrengthNoteDto(note.Id, note.Text, note.Label, note.Date, note.CreatedAt));
        });

        api.MapPatch("/strengths/{id:guid}", async (Guid id, UpdateStrengthRequest req, TodoDbContext db) =>
        {
            var note = await db.StrengthNotes.FindAsync(id);
            if (note is null) return Results.NotFound();

            if (req.Text is not null)
            {
                if (string.IsNullOrWhiteSpace(req.Text))
                    return Results.BadRequest(new { error = "El texto no puede quedar vacío." });
                note.Text = req.Text.Trim();
            }

            if (req.Label is not null)
                note.Label = string.IsNullOrWhiteSpace(req.Label) ? null : req.Label.Trim();

            await db.SaveChangesAsync();
            return Results.Ok(new StrengthNoteDto(note.Id, note.Text, note.Label, note.Date, note.CreatedAt));
        });

        api.MapDelete("/strengths/{id:guid}", async (Guid id, TodoDbContext db) =>
        {
            var note = await db.StrengthNotes.FindAsync(id);
            if (note is null) return Results.NotFound();

            db.StrengthNotes.Remove(note);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }
}
