using Mirath.Shared.Entities.Base;
using Mirath.Shared.Enums;
using Mirath.Domain.Enums;

namespace Mirath.Domain.Entities;

public class Heir : BaseEntity
{
    public Guid CaseId { get; set; }
    public HeirType Type { get; set; }
    public string Name { get; set; } = string.Empty;
    public Gender Gender { get; set; }
    public int Count { get; set; } = 1;
    public bool IsAlive { get; set; } = true;
    public bool IsBlocked { get; set; }
    public string? BlockingReason { get; set; }
    
    public virtual Case Case { get; set; } = null!;
}