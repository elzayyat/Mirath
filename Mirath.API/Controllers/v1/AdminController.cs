using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Mirath.Application.Common.Models;
using Mirath.Domain.Entities;
using Mirath.Infrastructure.Persistence;
using Mirath.Infrastructure.Security;
using Mirath.Domain.Enums;

namespace Mirath.API.Controllers.v1;

[Authorize(Policy = "AdminOnly")]
public class AdminController : BaseApiController
{
    private readonly ApplicationDbContext _context;
    private readonly IAuditService _auditService;

    public AdminController(ApplicationDbContext context, IAuditService auditService)
    {
        _context = context;
        _auditService = auditService;
    }

    [HttpGet("dashboard")]
    public async Task<ActionResult<AdminDashboardDto>> GetDashboard(CancellationToken cancellationToken)
    {
        var users = await _context.Users.AsNoTracking().ToListAsync(cancellationToken);
        var subscriptions = await _context.UserSubscriptions
            .Include(x => x.Plan)
            .AsNoTracking()
            .Where(x => x.Status == SubscriptionStatus.Active)
            .ToListAsync(cancellationToken);
        var casesCount = await _context.Cases.AsNoTracking().CountAsync(cancellationToken);
        var logsToday = await _context.AuditLogs.AsNoTracking()
            .CountAsync(x => x.Timestamp >= DateTime.UtcNow.Date, cancellationToken);

        var dto = new AdminDashboardDto(
            users.Count,
            users.Count(x => x.Role == UserRole.Admin),
            users.Count(x => x.Role == UserRole.Lawyer),
            users.Count(x => x.Role == UserRole.EndUser),
            users.Count(x => x.Status == AccountStatus.Active),
            users.Count(x => x.Status == AccountStatus.Locked || x.Status == AccountStatus.Suspended),
            subscriptions.Count(x => x.Plan.PlanType == SubscriptionPlanType.Lawyer),
            casesCount,
            logsToday);

        return Ok(dto);
    }

    [HttpGet("users")]
    public async Task<ActionResult<IReadOnlyList<AdminUserDto>>> GetUsers(CancellationToken cancellationToken)
    {
        var users = await _context.Users
            .Include(x => x.Subscriptions)
            .ThenInclude(x => x.Plan)
            .AsNoTracking()
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(cancellationToken);

        var dto = users.Select(MapUser).ToList();
        return Ok((IReadOnlyList<AdminUserDto>)dto);
    }

    [HttpPut("users/{userId:guid}/status")]
    public async Task<ActionResult<AdminUserDto>> UpdateUserStatus(Guid userId, [FromBody] UpdateUserStatusRequest request, CancellationToken cancellationToken)
    {
        var user = await _context.Users
            .Include(x => x.Subscriptions)
            .ThenInclude(x => x.Plan)
            .FirstOrDefaultAsync(x => x.Id == userId, cancellationToken);

        if (user == null)
            return NotFound("User not found");

        if (user.IsSystemProtected && request.Status == AccountStatus.Deactivated)
            return BadRequest("The protected system admin cannot be deactivated.");

        user.Status = request.Status;
        user.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(new AuditEntry(
            CurrentAdminId(),
            "ADMIN_UPDATE_STATUS",
            "User",
            user.Id.ToString(),
            null,
            new { request.Status },
            HttpContext.Connection.RemoteIpAddress?.ToString() ?? "0.0.0.0",
            Request.Headers.UserAgent.ToString(),
            true));

        return Ok(MapUser(user), "User status updated");
    }

    [HttpPut("users/{userId:guid}/role")]
    public async Task<ActionResult<AdminUserDto>> UpdateUserRole(Guid userId, [FromBody] UpdateUserRoleRequest request, CancellationToken cancellationToken)
    {
        var user = await _context.Users
            .Include(x => x.Subscriptions)
            .ThenInclude(x => x.Plan)
            .FirstOrDefaultAsync(x => x.Id == userId, cancellationToken);

        if (user == null)
            return NotFound("User not found");

        if (user.IsSystemProtected && request.Role != UserRole.Admin)
            return BadRequest("The protected system admin cannot be demoted.");

        user.Role = request.Role;
        user.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(new AuditEntry(
            CurrentAdminId(),
            "ADMIN_UPDATE_ROLE",
            "User",
            user.Id.ToString(),
            null,
            new { request.Role },
            HttpContext.Connection.RemoteIpAddress?.ToString() ?? "0.0.0.0",
            Request.Headers.UserAgent.ToString(),
            true));

        return Ok(MapUser(user), "User role updated");
    }

