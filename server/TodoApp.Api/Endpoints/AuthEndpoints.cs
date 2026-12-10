namespace TodoApp.Api.Endpoints;

internal static class AuthEndpoints
{
    public static void MapAuthEndpoints(this RouteGroupBuilder api, IConfiguration configuration, bool isDevelopment)
    {
        api.MapGet("/auth/status", (HttpContext context) =>
        {
            var password = Auth.Password(configuration);
            return Results.Ok(new
            {
                required = password is not null,
                authenticated = password is null || Auth.IsAuthenticated(context, password)
            });
        });

        api.MapPost("/auth/login", async (LoginRequest req, HttpContext context) =>
        {
            var password = Auth.Password(configuration);
            if (password is null) return Results.Ok(new { authenticated = true });

            if (string.IsNullOrEmpty(req.Password) || !Auth.Matches(req.Password, password))
            {
                // Un pequeño freno para que probar contraseñas a lo bruto no salga gratis.
                await Task.Delay(400);
                return Results.Json(new { error = "Contraseña incorrecta." },
                    statusCode: StatusCodes.Status401Unauthorized);
            }

            Auth.SignIn(context, password, secure: !isDevelopment);
            return Results.Ok(new { authenticated = true });
        }).RequireRateLimiting("login");

        api.MapPost("/auth/logout", (HttpContext context) =>
        {
            Auth.SignOut(context);
            return Results.NoContent();
        });
    }
}
