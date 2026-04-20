using Microsoft.EntityFrameworkCore;

namespace Mirath.Infrastructure.Persistence;

public class SqliteSchemaBootstrapper
{
    private readonly ApplicationDbContext _context;

    public SqliteSchemaBootstrapper(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task EnsureLatestSchemaAsync(CancellationToken cancellationToken = default)
    {
        if (!_context.Database.IsSqlite())
            return;

        await _context.Database.OpenConnectionAsync(cancellationToken);
        try
        {
            await EnsureUsersColumnsAsync(cancellationToken);
            await EnsureSubscriptionTablesAsync(cancellationToken);
        }
        finally
        {
            await _context.Database.CloseConnectionAsync();
        }
    }

    private async Task EnsureUsersColumnsAsync(CancellationToken cancellationToken)
    {
        await EnsureColumnAsync("Users", "Status", "INTEGER NOT NULL DEFAULT 2", cancellationToken);
        await EnsureColumnAsync("Users", "AuthProvider", "INTEGER NOT NULL DEFAULT 1", cancellationToken);
        await EnsureColumnAsync("Users", "GoogleSubjectId", "TEXT NULL", cancellationToken);
        await EnsureColumnAsync("Users", "EmailVerificationToken", "TEXT NULL", cancellationToken);
        await EnsureColumnAsync("Users", "EmailVerificationTokenExpiry", "TEXT NULL", cancellationToken);
        await EnsureColumnAsync("Users", "PasswordResetToken", "TEXT NULL", cancellationToken);
        await EnsureColumnAsync("Users", "PasswordResetTokenExpiry", "TEXT NULL", cancellationToken);
        await EnsureColumnAsync("Users", "LastLoginAt", "TEXT NULL", cancellationToken);
        await EnsureColumnAsync("Users", "IsSystemProtected", "INTEGER NOT NULL DEFAULT 0", cancellationToken);
    }

    private async Task EnsureSubscriptionTablesAsync(CancellationToken cancellationToken)
    {
        const string createPlans = """
            CREATE TABLE IF NOT EXISTS "SubscriptionPlans" (
                "Id" TEXT NOT NULL CONSTRAINT "PK_SubscriptionPlans" PRIMARY KEY,
                "Name" TEXT NOT NULL,
                "PlanType" INTEGER NOT NULL,
                "MonthlyPrice" TEXT NOT NULL,
                "MonthlyCaseLimit" INTEGER NOT NULL,
                "HasAdvancedCalculator" INTEGER NOT NULL,
                "HasPdfExports" INTEGER NOT NULL,
                "HasPrioritySupport" INTEGER NOT NULL,
                "HasClientManagement" INTEGER NOT NULL,
                "HasAdminAccess" INTEGER NOT NULL,
                "IsSystemPlan" INTEGER NOT NULL,
                "CreatedAt" TEXT NOT NULL
            );
            """;

        const string createSubscriptions = """
            CREATE TABLE IF NOT EXISTS "UserSubscriptions" (
                "Id" TEXT NOT NULL CONSTRAINT "PK_UserSubscriptions" PRIMARY KEY,
                "UserId" TEXT NOT NULL,
                "PlanId" TEXT NOT NULL,
                "Status" INTEGER NOT NULL,
                "CasesUsedThisPeriod" INTEGER NOT NULL,
                "UsagePeriodStart" TEXT NOT NULL,
                "UsagePeriodEnd" TEXT NOT NULL,
                "StartsAt" TEXT NOT NULL,
                "EndsAt" TEXT NULL,
                "AutoRenew" INTEGER NOT NULL,
                "Currency" TEXT NOT NULL,
                "CreatedAt" TEXT NOT NULL,
                "UpdatedAt" TEXT NULL,
                CONSTRAINT "FK_UserSubscriptions_Users_UserId" FOREIGN KEY ("UserId") REFERENCES "Users" ("Id") ON DELETE RESTRICT,
                CONSTRAINT "FK_UserSubscriptions_SubscriptionPlans_PlanId" FOREIGN KEY ("PlanId") REFERENCES "SubscriptionPlans" ("Id") ON DELETE RESTRICT
            );
            """;

        await _context.Database.ExecuteSqlRawAsync(createPlans, cancellationToken);
        await _context.Database.ExecuteSqlRawAsync(createSubscriptions, cancellationToken);
        await _context.Database.ExecuteSqlRawAsync(@"CREATE UNIQUE INDEX IF NOT EXISTS ""IX_SubscriptionPlans_PlanType"" ON ""SubscriptionPlans"" (""PlanType"");", cancellationToken);
        await _context.Database.ExecuteSqlRawAsync(@"CREATE INDEX IF NOT EXISTS ""IX_UserSubscriptions_UserId_Status"" ON ""UserSubscriptions"" (""UserId"", ""Status"");", cancellationToken);
    }

    private async Task EnsureColumnAsync(string tableName, string columnName, string columnDefinition, CancellationToken cancellationToken)
    {
        if (tableName != "Users")
            throw new InvalidOperationException("Only the Users table can be altered by the SQLite schema bootstrapper.");

        var supportedColumns = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "Status",
            "AuthProvider",
            "GoogleSubjectId",
            "EmailVerificationToken",
            "EmailVerificationTokenExpiry",
            "PasswordResetToken",
            "PasswordResetTokenExpiry",
            "LastLoginAt",
            "IsSystemProtected"
        };

        if (!supportedColumns.Contains(columnName))
            throw new InvalidOperationException($"Unsupported schema bootstrap column '{columnName}'.");

        await using var command = _context.Database.GetDbConnection().CreateCommand();
        command.CommandText = "PRAGMA table_info(\"Users\");";

        await using var reader = await command.ExecuteReaderAsync(cancellationToken);
        var exists = false;
        while (await reader.ReadAsync(cancellationToken))
        {
            if (string.Equals(reader.GetString(1), columnName, StringComparison.OrdinalIgnoreCase))
            {
                exists = true;
                break;
            }
        }

        await reader.CloseAsync();

        if (!exists)
        {
            await _context.Database.ExecuteSqlRawAsync(
                "ALTER TABLE \"Users\" ADD COLUMN \"" + columnName + "\" " + columnDefinition + ";",
                cancellationToken);
        }
    }
}
