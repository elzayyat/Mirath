using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Mirath.Domain.Entities;
using Mirath.Shared.Enums;

namespace Mirath.Infrastructure.Persistence.Configurations;

public class HeirConfiguration : IEntityTypeConfiguration<Heir>
{
    public void Configure(EntityTypeBuilder<Heir> builder)
    {
        builder.HasKey(h => h.Id);

        builder.Property(h => h.Type)
            .HasConversion(
                v => v.ToString(),
                v => Enum.Parse<HeirType>(v))
            .IsRequired();

        builder.Property(h => h.Name)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(h => h.Gender)
            .IsRequired();

        builder.HasOne(h => h.Case)
            .WithMany(c => c.Heirs)
            .HasForeignKey(h => h.CaseId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
