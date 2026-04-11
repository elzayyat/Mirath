using Xunit;
using Mirath.Domain.Services;
using Mirath.Shared.Entities;
using Mirath.Domain.Enums;

namespace Mirath.Tests.CalculationEngine;

public class EdgeCasesTests
{
    private readonly FaraidhEngine _engine;
    
    public EdgeCasesTests()
    {
        _engine = new FaraidhEngine();
    }
    
    [Fact]
    public async Task Case_Umariyatain_MotherGetsOneThirdOfRemainder()
    {
        // الحالة العمرية: زوج + أب + أم
        var heirs = new List<Heir>
        {
            new() { Type = HeirType.Husband, Name = "الزوج", Count = 1 },
            new() { Type = HeirType.Father, Name = "الأب", Count = 1 },
            new() { Type = HeirType.Mother, Name = "الأم", Count = 1 }
        };
        
        var netEstate = new Money(100000, "USD");
        
        var result = await _engine.CalculateAsync(heirs, netEstate, Madhab.General, CancellationToken.None);
        
        var motherShare = result.Shares.First(s => s.HeirType == HeirType.Mother);
        
        // الأم تأخذ 1/3 الباقي بعد الزوج = 1/3 × 50000 = 16666.67
        Assert.Equal(16666.67m, motherShare.Amount, 2);
    }
    
    [Fact]
    public async Task Case_Awl_TotalSharesExceedsOne()
    {
        // حالة العول: زوج + أخت شقيقة + أم
        var heirs = new List<Heir>
        {
            new() { Type = HeirType.Husband, Name = "الزوج", Count = 1 },
            new() { Type = HeirType.FullSister, Name = "الأخت الشقيقة", Count = 1 },
            new() { Type = HeirType.Mother, Name = "الأم", Count = 1 }
        };
        
        var netEstate = new Money(100000, "USD");
        
        var result = await _engine.CalculateAsync(heirs, netEstate, Madhab.General, CancellationToken.None);
        
        Assert.True(result.IsAwlApplied);
        
        var totalRatio = result.Shares.Sum(s => s.Ratio);
        Assert.Equal(1.0, totalRatio, 6);
    }
    
    [Fact]
    public async Task Case_Radd_SurplusReturn()
    {
        // حالة الرد: أم + بنت (لا يوجد عصبة)
        var heirs = new List<Heir>
        {
            new() { Type = HeirType.Mother, Name = "الأم", Count = 1 },
            new() { Type = HeirType.Daughter, Name = "البنت", Count = 1 }
        };
        
        var netEstate = new Money(150000, "USD");
        
        var result = await _engine.CalculateAsync(heirs, netEstate, Madhab.General, CancellationToken.None);
        
        Assert.True(result.IsRaddApplied);
        
        var motherShare = result.Shares.First(s => s.HeirType == HeirType.Mother);
        var daughterShare = result.Shares.First(s => s.HeirType == HeirType.Daughter);
        
        // الأم: 1/6 + رد = 30000
        // البنت: 1/2 + رد = 120000
        Assert.Equal(30000m, motherShare.Amount);
        Assert.Equal(120000m, daughterShare.Amount);
    }
    
    [Fact]
    public async Task Case_GrandFatherWithBrothers_Shafii()
    {
        // الجد مع الإخوة - المذهب الشافعي
        var heirs = new List<Heir>
        {
            new() { Type = HeirType.GrandFather, Name = "الجد", Count = 1 },
            new() { Type = HeirType.FullBrother, Name = "الأخ الشقيق", Count = 2 }
        };
        
        var netEstate = new Money(100000, "USD");
        
        var result = await _engine.CalculateAsync(heirs, netEstate, Madhab.Shafii, CancellationToken.None);
        
        var grandFatherShare = result.Shares.First(s => s.HeirType == HeirType.GrandFather);
        
        // في الشافعي: الجد يقاسم الإخوة
        Assert.InRange(grandFatherShare.Amount, 30000m, 35000m);
    }
    