    [HttpPut("users/{userId:guid}/subscription")]
    public async Task<ActionResult<AdminUserDto>> UpdateSubscription(Guid userId, [FromBody] UpdateSubscriptionRequest request, CancellationToken cancellationToken)
    {
        var user = await _context.Users
            .Include(x => x.Subscriptions)
            .ThenInclude(x => x.Plan)
            .FirstOrDefaultAsync(x => x.Id == userId, cancellationToken);

        if (user == null)
            return NotFound("User not found");

        var plan = await _context.SubscriptionPlans.FirstOrDefaultAsync(x => x.PlanType == request.PlanType, cancellationToken);
        if (plan == null)
            return BadRequest("Plan not found");

        foreach (var subscription in user.Subscriptions.Where(x => x.Status == SubscriptionStatus.Active))
        {
            subscription.Status = SubscriptionStatus.Cancelled;
            subscription.EndsAt = DateTime.UtcNow;
            subscription.UpdatedAt = DateTime.UtcNow;
        }

        var periodStart = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        user.Subscriptions.Add(new UserSubscription
        {
            UserId = user.Id,
            PlanId = plan.Id,
            Status = SubscriptionStatus.Active,
            UsagePeriodStart = periodStart,
            UsagePeriodEnd = periodStart.AddMonths(1),
            CasesUsedThisPeriod = 0,
            StartsAt = DateTime.UtcNow,
            AutoRenew = true,
            Currency = "USD"
        });

        user.Role = request.PlanType switch
        {
            SubscriptionPlanType.Admin => UserRole.Admin,
            SubscriptionPlanType.Lawyer => UserRole.Lawyer,
            _ => UserRole.EndUser
        };
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync(cancellationToken);

        await _auditService.LogAsync(new AuditEntry(
            CurrentAdminId(),
            "ADMIN_UPDATE_SUBSCRIPTION",
            "User",
            user.Id.ToString(),
            null,
            new { request.PlanType },
            HttpContext.Connection.RemoteIpAddress?.ToString() ?? "0.0.0.0",
            Request.Headers.UserAgent.ToString(),
            true));

        return Ok(MapUser(user), "Subscription updated");
    }

    [HttpGet("audit-logs")]
    public async Task<ActionResult<IReadOnlyList<AdminAuditLogDto>>> GetAuditLogs(CancellationToken cancellationToken)
    {
        var logs = await _context.AuditLogs
            .AsNoTracking()
            .OrderByDescending(x => x.Timestamp)
            .Take(200)
            .Select(x => new AdminAuditLogDto(
                x.Id,
                x.UserId,
                x.Action,
                x.EntityType,
                x.EntityId,
                x.Timestamp,
                x.Success,
                x.ErrorMessage))
            .ToListAsync(cancellationToken);

        return Ok((IReadOnlyList<AdminAuditLogDto>)logs);
    }

    private Guid? CurrentAdminId()
    {
        return Guid.TryParse(User.FindFirst("userId")?.Value, out var adminId) ? adminId : null;
    }

    private static AdminUserDto MapUser(User user)
    {
        var activeSubscription = user.Subscriptions
            .Where(x => x.Status == SubscriptionStatus.Active)
            .OrderByDescending(x => x.CreatedAt)
            .FirstOrDefault();

        return new AdminUserDto(
            user.Id,
            user.Email,
            user.FullName,
            user.Role,
            user.Status,
            user.IsEmailVerified,
            user.IsSystemProtected,
            activeSubscription?.Plan.PlanType,
            activeSubscription?.Plan.Name,
            activeSubscription?.CasesUsedThisPeriod ?? 0,
            activeSubscription?.Plan.MonthlyCaseLimit ?? 0,
            user.CreatedAt,
            user.LastLoginAt);
    }
}

public record AdminDashboardDto(
    int TotalUsers,
    int TotalAdmins,
    int TotalLawyers,
    int TotalNormalUsers,
    int ActiveUsers,
    int RestrictedUsers,
    int ActiveLawyerSubscriptions,
    int TotalInheritanceCases,
    int AuditLogsToday);

public record AdminUserDto(
    Guid Id,
    string Email,
    string FullName,
    UserRole Role,
    AccountStatus Status,
    bool IsEmailVerified,
    bool IsSystemProtected,
    SubscriptionPlanType? PlanType,
    string? PlanName,
    int CasesUsedThisPeriod,
    int MonthlyCaseLimit,
    DateTime CreatedAt,
    DateTime? LastLoginAt);

public record AdminAuditLogDto(
    Guid Id,
    Guid? UserId,
    string Action,
    string? EntityType,
    string? EntityId,
    DateTime Timestamp,
    bool Success,
    string? ErrorMessage);

public record UpdateUserStatusRequest(AccountStatus Status);
public record UpdateUserRoleRequest(UserRole Role);
public record UpdateSubscriptionRequest(SubscriptionPlanType PlanType);
