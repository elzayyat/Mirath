namespace Mirath.Infrastructure.Persistence;

public class ChatHistory
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int CaseId { get; set; }
    public string Role { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; }
}