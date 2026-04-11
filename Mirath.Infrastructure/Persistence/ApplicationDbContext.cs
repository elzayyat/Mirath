using Microsoft.EntityFrameworkCore;
using DomainEntities = Mirath.Domain.Entities;
using SharedEntities = Mirath.Shared.Entities;
using Mirath.Infrastructure.Persistence.Configurations;
using Mirath.Shared.Enums;
using DomainUser = Mirath.Domain.Entities.User;
using SharedUser = Mirath.Shared.Entities.User;
using DomainDocument = Mirath.Shared.Entities.Document;
using QuestPdfDocument = QuestPDF.Fluent.Document;
using Mirath.Domain.Entities;
using Mirath.Shared.Entities;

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

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        
        modelBuilder.ApplyConfiguration(new UserConfiguration());
        modelBuilder.ApplyConfiguration(new CaseConfiguration());
        modelBuilder.ApplyConfiguration(new HeirConfiguration());
        modelBuilder.ApplyConfiguration(new CalculationConfiguration());
        
        // Seed data
        SeedRoles(modelBuilder);
    }

    private void SeedRoles(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>().HasData(new User
        {
            Id = Guid.Parse("11111111-1111-1111-1111-111111111111"),
            Email = "admin@mirath.com",
            FullName = "System Admin",
            PasswordHash = "$2a$11$K7Xp9Xp9Xp9Xp9Xp9Xp9Xu",
            Role = Enums.UserRole.Admin,
            IsEmailVerified = true,
            CreatedAt = DateTime.UtcNow
        });
    }
}