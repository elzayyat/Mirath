using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Mirath.Application.Features.Cases.Commands;
using Mirath.Application.Features.Cases.DTOs;
using Mirath.Application.Features.Cases.Queries;
using MediatR;

namespace Mirath.API.Controllers.v1;

[Authorize]
public class CasesController : BaseApiController
{
    private readonly IMediator _mediator;
    
    public CasesController(IMediator mediator)
    {
        _mediator = mediator;
    }
    
    /// <summary>
    /// Get all cases for current user (paginated)
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(ApiResponse<PaginatedResult<CaseListDto>>), StatusCodes.Status200OK)]
    public async Task<ActionResult<PaginatedResult<CaseListDto>>> GetCases(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] string? status = null,
        [FromQuery] string? search = null,
        [FromQuery] DateTime? fromDate = null,
        [FromQuery] DateTime? toDate = null)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var query = new GetCasesQuery(userId, page, pageSize, status, search, fromDate, toDate);
        var result = await _mediator.Send(query);
        return Ok(result);
    }
    
    /// <summary>
    /// Get case by ID with all details
    /// </summary>
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<CaseDetailDto>> GetCaseById(Guid id)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var query = new GetCaseByIdQuery(id, userId);
        var result = await _mediator.Send(query);
        return Ok(result);
    }
    
    /// <summary>
    /// Create new inheritance case
    /// </summary>
    [HttpPost]
    public async Task<ActionResult<CaseDto>> CreateCase([FromBody] CreateCaseCommand command)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var result = await _mediator.Send(command with { UserId = userId });
        return Created($"/api/v1/cases/{result.Id}", result, "Case created successfully");
    }
    
    /// <summary>
    /// Update existing case
    /// </summary>
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<CaseDto>> UpdateCase(Guid id, [FromBody] UpdateCaseCommand command)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var result = await _mediator.Send(command with { Id = id, UserId = userId });
        return Ok(result, "Case updated successfully");
    }
    
    /// <summary>
    /// Delete case (soft delete)
    /// </summary>
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteCase(Guid id)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        await _mediator.Send(new DeleteCaseCommand(id, userId));
        return Ok(new { message = "Case deleted successfully" });
    }
    
    /// <summary>
    /// Add heir to case
    /// </summary>
    [HttpPost("{caseId:guid}/heirs")]
    public async Task<ActionResult<HeirDto>> AddHeir(Guid caseId, [FromBody] AddHeirCommand command)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var result = await _mediator.Send(command with { CaseId = caseId, UserId = userId });
        return Ok(result, "Heir added successfully");
    }
    
    /// <summary>
    /// Update heir
    /// </summary>
    [HttpPut("{caseId:guid}/heirs/{heirId:guid}")]
    public async Task<ActionResult<HeirDto>> UpdateHeir(Guid caseId, Guid heirId, [FromBody] UpdateHeirCommand command)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var result = await _mediator.Send(command with { CaseId = caseId, HeirId = heirId, UserId = userId });
        return Ok(result, "Heir updated successfully");
    }
    
    /// <summary>
    /// Remove heir from case
    /// </summary>
    [HttpDelete("{caseId:guid}/heirs/{heirId:guid}")]
    public async Task<IActionResult> RemoveHeir(Guid caseId, Guid heirId)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        await _mediator.Send(new RemoveHeirCommand(caseId, heirId, userId));
        return Ok(new { message = "Heir removed successfully" });
    }
    
    /// <summary>
    /// Add asset to case
    /// </summary>
    [HttpPost("{caseId:guid}/assets")]
    public async Task<ActionResult<AssetDto>> AddAsset(Guid caseId, [FromBody] AddAssetCommand command)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var result = await _mediator.Send(command with { CaseId = caseId, UserId = userId });
        return Ok(result, "Asset added successfully");
    }
    
    /// <summary>
    /// Update asset
    /// </summary>
    [HttpPut("{caseId:guid}/assets/{assetId:guid}")]
    public async Task<ActionResult<AssetDto>> UpdateAsset(Guid caseId, Guid assetId, [FromBody] UpdateAssetCommand command)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var result = await _mediator.Send(command with { CaseId = caseId, AssetId = assetId, UserId = userId });
        return Ok(result, "Asset updated successfully");
    }
    
    /// <summary>
    /// Remove asset from case
    /// </summary>
    [HttpDelete("{caseId:guid}/assets/{assetId:guid}")]
    public async Task<IActionResult> RemoveAsset(Guid caseId, Guid assetId)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        await _mediator.Send(new RemoveAssetCommand(caseId, assetId, userId));
        return Ok(new { message = "Asset removed successfully" });
    }
    
    /// <summary>
    /// Get all heirs for a case
    /// </summary>
    [HttpGet("{caseId:guid}/heirs")]
    public async Task<ActionResult<List<HeirDto>>> GetHeirs(Guid caseId)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var query = new GetCaseHeirsQuery(caseId, userId);
        var result = await _mediator.Send(query);
        return Ok(result);
    }
    
    /// <summary>
    /// Get all assets for a case
    /// </summary>
    [HttpGet("{caseId:guid}/assets")]
    public async Task<ActionResult<List<AssetDto>>> GetAssets(Guid caseId)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var query = new GetCaseAssetsQuery(caseId, userId);
        var result = await _mediator.Send(query);
        return Ok(result);
    }
}