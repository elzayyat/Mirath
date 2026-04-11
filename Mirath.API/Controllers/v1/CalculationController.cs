using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Mirath.Application.Features.Calculation.Commands;
using Mirath.Application.Features.Calculation.DTOs;
using Mirath.Application.Features.Calculation.Queries;
using MediatR;

namespace Mirath.API.Controllers.v1;

[Authorize]
public class CalculationController : BaseApiController
{
    private readonly IMediator _mediator;
    
    public CalculationController(IMediator mediator)
    {
        _mediator = mediator;
    }
    
    /// <summary>
    /// Calculate inheritance for a case
    /// </summary>
    [HttpPost("cases/{caseId:guid}/calculate")]
    [ProducesResponseType(typeof(ApiResponse<CalculationResultDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<CalculationResultDto>> CalculateInheritance(
        Guid caseId,
        [FromBody] CalculateInheritanceCommand? command = null)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var result = await _mediator.Send(new CalculateInheritanceCommand(caseId, userId, command?.Madhab));
        return Ok(result, "Calculation completed successfully");
    }
    
    /// <summary>
    /// Get calculation history for a case
    /// </summary>
    [HttpGet("cases/{caseId:guid}/calculations")]
    public async Task<ActionResult<List<CalculationHistoryDto>>> GetCalculationHistory(Guid caseId)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var query = new GetCalculationHistoryQuery(caseId, userId);
        var result = await _mediator.Send(query);
        return Ok(result);
    }
    
    /// <summary>
    /// Get specific calculation by ID
    /// </summary>
    [HttpGet("calculations/{calculationId:guid}")]
    public async Task<ActionResult<CalculationResultDto>> GetCalculation(Guid calculationId)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var query = new GetCalculationByIdQuery(calculationId, userId);
        var result = await _mediator.Send(query);
        return Ok(result);
    }
    
    /// <summary>
    /// Compare calculation results across all four madhabs
    /// </summary>
    [HttpPost("cases/{caseId:guid}/compare-madhabs")]
    public async Task<ActionResult<MadhabComparisonDto>> CompareMadhabs(Guid caseId)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var query = new CompareMadhabsQuery(caseId, userId);
        var result = await _mediator.Send(query);
        return Ok(result);
    }
    
    /// <summary>
    /// Validate heirs before calculation
    /// </summary>
    [HttpPost("cases/{caseId:guid}/validate")]
    public async Task<ActionResult<ValidationResultDto>> ValidateHeirs(Guid caseId)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var query = new ValidateHeirsQuery(caseId, userId);
        var result = await _mediator.Send(query);
        return Ok(result);
    }
    
    /// <summary>
    /// Get step-by-step explanation for calculation
    /// </summary>
    [HttpGet("calculations/{calculationId:guid}/explanation")]
    public async Task<ActionResult<ExplanationDto>> GetExplanation(Guid calculationId)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var query = new GetCalculationExplanationQuery(calculationId, userId);
        var result = await _mediator.Send(query);
        return Ok(result);
    }
}