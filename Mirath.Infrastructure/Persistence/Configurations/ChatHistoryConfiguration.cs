using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Mirath.Shared.Entities.Base;

namespace Mirath.Infrastructure.Persistence.Configurations;

public class ChatHistoryConfiguration : IEntityTypeConfiguration<ChatHistory>
{
    public void Configure(EntityTypeBuilder<ChatHistory> builder)
    {
        builder.ToTable("ChatHistories");
        
        builder.HasKey(c => c.Id);
        
        builder.Property(c => c.Role)
            .IsRequired()
            .HasMaxLength(20);
        
        builder.Property(c => c.Content)
            .IsRequired()
            .HasColumnType("text");
        
        builder.HasIndex(c => c.UserId);
        builder.HasIndex(c => c.CaseId);
        builder.HasIndex(c => c.Timestamp);
    }
}

// Add this entity to Domain
public class ChatHistory : BaseEntity
{
    public Guid UserId { get; set; }
    public Guid? CaseId { get; set; }
    public string Role { get; set; } = string.Empty; // "user" or "assistant"
    public string Content { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
    public bool IsDeleted { get; set; }
}