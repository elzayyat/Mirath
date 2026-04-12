using MediatR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Mirath.Domain.Entities;
using Mirath.Domain.Enums;
using Mirath.Domain.Exceptions;
using Mirath.Application.Features.Auth.DTOs;
using Mirath.Infrastructure.Identity;
using Mirath.Infrastructure.Persistence;
using Mirath.Infrastructure.Security;

namespace Mirath.Application.Features.Auth.Commands;

public record RegisterCommand(
    string Email,
    string FullName,
    string Password,
    string? PhoneNumber) : IRequest<AuthResponseDto>;

public record RefreshTokenCommand(string RefreshToken) : IRequest<AuthResponseDto>;

public record LogoutCommand(Guid UserId) : IRequest<Unit>;

public record VerifyEmailCommand(string Email, string Code) : IRequest<Unit>;

public record ForgotPasswordCommand(string Email) : IRequest<Unit>;

public record ResetPasswordCommand(string Email, string Token, string NewPassword) : IRequest<Unit>;

public record Enable2FACommand(Guid UserId) : IRequest<TwoFactorSetupDto>;

public record Verify2FACommand(Guid UserId, string Code) : IRequest<Unit>;

public class RegisterCommandHandler : IRequestHandler<RegisterCommand, AuthResponseDto>
{
    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenGenerator _jwtGenerator;
    private readonly ILogger<RegisterCommandHandler> _logger;

    public RegisterCommandHandler(
        ApplicationDbContext context,
        IPasswordHasher passwordHasher,
        IJwtTokenGenerator jwtGenerator,
        ILogger<RegisterCommandHandler> logger)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _jwtGenerator = jwtGenerator;
        _logger = logger;
    }

    public async Task<AuthResponseDto> Handle(RegisterCommand request, CancellationToken cancellationToken)
    {
        var exists = await _context.Users.AnyAsync(u => u.Email == request.Email, cancellationToken);
        if (exists)
            throw new ValidationException("Email is already registered.");

        var user = new User
        {
            Email = request.Email,
            FullName = request.FullName,
            PasswordHash = _passwordHasher.HashPassword(request.Password),
            PhoneNumber = request.PhoneNumber ?? string.Empty,
            Role = UserRole.EndUser,
            IsEmailVerified = false
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync(cancellationToken);

        var tokens = await _jwtGenerator.GenerateTokensAsync(user);
        user.RefreshToken = tokens.RefreshToken;
        user.RefreshTokenExpiry = tokens.RefreshTokenExpiry;
        await _context.SaveChangesAsync(cancellationToken);

        _logger.LogInformation("Registered user {Email}", user.Email);

        return new AuthResponseDto(
            tokens.AccessToken,
            tokens.RefreshToken,
            tokens.AccessTokenExpiry,
            new UserDto(
                user.Id,
                user.Email,
                user.FullName,
                user.Role,
                user.IsEmailVerified,
                user.IsTwoFactorEnabled,
                user.DefaultMadhab,
                user.Language));
    }
}

public class RefreshTokenCommandHandler : IRequestHandler<RefreshTokenCommand, AuthResponseDto>
{
    private readonly ApplicationDbContext _context;
    private readonly IJwtTokenGenerator _jwtGenerator;
    private readonly ILogger<RefreshTokenCommandHandler> _logger;

    public RefreshTokenCommandHandler(
        ApplicationDbContext context,
        IJwtTokenGenerator jwtGenerator,
        ILogger<RefreshTokenCommandHandler> logger)
    {
        _context = context;
        _jwtGenerator = jwtGenerator;
        _logger = logger;
    }

    public async Task<AuthResponseDto> Handle(RefreshTokenCommand request, CancellationToken cancellationToken)
    {
        var user = await _context.Users
            .FirstOrDefaultAsync(
                u => u.RefreshToken == request.RefreshToken && u.RefreshTokenExpiry > DateTime.UtcNow,
                cancellationToken);

        if (user == null)
            throw new UnauthorizedException("Invalid or expired refresh token.");

        var tokens = await _jwtGenerator.GenerateTokensAsync(user);
        user.RefreshToken = tokens.RefreshToken;
        user.RefreshTokenExpiry = tokens.RefreshTokenExpiry;
        await _context.SaveChangesAsync(cancellationToken);

        _logger.LogInformation("Refreshed tokens for user {UserId}", user.Id);

        return new AuthResponseDto(
            tokens.AccessToken,
            tokens.RefreshToken,
            tokens.AccessTokenExpiry,
            new UserDto(
                user.Id,
                user.Email,
                user.FullName,
                user.Role,
                user.IsEmailVerified,
                user.IsTwoFactorEnabled,
                user.DefaultMadhab,
                user.Language));
    }
}

