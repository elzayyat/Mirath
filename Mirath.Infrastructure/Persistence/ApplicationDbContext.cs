using Microsoft.EntityFrameworkCore;
using DomainEntities = Mirath.Domain.Entities;
using Mirath.Domain.Enums;
using Mirath.Infrastructure.Persistence.Configurations;

namespace Mirath.Infrastructure.Persistence;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options) { }

    public DbSet<DomainEntities.User> Users => Set<DomainEntities.User>();
    public DbSet<DomainEntities.Case> Cases => Set<DomainEntities.Case>();
    public DbSet<DomainEntities.Heir> Heirs => Set<DomainEntities.Heir>();
    public DbSet<DomainEntities.Asset> Assets => Set<DomainEntities.Asset>();
    public DbSet<DomainEntities.Debt> Debts => Set<DomainEntities.Debt>();
    public DbSet<DomainEntities.Calculation> Calculations => Set<DomainEntities.Calculation>();
    public DbSet<DomainEntities.HeirShare> HeirShares => Set<DomainEntities.HeirShare>();
    public DbSet<DomainEntities.CalculationStep> CalculationSteps => Set<DomainEntities.CalculationStep>();
    public DbSet<DomainEntities.Document> Documents => Set<DomainEntities.Document>();
    public DbSet<DomainEntities.Notification> Notifications => Set<DomainEntities.Notification>();
    public DbSet<DomainEntities.AuditLog> AuditLogs => Set<DomainEntities.AuditLog>();
    public DbSet<ChatHistory> ChatHistories => Set<ChatHistory>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfiguration(new UserConfiguration());
        modelBuilder.ApplyConfiguration(new CaseConfiguration());
        modelBuilder.ApplyConfiguration(new HeirConfiguration());
        modelBuilder.ApplyConfiguration(new CalculationConfiguration());
        modelBuilder.ApplyConfiguration(new ChatHistoryConfiguration());

        SeedRoles(modelBuilder);
    }

    private void SeedRoles(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<DomainEntities.User>().HasData(new DomainEntities.User
        {
            Id = Guid.Parse("11111111-1111-1111-1111-111111111111"),
            Email = "admin@mirath.com",
            FullName = "System Admin",
            PasswordHash = "$2a$11$K7Xp9Xp9Xp9Xp9Xp9Xp9Xu",
            Role = UserRole.Admin,
            IsEmailVerified = true,
            CreatedAt = DateTime.UtcNow
        });
    }
}
