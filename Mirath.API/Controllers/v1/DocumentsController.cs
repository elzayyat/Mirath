using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Mirath.Application.Features.Documents.Commands;
using Mirath.Application.Features.Documents.DTOs;
using Mirath.Application.Features.Documents.Queries;
using MediatR;

namespace Mirath.API.Controllers.v1;

[Authorize]
public class DocumentsController : BaseApiController
{
    private readonly IMediator _mediator;
    
    public DocumentsController(IMediator mediator)
    {
        _mediator = mediator;
    }
    
    /// <summary>
    /// Generate inheritance document
    /// </summary>
    [HttpPost("generate")]
    [ProducesResponseType(typeof(ApiResponse<DocumentGenerationResultDto>), StatusCodes.Status200OK)]
    public async Task<ActionResult<DocumentGenerationResultDto>> GenerateDocument([FromBody] GenerateDocumentCommand command)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var result = await _mediator.Send(command with { UserId = userId });
        return Ok(result, "Document generated successfully");
    }
    
    /// <summary>
    /// Batch generate multiple documents
    /// </summary>
    [HttpPost("batch-generate")]
    public async Task<ActionResult<BatchGenerationResultDto>> BatchGenerateDocuments([FromBody] BatchGenerateDocumentsCommand command)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var result = await _mediator.Send(command with { UserId = userId });
        return Ok(result, "Batch generation started");
    }
    
    /// <summary>
    /// Get all documents for a case
    /// </summary>
    [HttpGet("cases/{caseId:guid}")]
    public async Task<ActionResult<List<DocumentDto>>> GetCaseDocuments(Guid caseId)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var query = new GetCaseDocumentsQuery(caseId, userId);
        var result = await _mediator.Send(query);
        return Ok(result);
    }
    
    /// <summary>
    /// Download document by ID
    /// </summary>
    [HttpGet("{documentId:guid}/download")]
    public async Task<IActionResult> DownloadDocument(Guid documentId)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var query = new DownloadDocumentQuery(documentId, userId);
        var (fileStream, fileName, contentType) = await _mediator.Send(query);
        return File(fileStream, contentType, fileName);
    }
    
    /// <summary>
    /// Preview document before generation
    /// </summary>
    [HttpPost("preview")]
    public async Task<ActionResult<string>> PreviewDocument([FromBody] PreviewDocumentCommand command)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        var result = await _mediator.Send(command with { UserId = userId });
        return Ok(result, "Preview generated");
    }
    
    /// <summary>
    /// Delete document
    /// </summary>
    [HttpDelete("{documentId:guid}")]
    public async Task<IActionResult> DeleteDocument(Guid documentId)
    {
        var userId = Guid.Parse(User.FindFirst("userId")?.Value ?? throw new UnauthorizedAccessException());
        await _mediator.Send(new DeleteDocumentCommand(documentId, userId));
        return Ok(new { message = "Document deleted successfully" });
    }
    
    /// <summary>
    /// Verify document authenticity by QR code
    /// </summary>
    [HttpGet("verify/{verificationCode}")]
    [AllowAnonymous]
    public async Task<ActionResult<DocumentVerificationDto>> VerifyDocument(string verificationCode)
    {
        var query = new VerifyDocumentQuery(verificationCode);
        var result = await _mediator.Send(query);
        return Ok(result);
    }
}