using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Mirath.Application.Common.Models;
using Mirath.Application.Features.Auth.Commands;
using Mirath.Application.Features.Auth.DTOs;
using Mirath.Application.Features.Auth.Queries;
using MediatR;

namespace Mirath.API.Controllers.v1;

public class AuthController : BaseApiController
{
    private readonly IMediator _mediator;
    private readonly ILogger<AuthController> _logger;
    
    public AuthController(IMediator mediator, ILogger<AuthController> logger)
    {
        _mediator = mediator;
        _logger = logger;
    }
    
    /// <summary>
    /// Register a new user account
    /// </summary>
    [HttpPost("register")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(ApiResponse<AuthResponseDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<AuthResponseDto>> Register([FromBody] RegisterCommand command)
    {
        var result = await _mediator.Send(command);
        _logger.LogInformation("New user registered: {Email}", command.Email);
        return Ok(result, "Registration successful. Please verify your email.");
    }
    
    /// <summary>
    /// Login to existing account
    /// </summary>
    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponseDto>> Login([FromBody] LoginCommand command)
    {
        var result = await _mediator.Send(command);
        return Ok(result, "Login successful");
    }
    
    /// <summary>
    /// Refresh JWT token
    /// </summary>
    [HttpPost("refresh-token")]
    [AllowAnonymous]
    public async Task<ActionResult<AuthResponseDto>> RefreshToken([FromBody] RefreshTokenCommand command)
    {
        var result = await _mediator.Send(command);
        return Ok(result, "Token refreshed successfully");
    }
    
    /// <summary>
    /// Logout current user
    /// </summary>
    [HttpPost("logout")]
    [Authorize]
    public async Task<IActionResult> Logout()
    {
        var userId = User.FindFirst("userId")?.Value;
        if (userId != null)
        {
            await _mediator.Send(new LogoutCommand(Guid.Parse(userId)));
        }
        return new OkObjectResult(new { message = "Logged out successfully" });
    }
    
    /// <summary>
    /// Verify email address with OTP
    /// </summary>
    [HttpPost("verify-email")]
    [AllowAnonymous]
    public async Task<IActionResult> VerifyEmail([FromBody] VerifyEmailCommand command)
    {
        await _mediator.Send(command);
        return new OkObjectResult(new { message = "Email verified successfully" });
    }
    
    /// <summary>
    /// Request password reset
    /// </summary>
    [HttpPost("forgot-password")]
    [AllowAnonymous]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordCommand command)
    {
        await _mediator.Send(command);
        return new OkObjectResult(new { message = "If the email exists, a reset link has been sent" });
    }
    
    /// <summary>
    /// Reset password with token
    /// </summary>
    [HttpPost("reset-password")]
    [AllowAnonymous]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordCommand command)
    {
        await _mediator.Send(command);
        return new OkObjectResult(new { message = "Password reset successfully" });
    }
    
    /// <summary>
    /// Enable Two-Factor Authentication
    /// </summary>
    [HttpPost("enable-2fa")]
    [Authorize]
    public async Task<ActionResult<TwoFactorSetupDto>> EnableTwoFactor()
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var result = await _mediator.Send(new Enable2FACommand(userId));
        return Ok(result, "2FA setup initiated. Scan the QR code.");
    }
    
    /// <summary>
    /// Verify and activate Two-Factor Authentication
    /// </summary>
    [HttpPost("verify-2fa")]
    [Authorize]
    public async Task<IActionResult> VerifyTwoFactor([FromBody] Verify2FACommand command)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        await _mediator.Send(command with { UserId = userId });
        return new OkObjectResult(new { message = "2FA enabled successfully" });
    }
    
    /// <summary>
    /// Get current user information
    /// </summary>
    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<UserDto>> GetCurrentUser()
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var result = await _mediator.Send(new GetCurrentUserQuery(userId));
        return Ok(result);
    }
}