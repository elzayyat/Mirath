using Mirath.Shared.Entities;
using Mirath.Shared.Enums;

namespace Mirath.Domain.Services;

public interface IFaraidhEngine
{
    Task<CalculationResult> CalculateAsync(
        List<Heir> heirs,
        decimal netEstate,
        Mirath.Domain.Enums.Madhab madhab,
        CancellationToken cancellationToken = default);
}

public record CalculationResult(
    List<HeirShareResult> Shares,
    List<CalculationStepResult> Steps,
    bool IsAwlApplied,
    bool IsRaddApplied,
    double TotalRatio);

public record HeirShareResult(
    Mirath.Shared.Enums.HeirType HeirType,
    string HeirName,
    string Fraction,
    double Ratio,
    decimal Amount,
    string ShareType,
    string Explanation);

public record CalculationStepResult(
    int StepOrder,
    string Title,
    string Description,
    double? BeforeValue,
    double? AfterValue);

public class FaraidhEngine : IFaraidhEngine
{
    public async Task<CalculationResult> CalculateAsync(
        List<Heir> heirs,
        decimal netEstate,
        Mirath.Domain.Enums.Madhab madhab,
        CancellationToken cancellationToken = default)
    {
        // Refactor type handling to ensure Heir.Type is consistently treated as HeirType
        foreach (var heir in heirs)
        {
            if (heir.Type is HeirType parsedType)
            {
                // Process HeirType directly
                heir.Type = parsedType;
            }
            else
            {
                throw new InvalidOperationException("Heir.Type must be of type HeirType.");
            }
        }

        var steps = new List<CalculationStepResult>();
        var results = new List<HeirShareResult>();

        steps.Add(new CalculationStepResult(1, "Validation", "Validating heirs list", null, null));

        foreach (var heir in heirs)
        {
            Console.WriteLine($"Debug: Heir.Type = {heir.Type}");

            var (fraction, ratio, shareType) = CalculateShare(heir, heirs);

            if (ratio > 0)
            {
                results.Add(new HeirShareResult(
                    (Mirath.Shared.Enums.HeirType)heir.Type,
                    heir.Name,
                    fraction,
                    ratio,
                    netEstate * (decimal)ratio,
                    shareType,
                    GetExplanation((Mirath.Shared.Enums.HeirType)heir.Type)));
            }
        }

        double totalRatio = results.Sum(r => r.Ratio);
        bool isAwlApplied = totalRatio > 1.0;

        if (isAwlApplied)
        {
            double adjustment = 1.0 / totalRatio;
            for (int i = 0; i < results.Count; i++)
            {
                var r = results[i];
                results[i] = r with 
                { 
                    Ratio = r.Ratio * adjustment,
                    Amount = netEstate * (decimal)(r.Ratio * adjustment),
                    Explanation = r.Explanation + " (تم تطبيق العول)"
                };
            }
            steps.Add(new CalculationStepResult(3, "Awl Applied", $"Total shares exceeded 100%, adjusted by factor {adjustment:F4}", totalRatio, 1.0));
            totalRatio = 1.0;
        }

        bool isRaddApplied = totalRatio < 0.9999 && !heirs.Any(h => h.Type == Mirath.Shared.Enums.HeirType.Son || h.Type == Mirath.Shared.Enums.HeirType.Father);

        if (isRaddApplied)
        {
            double remainder = 1.0 - totalRatio;
            double adjustment = 1.0 / totalRatio;
            for (int i = 0; i < results.Count; i++)
            {
                var r = results[i];
                results[i] = r with 
                { 
                    Ratio = r.Ratio + (r.Ratio / totalRatio) * remainder,
                    Amount = netEstate * (decimal)(r.Ratio + (r.Ratio / totalRatio) * remainder),
                    Explanation = r.Explanation + " (تم تطبيق الرد)"
                };
            }
            steps.Add(new CalculationStepResult(4, "Radd Applied", $"Surplus {remainder:P2} redistributed to heirs", totalRatio, 1.0));
        }

        return await Task.FromResult(new CalculationResult(results, steps, isAwlApplied, isRaddApplied, results.Sum(r => r.Ratio)));
    }

    private (string Fraction, double Ratio, string ShareType) CalculateShare(Heir heir, List<Heir> allHeirs)
    {
        bool hasChildren = allHeirs.Any(h => h.Type == Mirath.Shared.Enums.HeirType.Son || h.Type == Mirath.Shared.Enums.HeirType.Daughter);
        bool hasSon = allHeirs.Any(h => h.Type == Mirath.Shared.Enums.HeirType.Son);

        return heir.Type switch
        {
            Mirath.Shared.Enums.HeirType.Husband => hasChildren ? ("1/4", 0.25, "Fixed") : ("1/2", 0.50, "Fixed"),
            Mirath.Shared.Enums.HeirType.Wife => hasChildren ? ("1/8", 0.125, "Fixed") : ("1/4", 0.25, "Fixed"),
            Mirath.Shared.Enums.HeirType.Father => hasChildren ? ("1/6", 0.1667, "Fixed") : ("Asaba", 0, "Asaba"),
            Mirath.Shared.Enums.HeirType.Mother => GetMotherShare(allHeirs),
            Mirath.Shared.Enums.HeirType.Daughter => GetDaughterShare(allHeirs),
            Mirath.Shared.Enums.HeirType.Son => ("Asaba", 0, "Asaba"),
            Mirath.Shared.Enums.HeirType.FullSister => GetSisterShare(allHeirs),
            _ => ("0", 0, "None")
        };
    }

    private (string Fraction, double Ratio, string ShareType) GetMotherShare(List<Heir> allHeirs)
    {
        // Placeholder implementation
        return ("1/6", 0.1667, "Fixed");
    }

    private (string Fraction, double Ratio, string ShareType) GetDaughterShare(List<Heir> allHeirs)
    {
        // Placeholder implementation
        return ("1/2", 0.5, "Fixed");
    }

    private (string Fraction, double Ratio, string ShareType) GetSisterShare(List<Heir> allHeirs)
    {
        // Placeholder implementation
        return ("1/2", 0.5, "Fixed");
    }

    private string GetExplanation(Mirath.Shared.Enums.HeirType heirType)
    {
        return heirType switch
        {
            Mirath.Shared.Enums.HeirType.Husband => "الزوج: النصف أو الربع حسب وجود الأولاد (سورة النساء: 12)",
            HeirType.Wife => "الزوجة: الربع أو الثمن حسب وجود الأولاد (سورة النساء: 12)",
            HeirType.Father => "الأب: السدس فرضاً أو العصبة (سورة النساء: 11)",
            HeirType.Mother => "الأم: الثلث أو السدس حسب وجود الإخوة (سورة النساء: 11)",
            HeirType.Daughter => "البنت: النصف أو الثلثان (سورة النساء: 11)",
            HeirType.Son => "الابن: عصبة (يأخذ ضعف الأنثى)",
            HeirType.FullSister => "الأخت الشقيقة: النصف أو الثلثان (سورة النساء: 176)",
            _ => "نصيب شرعي محدد في الكتاب والسنة"
        };
    }
}