public class LogoutCommandHandler : IRequestHandler<LogoutCommand, Unit>
{
    private readonly ApplicationDbContext _context;

    public LogoutCommandHandler(ApplicationDbContext context) => _context = context;

    public async Task<Unit> Handle(LogoutCommand request, CancellationToken cancellationToken)
    {
        var user = await _context.Users.FindAsync(new object[] { request.UserId }, cancellationToken);
        if (user != null)
        {
            user.RefreshToken = null;
            user.RefreshTokenExpiry = null;
            await _context.SaveChangesAsync(cancellationToken);
        }

        return Unit.Value;
    }
}

public class VerifyEmailCommandHandler : IRequestHandler<VerifyEmailCommand, Unit>
{
    private readonly ApplicationDbContext _context;

    public VerifyEmailCommandHandler(ApplicationDbContext context) => _context = context;

    public async Task<Unit> Handle(VerifyEmailCommand request, CancellationToken cancellationToken)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == request.Email, cancellationToken);
        if (user == null)
            return Unit.Value;

        user.IsEmailVerified = true;
        await _context.SaveChangesAsync(cancellationToken);
        return Unit.Value;
    }
}

public class ForgotPasswordCommandHandler : IRequestHandler<ForgotPasswordCommand, Unit>
{
    public Task<Unit> Handle(ForgotPasswordCommand request, CancellationToken cancellationToken) =>
        Task.FromResult(Unit.Value);
}

public class ResetPasswordCommandHandler : IRequestHandler<ResetPasswordCommand, Unit>
{
    private readonly ApplicationDbContext _context;
    private readonly IPasswordHasher _passwordHasher;

    public ResetPasswordCommandHandler(ApplicationDbContext context, IPasswordHasher passwordHasher)
    {
        _context = context;
        _passwordHasher = passwordHasher;
    }

    public async Task<Unit> Handle(ResetPasswordCommand request, CancellationToken cancellationToken)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == request.Email, cancellationToken);
        if (user == null)
            return Unit.Value;

        user.PasswordHash = _passwordHasher.HashPassword(request.NewPassword);
        await _context.SaveChangesAsync(cancellationToken);
        return Unit.Value;
    }
}

public class Enable2FACommandHandler : IRequestHandler<Enable2FACommand, TwoFactorSetupDto>
{
    private readonly ApplicationDbContext _context;
    private readonly ITwoFactorService _twoFactor;

    public Enable2FACommandHandler(ApplicationDbContext context, ITwoFactorService twoFactor)
    {
        _context = context;
        _twoFactor = twoFactor;
    }

    public async Task<TwoFactorSetupDto> Handle(Enable2FACommand request, CancellationToken cancellationToken)
    {
        var user = await _context.Users.FindAsync(new object[] { request.UserId }, cancellationToken)
                   ?? throw new NotFoundException("User not found");

        var setup = _twoFactor.GenerateSetupCode(user.Email);
        user.TwoFactorSecret = setup.SecretKey;
        await _context.SaveChangesAsync(cancellationToken);

        return new TwoFactorSetupDto(setup.SecretKey, setup.QrCodeImageUrl, setup.ManualEntryKey);
    }
}

public class Verify2FACommandHandler : IRequestHandler<Verify2FACommand, Unit>
{
    private readonly ApplicationDbContext _context;
    private readonly ITwoFactorService _twoFactor;

    public Verify2FACommandHandler(ApplicationDbContext context, ITwoFactorService twoFactor)
    {
        _context = context;
        _twoFactor = twoFactor;
    }

    public async Task<Unit> Handle(Verify2FACommand request, CancellationToken cancellationToken)
    {
        var user = await _context.Users.FindAsync(new object[] { request.UserId }, cancellationToken)
                   ?? throw new NotFoundException("User not found");

        if (user.TwoFactorSecret == null || !_twoFactor.VerifyCode(user.TwoFactorSecret, request.Code))
            throw new UnauthorizedException("Invalid verification code.");

        user.IsTwoFactorEnabled = true;
        user.BackupCodes = _twoFactor.GenerateBackupCodes();
        await _context.SaveChangesAsync(cancellationToken);
        return Unit.Value;
    }
}
