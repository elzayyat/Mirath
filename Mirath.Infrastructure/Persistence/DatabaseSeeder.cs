using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Mirath.Domain.Entities;
using Mirath.Domain.Enums;
using Mirath.Infrastructure.Security;

namespace Mirath.Infrastructure.Persistence;

public class DatabaseSeeder
{
    public static readonly Guid DefaultAdminId = Guid.Parse("11111111-1111-1111-1111-111111111111");
    private static readonly Guid NormalPlanId = Guid.Parse("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1");
    private static readonly Guid LawyerPlanId = Guid.Parse("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2");
    private static readonly Guid AdminPlanId = Guid.Parse("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3");
    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly ILogger<DatabaseSeeder> _logger;

    public DatabaseSeeder(
        ApplicationDbContext context,
        IPasswordHasher passwordHasher,
        ILogger<DatabaseSeeder> logger)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _logger = logger;
    }

    public async Task SeedAsync(CancellationToken cancellationToken = default)
    {
        await EnsureSystemPlansAsync(cancellationToken);
        await EnsureDefaultAdminAsync(cancellationToken);
        await EnsureUsagePeriodsAsync(cancellationToken);
    }

    private async Task EnsureSystemPlansAsync(CancellationToken cancellationToken)
    {
        var now = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
        var existingPlanTypes = await _context.SubscriptionPlans
            .AsNoTracking()
            .Select(x => x.PlanType)
            .ToListAsync(cancellationToken);

        if (!existingPlanTypes.Contains(SubscriptionPlanType.NormalUser))
        {
            _context.SubscriptionPlans.Add(new SubscriptionPlan
            {
                Id = NormalPlanId,
                Name = "Normal User",
                PlanType = SubscriptionPlanType.NormalUser,
                MonthlyPrice = 0m,
                MonthlyCaseLimit = 3,
                HasAdvancedCalculator = false,
                HasPdfExports = false,
                HasPrioritySupport = false,
                HasClientManagement = false,
                HasAdminAccess = false,
                IsSystemPlan = true,
                CreatedAt = now
            });
        }

        if (!existingPlanTypes.Contains(SubscriptionPlanType.Lawyer))
        {
            _context.SubscriptionPlans.Add(new SubscriptionPlan
            {
                Id = LawyerPlanId,
                Name = "Lawyer",
                PlanType = SubscriptionPlanType.Lawyer,
                MonthlyPrice = 49m,
                MonthlyCaseLimit = int.MaxValue,
                HasAdvancedCalculator = true,
                HasPdfExports = true,
                HasPrioritySupport = true,
                HasClientManagement = true,
                HasAdminAccess = false,
                IsSystemPlan = true,
                CreatedAt = now
            });
        }

        if (!existingPlanTypes.Contains(SubscriptionPlanType.Admin))
        {
            _context.SubscriptionPlans.Add(new SubscriptionPlan
            {
                Id = AdminPlanId,
                Name = "Admin",
                PlanType = SubscriptionPlanType.Admin,
                MonthlyPrice = 0m,
                MonthlyCaseLimit = int.MaxValue,
                HasAdvancedCalculator = true,
                HasPdfExports = true,
                HasPrioritySupport = true,
                HasClientManagement = true,
                HasAdminAccess = true,
                IsSystemPlan = true,
                CreatedAt = now
            });
        }

        await _context.SaveChangesAsync(cancellationToken);
    }

    private async Task EnsureDefaultAdminAsync(CancellationToken cancellationToken)
    {
        var admin = await _context.Users
            .Include(x => x.Subscriptions)
            .FirstOrDefaultAsync(
                x => x.Email == "admin@mirath.app" ||
                     x.Id == DefaultAdminId ||
                     x.Email == "admin@mirath.com",
                cancellationToken);

        if (admin == null)
        {
            admin = new User
            {
                Id = DefaultAdminId,
                Email = "admin@mirath.app",
                FullName = "Mirath Super Admin",
                PasswordHash = _passwordHasher.HashPassword("Mirath@Admin2026!"),
                PhoneNumber = string.Empty,
                Role = UserRole.Admin,
                Status = AccountStatus.Active,
                AuthProvider = AuthProvider.EmailPassword,
                IsEmailVerified = true,
                IsSystemProtected = true,
                Language = "en",
                DefaultMadhab = Madhab.General,
                CreatedAt = DateTime.UtcNow
            };

            _context.Users.Add(admin);
            await _context.SaveChangesAsync(cancellationToken);
            _logger.LogInformation("Seeded default Mirath super admin account");
        }
        else
        {
            admin.Email = "admin@mirath.app";
            admin.FullName = "Mirath Super Admin";
            admin.Role = UserRole.Admin;
            admin.Status = AccountStatus.Active;
            admin.IsEmailVerified = true;
            admin.IsSystemProtected = true;
            admin.AuthProvider = AuthProvider.EmailPassword;
            admin.PasswordHash = _passwordHasher.HashPassword("Mirath@Admin2026!");
        }

        var activeAdminSubscription = await _context.UserSubscriptions.FirstOrDefaultAsync(
            x => x.UserId == admin.Id && x.Status == SubscriptionStatus.Active,
            cancellationToken);

        if (activeAdminSubscription == null)
        {
            _context.UserSubscriptions.Add(new UserSubscription
            {
                UserId = admin.Id,
                PlanId = AdminPlanId,
                Status = SubscriptionStatus.Active,
                CasesUsedThisPeriod = 0,
                UsagePeriodStart = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc),
                UsagePeriodEnd = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc).AddMonths(1),
                StartsAt = DateTime.UtcNow,
                AutoRenew = true,
                Currency = "USD"
            });
        }

        await _context.SaveChangesAsync(cancellationToken);
    }

    private async Task EnsureUsagePeriodsAsync(CancellationToken cancellationToken)
    {
        var subscriptions = await _context.UserSubscriptions
            .Where(x => x.Status == SubscriptionStatus.Active)
            .ToListAsync(cancellationToken);

        var changed = false;
        var now = DateTime.UtcNow;
        foreach (var subscription in subscriptions.Where(x => x.UsagePeriodEnd <= now))
        {
            subscription.CasesUsedThisPeriod = 0;
            subscription.UsagePeriodStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
            subscription.UsagePeriodEnd = subscription.UsagePeriodStart.AddMonths(1);
            subscription.UpdatedAt = now;
            changed = true;
        }

        if (changed)
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
    }
}
