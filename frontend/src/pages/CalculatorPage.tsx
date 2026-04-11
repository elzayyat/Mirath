import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Plus, Minus, ArrowRight, ArrowLeft, Calculator, Download, Share2, FileText } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import { calculateInheritance, type DeceasedInfo, type Heir, type HeirType, type Madhab } from "@/lib/inheritance";
import ResultsDisplay from "@/components/ResultsDisplay";
import { AVAILABLE_HEIRS, getHeirLabel, getHeirLabelAr } from "@/lib/heirs-data";

const MADHAB_OPTIONS: { value: Madhab; label: string; labelAr: string }[] = [
  { value: "general", label: "General / Majority View", labelAr: "الرأي العام" },
  { value: "hanafi", label: "Hanafi", labelAr: "حنفي" },
  { value: "shafii", label: "Shafi'i", labelAr: "شافعي" },
  { value: "maliki", label: "Maliki", labelAr: "مالكي" },
  { value: "hanbali", label: "Hanbali", labelAr: "حنبلي" },
];

const CalculatorPage = () => {
  const { language, dir, t } = useLanguage();
  const [step, setStep] = useState(1);
  const [madhab, setMadhab] = useState<Madhab>("general");
  const [deceased, setDeceased] = useState<DeceasedInfo>({
    name: "",
    gender: "male",
    totalEstate: 0,
    debts: 0,
    funeralExpenses: 0,
    bequests: 0,
  });
  const [heirs, setHeirs] = useState<Heir[]>([]);
  const [result, setResult] = useState<ReturnType<typeof calculateInheritance> | null>(null);

  const addHeir = (type: HeirType) => {
    const existing = heirs.find((h) => h.type === type);
    if (existing) {
      setHeirs(heirs.map((h) => (h.type === type ? { ...h, count: h.count + 1 } : h)));
    } else {
      setHeirs([
        ...heirs,
        {
          id: crypto.randomUUID(),
          type,
          name: getHeirLabel(type),
          count: 1,
        },
      ]);
    }
  };

  const removeHeir = (type: HeirType) => {
    const existing = heirs.find((h) => h.type === type);
    if (existing && existing.count > 1) {
      setHeirs(heirs.map((h) => (h.type === type ? { ...h, count: h.count - 1 } : h)));
    } else {
      setHeirs(heirs.filter((h) => h.type !== type));
    }
  };

  const getCount = (type: HeirType) => heirs.find((h) => h.type === type)?.count || 0;

  const handleCalculate = () => {
    const res = calculateInheritance(deceased, heirs, madhab);
    setResult(res);
    setStep(3);
  };

  const categories = [...new Map(AVAILABLE_HEIRS.map((h) => [h.category, h.category])).values()];

  const filteredHeirs = AVAILABLE_HEIRS.filter((h) => {
    if (deceased.gender === "male" && h.type === "husband") return false;
    if (deceased.gender === "female" && h.type === "wife") return false;
    return true;
  });

  // Calculate net estate
  const netEstate = deceased.totalEstate - deceased.debts - deceased.funeralExpenses - deceased.bequests;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      <div className="container mx-auto max-w-5xl px-6 py-12">
        {/* Header with Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-12 h-12 gold-gradient rounded-full flex items-center justify-center">
              <span className="text-2xl font-arabic text-emerald-dark">م</span>
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-dark to-gold bg-clip-text text-transparent">
              Mirath
            </h1>
            <span className="text-2xl font-arabic text-gold">ميراث</span>
          </div>
          <p className="text-muted-foreground">Islamic Inheritance Calculator</p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center gap-2 mb-10">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
                  step >= s ? "gold-gradient text-emerald-dark shadow-md" : "bg-muted text-muted-foreground"
                }`}
              >
                {s}
              </div>
              {s < 3 && <div className={`w-12 h-0.5 rounded-full ${step > s ? "bg-gold" : "bg-border"}`} />}
            </div>
          ))}
        </div>

        {/* Step 1: Estate Information */}
        {step === 1 && (
          <Card className="animate-fade-in shadow-lg border-gold/20">
            <CardHeader className="bg-gradient-to-r from-emerald-dark/5 to-transparent">
              <CardTitle className="flex items-center gap-3">
                <span>Estate Information</span>
                <span className="text-gold font-arabic text-lg">معلومات التركة</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Deceased Name</Label>
                  <Input
                    placeholder="Enter name / اسم المتوفى"
                    value={deceased.name}
                    onChange={(e) => setDeceased({ ...deceased, name: e.target.value })}
                    className="border-gold/20 focus:border-gold"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Gender of Deceased</Label>
                  <Select value={deceased.gender} onValueChange={(v: "male" | "female") => setDeceased({ ...deceased, gender: v })}>
                    <SelectTrigger className="border-gold/20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male (ذكر)</SelectItem>
                      <SelectItem value="female">Female (أنثى)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Madhab (School of Jurisprudence)</Label>
                <Select value={madhab} onValueChange={(v: Madhab) => setMadhab(v)}>
                  <SelectTrigger className="border-gold/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MADHAB_OPTIONS.map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {language === "en" ? m.label : `${m.labelAr} (${m.label})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Total Estate Value</Label>
                  <Input
                    type="number"
                    min={0}
                    step={1000}
                    placeholder="0.00"
                    value={deceased.totalEstate || ""}
                    onChange={(e) => setDeceased({ ...deceased, totalEstate: parseFloat(e.target.value) || 0 })}
                    className="border-gold/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Debts (ديون)</Label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="0.00"
                    value={deceased.debts || ""}
                    onChange={(e) => setDeceased({ ...deceased, debts: parseFloat(e.target.value) || 0 })}
                    className="border-gold/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Funeral Expenses (مصاريف الجنازة)</Label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="0.00"
                    value={deceased.funeralExpenses || ""}
                    onChange={(e) => setDeceased({ ...deceased, funeralExpenses: parseFloat(e.target.value) || 0 })}
                    className="border-gold/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Bequests / Will (وصية) — max 1/3</Label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="0.00"
                    value={deceased.bequests || ""}
                    onChange={(e) => setDeceased({ ...deceased, bequests: parseFloat(e.target.value) || 0 })}
                    className="border-gold/20"
                  />
                  {deceased.bequests > netEstate / 2 && netEstate > 0 && (
                    <p className="text-xs text-destructive mt-1">
                      ⚠️ Warning: Bequest exceeds 1/3 of net estate (max: {(netEstate / 3).toFixed(2)})
                    </p>
                  )}
                </div>
              </div>

              {/* Net Estate Display */}
              {netEstate > 0 && (
                <div className="bg-emerald-dark/5 rounded-lg p-4 border border-gold/20">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">Net Estate (صافي التركة):</span>
                    <span className="text-xl font-bold text-gold">{netEstate.toFixed(2)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Total - Debts - Funeral - Bequests
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  onClick={() => setStep(2)}
                  disabled={deceased.totalEstate <= 0}
                  variant="gold"
                  size="lg"
                >
                  Next: Select Heirs
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Select Heirs - EXACTLY like your image */}
        {step === 2 && (
          <Card className="animate-fade-in shadow-lg border-gold/20">
            <CardHeader className="bg-gradient-to-r from-emerald-dark/5 to-transparent">
              <CardTitle className="flex items-center gap-3">
                <span>Select Heirs</span>
                <span className="text-gold font-arabic text-lg">اختيار الورثة</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              {/* Categories exactly as in your design */}
              {categories.map((cat) => {
                const catHeirs = filteredHeirs.filter((h) => h.category === cat);
                if (catHeirs.length === 0) return null;
                return (
                  <div key={cat}>
                    <h3 className="text-sm font-semibold text-gold uppercase tracking-wider mb-3 border-b border-gold/30 pb-2">
                      {cat}
                    </h3>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {catHeirs.map(({ type }) => {
                        const count = getCount(type);
                        return (
                          <div
                            key={type}
                            className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                              count > 0 ? "border-gold bg-gold/5 shadow-sm" : "border-border"
                            }`}
                          >
                            <div>
                              <p className="font-medium text-sm text-foreground">{getHeirLabel(type)}</p>
                              <p className="text-xs text-muted-foreground font-arabic">{getHeirLabelAr(type)}</p>
                            </div>
                            <div className="flex items-center gap-3">
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 rounded-full border-gold/30 hover:bg-gold/10"
                                onClick={() => removeHeir(type)}
                                disabled={count === 0}
                              >
                                <Minus className="w-3 h-3" />
                              </Button>
                              <span className="w-6 text-center font-semibold text-sm">{count}</span>
                              <Button
                                size="icon"
                                variant="outline"
                                className="h-8 w-8 rounded-full border-gold/30 hover:bg-gold/10"
                                onClick={() => addHeir(type)}
                              >
                                <Plus className="w-3 h-3" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep(1)}>
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
                <Button
                  onClick={handleCalculate}
                  disabled={heirs.length === 0}
                  variant="gold"
                  size="lg"
                >
                  <Calculator className="w-4 h-4 mr-2" />
                  Calculate Shares
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Results */}
        {step === 3 && result && (
          <ResultsDisplay
            result={result}
            deceased={deceased}
            madhab={madhab}
            onBack={() => setStep(2)}
            onReset={() => {
              setStep(1);
              setHeirs([]);
              setDeceased({
                name: "",
                gender: "male",
                totalEstate: 0,
                debts: 0,
                funeralExpenses: 0,
                bequests: 0,
              });
              setResult(null);
            }}
          />
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-gold/20 mt-16 py-8 text-center">
        <div className="container mx-auto px-6">
          <div className="flex justify-center gap-6 mb-4">
            <span className="text-xs text-muted-foreground">Based on the Holy Quran (Surah An-Nisa 4:11-12, 4:176)</span>
          </div>
          <p className="text-xs text-muted-foreground">
            © 2026 Mirath. For educational purposes — consult a qualified scholar for binding decisions.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default CalculatorPage;