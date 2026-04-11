namespace Mirath.Infrastructure.Security;

public static class SecurityHeadersExtensions
{
    public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app)
    {
        app.Use(async (context, next) =>
        {
            // HSTS
            if (context.Request.IsHttps)
            {
                context.Response.Headers.Add("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
            }
            
            // X-Content-Type-Options
            context.Response.Headers.Add("X-Content-Type-Options", "nosniff");
            
            // X-Frame-Options
            context.Response.Headers.Add("X-Frame-Options", "DENY");
            
            // X-XSS-Protection
            context.Response.Headers.Add("X-XSS-Protection", "1; mode=block");
            
            // Referrer-Policy
            context.Response.Headers.Add("Referrer-Policy", "strict-origin-when-cross-origin");
            
            // Permissions-Policy
            context.Response.Headers.Add("Permissions-Policy", 
                "geolocation=(), microphone=(), camera=(), payment=()");
            
            // Content-Security-Policy
            var csp = BuildCspPolicy();
            context.Response.Headers.Add("Content-Security-Policy", csp);
            
            // Cache-Control for sensitive endpoints
            if (IsSensitiveEndpoint(context.Request.Path))
            {
                context.Response.Headers.Add("Cache-Control", "no-store, no-cache, must-revalidate, private");
                context.Response.Headers.Add("Pragma", "no-cache");
            }
            
            await next();
        });
        
        return app;
    }
    
    private static string BuildCspPolicy()
    {
        var policies = new List<string>
        {
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net https://code.jquery.com",
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com",
            "img-src 'self' data: https:",
            "connect-src 'self' https://api.openai.com wss:",
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'"
        };
        
        return string.Join("; ", policies);
    }
    
    private static bool IsSensitiveEndpoint(PathString path)
    {
        var sensitivePaths = new[] { "/api/v1/auth", "/api/v1/cases" };
        return sensitivePaths.Any(p => path.ToString().StartsWith(p));
    }
}