    [Fact]
    public async Task Case_DaughterWithGrandDaughter()
    {
        // بنت + بنت ابن
        var heirs = new List<Heir>
        {
            new() { Type = HeirType.Daughter, Name = "البنت", Count = 1 },
            new() { Type = HeirType.GrandDaughter, Name = "بنت الابن", Count = 1 }
        };
        
        var netEstate = new Money(120000, "USD");
        
        var result = await _engine.CalculateAsync(heirs, netEstate, Madhab.General, CancellationToken.None);
        
        var daughterShare = result.Shares.First(s => s.HeirType == HeirType.Daughter);
        var grandDaughterShare = result.Shares.First(s => s.HeirType == HeirType.GrandDaughter);
        
        // البنت: 1/2 = 60000
        // بنت الابن: 1/6 = 20000 (تكملة الثلثين)
        Assert.Equal(60000m, daughterShare.Amount);
        Assert.Equal(20000m, grandDaughterShare.Amount);
    }
    
    [Fact]
    public async Task Case_Musharaka()
    {
        // المسألة المشتركة
        var heirs = new List<Heir>
        {
            new() { Type = HeirType.Husband, Name = "الزوج", Count = 1 },
            new() { Type = HeirType.Mother, Name = "الأم", Count = 1 },
            new() { Type = HeirType.MaternalBrother, Name = "أخ لأم", Count = 2 },
            new() { Type = HeirType.FullBrother, Name = "أخ شقيق", Count = 3 }
        };
        
        var netEstate = new Money(100000, "USD");
        
        var result = await _engine.CalculateAsync(heirs, netEstate, Madhab.General, CancellationToken.None);
        
        // الزوج: 1/2 = 50000
        // الأم: 1/6 = 16666.67
        // الباقي: 33333.33 يقسم على 5 إخوة = 6666.67 لكل أخ
        var husbandShare = result.Shares.First(s => s.HeirType == HeirType.Husband);
        var motherShare = result.Shares.First(s => s.HeirType == HeirType.Mother);
        
        Assert.Equal(50000m, husbandShare.Amount);
        Assert.Equal(16666.67m, motherShare.Amount, 2);
    }
    
    [Fact]
    public async Task Case_MultipleWives()
    {
        // تعدد الزوجات (4 زوجات)
        var heirs = new List<Heir>
        {
            new() { Type = HeirType.Wife, Name = "الزوجة الأولى", Count = 4 },
            new() { Type = HeirType.Son, Name = "الابن", Count = 1 }
        };
        
        var netEstate = new Money(100000, "USD");
        
        var result = await _engine.CalculateAsync(heirs, netEstate, Madhab.General, CancellationToken.None);
        
        var wifeShare = result.Shares.First(s => s.HeirType == HeirType.Wife);
        
        // الزوجات: 1/8 = 12500، تقسم على 4 = 3125 لكل زوجة
        Assert.Equal(3125m, wifeShare.Amount);
    }
    
    [Fact]
    public async Task Case_NoAsaba_RaddApplied()
    {
        // لا يوجد عصبة - يطبق الرد
        var heirs = new List<Heir>
        {
            new() { Type = HeirType.Mother, Name = "الأم", Count = 1 },
            new() { Type = HeirType.Daughter, Name = "البنت", Count = 2 }
        };
        
        var netEstate = new Money(100000, "USD");
        
        var result = await _engine.CalculateAsync(heirs, netEstate, Madhab.General, CancellationToken.None);
        
        Assert.True(result.IsRaddApplied);
        
        var totalAmount = result.Shares.Sum(s => s.Amount);
        Assert.Equal(100000m, totalAmount);
    }
    
    [Fact]
    public async Task Case_Validation_InvalidCombination()
    {
        // حالة غير صحيحة: زوج + زوجة
        var heirs = new List<Heir>
        {
            new() { Type = HeirType.Husband, Name = "الزوج", Count = 1 },
            new() { Type = HeirType.Wife, Name = "الزوجة", Count = 1 }
        };
        
        var netEstate = new Money(100000, "USD");
        
        await Assert.ThrowsAsync<ValidationException>(async () =>
            await _engine.CalculateAsync(heirs, netEstate, Madhab.General, CancellationToken.None));
    }
}