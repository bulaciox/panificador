using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using TodoApp.Api;
using TodoApp.Api.Data;
using TodoApp.Api.Endpoints;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("Default") ?? "Data Source=todo.db";
builder.Services.AddDbContext<TodoDbContext>(options => options.UseSqlite(connectionString));

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, token) =>
    {
        context.HttpContext.Response.ContentType = "application/json";
        await context.HttpContext.Response.WriteAsJsonAsync(
            new { error = "Demasiados intentos. Espera un minuto e inténtalo de nuevo." },
            cancellationToken: token);
    };
    options.AddPolicy("login", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
            }));
});

// En producción el propio backend sirve el front, así que no hay dos orígenes que permitir.
var isDevelopment = builder.Environment.IsDevelopment();
if (isDevelopment)
{
    builder.Services.AddCors(options =>
        options.AddDefaultPolicy(policy => policy
            .WithOrigins("http://localhost:5173", "http://127.0.0.1:5173")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials()));
}

var app = builder.Build();

// Respuestas JSON uniformes ante errores no controlados.
app.UseExceptionHandler(exceptionApp =>
{
    exceptionApp.Run(async context =>
    {
        var feature = context.Features.Get<IExceptionHandlerFeature>();
        if (feature is not null)
        {
            app.Logger.LogError(feature.Error, "Unhandled exception processing {Method} {Path}",
                context.Request.Method, context.Request.Path);
        }
        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsJsonAsync(new { error = "Ha ocurrido un error inesperado en el servidor." });
    });
});

// El volumen donde vive la base de datos puede venir recién montado y vacío.
EnsureDatabaseDirectory(connectionString);

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<TodoDbContext>();
    db.Database.Migrate();
    // WAL mejora concurrencia lectura/escritura y busy_timeout evita fallos por bloqueos breves.
    db.Database.ExecuteSqlRaw("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;");
}

if (isDevelopment) app.UseCors();
app.UseRateLimiter();

// El front compilado viaja en wwwroot: una sola URL para la app y la API.
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = ctx =>
    {
        if (ctx.File.Name.Equals("index.html", StringComparison.OrdinalIgnoreCase))
        {
            ctx.Context.Response.Headers.CacheControl = "no-cache, no-store, must-revalidate";
        }
    }
});

app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

// Candado: nada de /api sale sin cookie válida cuando hay APP_PASSWORD.
// Los ficheros estáticos siguen abiertos; el HTML y el JS no contienen datos.
app.Use(async (context, next) =>
{
    var password = Auth.Password(app.Configuration);
    var path = context.Request.Path;

    if (password is null
        || !path.StartsWithSegments("/api")
        || path.StartsWithSegments("/api/auth"))
    {
        await next();
        return;
    }

    if (!Auth.IsAuthenticated(context, password))
    {
        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        await context.Response.WriteAsJsonAsync(new { error = "Necesitas iniciar sesión." });
        return;
    }

    await next();
});

var api = app.MapGroup("/api");
api.MapAuthEndpoints(app.Configuration, isDevelopment);
api.MapTaskEndpoints();
api.MapFolderEndpoints();
api.MapHabitEndpoints();
api.MapStrengthEndpoints();
api.MapAnalyticsEndpoints();

// Cualquier ruta que no sea de la API la resuelve el SPA sin cachear index.html.
app.MapFallbackToFile("index.html", new StaticFileOptions
{
    OnPrepareResponse = ctx =>
    {
        ctx.Context.Response.Headers.CacheControl = "no-cache, no-store, must-revalidate";
    }
});

app.Run();

/// <summary>Crea la carpeta del fichero SQLite si no existe (volumen recién montado).</summary>
static void EnsureDatabaseDirectory(string connectionString)
{
    var dataSource = new SqliteConnectionStringBuilder(connectionString).DataSource;
    if (string.IsNullOrWhiteSpace(dataSource) || dataSource == ":memory:") return;

    var directory = Path.GetDirectoryName(Path.GetFullPath(dataSource));
    if (!string.IsNullOrEmpty(directory)) Directory.CreateDirectory(directory);
}
