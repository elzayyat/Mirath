using Microsoft.AspNetCore.Mvc;
using Mirath.Application.Common.Models;

namespace Mirath.API.Controllers;

[ApiController]
[Route("api/v1/[controller]")]
[Produces("application/json")]
[ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status200OK)]
[ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status400BadRequest)]
[ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status401Unauthorized)]
[ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status403Forbidden)]
[ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status404NotFound)]
[ProducesResponseType(typeof(ApiResponse<object>), StatusCodes.Status500InternalServerError)]
public abstract class BaseApiController : ControllerBase
{
    protected ActionResult<T> Ok<T>(T data, string message = "Success")
    {
        return base.Ok(new ApiResponse<T>(true, data, message));
    }
    
    protected ActionResult<T> Created<T>(string uri, T data, string message = "Created successfully")
    {
        return base.Created(uri, new ApiResponse<T>(true, data, message));
    }
    
    protected ActionResult BadRequest(string message, Dictionary<string, string[]>? errors = null)
    {
        return base.BadRequest(new ApiResponse<object>(false, null, message, errors));
    }
    
    protected ActionResult NotFound(string message = "Resource not found")
    {
        return base.NotFound(new ApiResponse<object>(false, null, message));
    }
    
    protected ActionResult Unauthorized(string message = "Unauthorized access")
    {
        return base.Unauthorized(new ApiResponse<object>(false, null, message));
    }
    
    protected ActionResult Forbidden(string message = "Access denied")
    {
        return base.StatusCode(StatusCodes.Status403Forbidden, new ApiResponse<object>(false, null, message));
    }
}

public record ApiResponse<T>(
    bool Success,
    T? Data,
    string Message,
    Dictionary<string, string[]>? Errors = null);