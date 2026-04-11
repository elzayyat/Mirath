using Mirath.Domain.Enums;

namespace Mirath.Application.Features.Auth.DTOs;

public record AuthResponseDto(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresAt,
    UserDto User);

public record UserDto(
    Guid Id,
    string Email,
    string FullName,
    UserRole Role,
    bool IsEmailVerified,
    bool IsTwoFactorEnabled,
    Madhab DefaultMadhab,
    string Language);

public record TwoFactorSetupDto(
    string SecretKey,
    string QrCodeImageUrl,
    string ManualEntryKey);

public record LoginDto(string Email, string Password);
public record RegisterDto(string Email, string FullName, string Password, string? PhoneNumber);