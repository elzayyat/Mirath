import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Minus, ArrowRight, ArrowLeft, Calculator, AlertCircle } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AIAssistant from '@/components/AIAssistant';
import {
  type DeceasedInfo,
  type Heir,
  type HeirType,
  type Madhab,
  AVAILABLE_HEIRS,
  getHeirLabel,
  getHeirLabelAr,
  calculateInheritance,
  validateHeirs,
} from '@/lib/inheritance';
import ResultsDisplay from '@/components/ResultsDisplay';

const MADHAB_OPTIONS: { value: Madhab; label: string; labelAr: string }[] = [
  { value: 'general', label: 'General / Majority View', labelAr: 'الرأي العام' },
  { value: 'hanafi', label: 'Hanafi', labelAr: 'حنفي' },
  { value: 'shafii', label: "Shafi'i", labelAr: 'شافعي' },
  { value: 'maliki', label: 'Maliki', labelAr: 'مالكي' },
  { value: 'hanbali', label: 'Hanbali', labelAr: 'حنبلي' },
];

const CalculatorPage = () => {
  const [step, setStep] = useState(1);
  const [madhab, setMadhab] = useState<Madhab>('general');
  const [deceased, setDeceased] = useState<DeceasedInfo>({
    name: '',
    gender: 'male',
    totalEstate: 0,
    debts: 0,
    funeralExpenses: 0,
    bequests: 0,
  });
  const [heirs, setHeirs] = useState<Heir[]>([]);
  const [result, setResult] = useState<ReturnType<typeof calculateInheritance> | null>(null);

  const addHeir = (type: HeirType) => {
    const heirDef = AVAILABLE_HEIRS.find(h => h.type === type);
    const existing = heirs.find(h => h.type === type);
    const currentCount = existing?.count || 0;
    if (heirDef?.maxCount && currentCount >= heirDef.maxCount) return;

    if (existing) {
      setHeirs(heirs.map(h => h.type === type ? { ...h, count: h.count + 1 } : h));
    } else {
      setHeirs([...heirs, { id: crypto.randomUUID(), type, name: getHeirLabel(type), count: 1 }]);
    }
  };

  const removeHeir = (type: HeirType) => {
    const existing = heirs.find(h => h.type === type);
    if (existing && existing.count > 1) {
      setHeirs(heirs.map(h => h.type === type ? { ...h, count: h.count - 1 } : h));
    } else {
      setHeirs(heirs.filter(h => h.type !== type));
    }
  };

  const getCount = (type: HeirType) => heirs.find(h => h.type === type)?.count || 0;

  const validationErrors = validateHeirs(heirs, deceased.gender);
  const hasErrors = validationErrors.some(e => e.severity === 'error');

  const handleCalculate = () => {
    if (hasErrors) return;
    const res = calculateInheritance(deceased, heirs, madhab);
    setResult(res);
    setStep(3);
  };

  const categories = [...new Set(AVAILABLE_HEIRS.map(h => h.category))];

  const filteredHeirs = AVAILABLE_HEIRS.filter(h => {
    if (deceased.gender === 'male' && h.type === 'husband') return false;
    if (deceased.gender === 'female' && h.type === 'wife') return false;
    return true;
  });

  // Compute net estate preview
  const netEstate = deceased.totalEstate - deceased.debts - deceased.funeralExpenses;
  const maxBequest = netEstate > 0 ? netEstate / 3 : 0;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-24 pb-12 px-6">
        <div className="container mx-auto max-w-4xl">
          {/* Progress */}
          <div className="flex items-center justify-center gap-2 mb-10">
            {[
              { n: 1, label: 'Estate', labelAr: 'التركة' },
              { n: 2, label: 'Heirs', labelAr: 'الورثة' },
              { n: 3, label: 'Results', labelAr: 'النتائج' },
            ].map(s => (
              <div key={s.n} className="flex items-center gap-2">
                <div className="flex flex-col items-center">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                    step >= s.n ? 'gold-gradient text-emerald-dark' : 'bg-muted text-muted-foreground'
                  }`}>
                    {s.n}
                  </div>
                  <span className="text-[10px] text-muted-foreground mt-1">{s.label}</span>
                </div>
                {s.n < 3 && <div className={`w-12 h-0.5 mb-4 ${step > s.n ? 'bg-accent' : 'bg-border'}`} />}
              </div>
            ))}
          </div>

          {/* Step 1: Estate Info */}
          {step === 1 && (
            <Card className="animate-fade-in">
              <CardHeader>
                <CardTitle className="font-arabic text-2xl flex items-center gap-3">
                  Estate Information
                  <span className="text-accent text-base font-normal">معلومات التركة</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Deceased Name (اسم المتوفى)</Label>
                    <Input
                      placeholder="Enter name"
                      value={deceased.name}
                      onChange={e => setDeceased({ ...deceased, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Gender of Deceased (الجنس)</Label>
                    <Select value={deceased.gender} onValueChange={(v: 'male' | 'female') => {
                      setDeceased({ ...deceased, gender: v });
                      // Remove conflicting spouse heirs
                      if (v === 'male') setHeirs(prev => prev.filter(h => h.type !== 'husband'));
                      if (v === 'female') setHeirs(prev => prev.filter(h => h.type !== 'wife'));
                    }}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male (ذكر)</SelectItem>
                        <SelectItem value="female">Female (أنثى)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Madhab — School of Jurisprudence (المذهب)</Label>
                  <Select value={madhab} onValueChange={(v: Madhab) => setMadhab(v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {MADHAB_OPTIONS.map(m => (
                        <SelectItem key={m.value} value={m.value}>
                          {m.label} ({m.labelAr})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Total Estate Value (إجمالي التركة)</Label>
                    <Input
                      type="number"
                      min={0}
                      placeholder="0.00"
                      value={deceased.totalEstate || ''}
                      onChange={e => setDeceased({ ...deceased, totalEstate: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Debts (الديون)</Label>
                    <Input
                      type="number"
                      min={0}
                      placeholder="0.00"
                      value={deceased.debts || ''}
                      onChange={e => setDeceased({ ...deceased, debts: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Funeral Expenses (مصاريف الجنازة)</Label>
                    <Input
                      type="number"
                      min={0}
                      placeholder="0.00"
                      value={deceased.funeralExpenses || ''}
                      onChange={e => setDeceased({ ...deceased, funeralExpenses: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Bequests / Will (الوصية) — max 1/3</Label>
                    <Input
                      type="number"
                      min={0}
                      placeholder="0.00"
                      value={deceased.bequests || ''}
                      onChange={e => setDeceased({ ...deceased, bequests: parseFloat(e.target.value) || 0 })}
                    />
                    {deceased.bequests > maxBequest && maxBequest > 0 && (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Exceeds 1/3 limit ({maxBequest.toFixed(2)}). Will be auto-reduced.
                      </p>
                    )}
                  </div>
                </div>

                {/* Net estate preview */}
                {deceased.totalEstate > 0 && (
                  <div className="p-4 rounded-lg bg-muted border border-border">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Net Estate Preview (صافي التركة)</span>
                      <span className="font-semibold text-foreground">
                        {Math.max(0, netEstate - Math.min(deceased.bequests, maxBequest)).toFixed(2)}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <Button
                    onClick={() => setStep(2)}
                    disabled={deceased.totalEstate <= 0}
                    className="gold-gradient text-emerald-dark font-semibold hover:opacity-90"
                  >
                    Next: Select Heirs
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Step 2: Heirs */}
          {step === 2 && (
            <Card className="animate-fade-in">
              <CardHeader>
                <CardTitle className="font-arabic text-2xl flex items-center gap-3">
                  Select Heirs
                  <span className="text-accent text-base font-normal">اختيار الورثة</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Validation Errors */}
                {validationErrors.length > 0 && (
                  <div className="space-y-2">
                    {validationErrors.map((err, i) => (
                      <div key={i} className={`flex items-start gap-2 p-3 rounded-lg border ${
                        err.severity === 'error' ? 'bg-destructive/10 border-destructive/20' : 'bg-accent/10 border-accent/20'
                      }`}>
                        <AlertCircle className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                          err.severity === 'error' ? 'text-destructive' : 'text-accent'
                        }`} />
                        <div>
                          <p className="text-sm text-foreground">{err.message}</p>
                          <p className="text-xs text-muted-foreground font-arabic" dir="rtl">{err.messageAr}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {categories.map(cat => {
                  const catHeirs = filteredHeirs.filter(h => h.category === cat);
                  if (catHeirs.length === 0) return null;
                  const catAr = catHeirs[0]?.categoryAr || '';
                  return (
                    <div key={cat}>
                      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
                        {cat}
                        <span className="text-xs font-normal font-arabic">{catAr}</span>
                      </h3>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {catHeirs.map(({ type, maxCount }) => {
                          const count = getCount(type);
                          const atMax = maxCount !== undefined && count >= maxCount;
                          return (
                            <div
                              key={type}
                              className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                                count > 0 ? 'border-accent bg-accent/5' : 'border-border'
                              }`}
                            >
                              <div>
                                <p className="font-medium text-sm text-foreground">{getHeirLabel(type)}</p>
                                <p className="text-xs text-muted-foreground font-arabic">{getHeirLabelAr(type)}</p>
                                {maxCount && (
                                  <p className="text-[10px] text-muted-foreground">max: {maxCount}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  size="icon"
                                  variant="outline"
                                  className="h-8 w-8"
                                  onClick={() => removeHeir(type)}
                                  disabled={count === 0}
                                >
                                  <Minus className="w-3 h-3" />
                                </Button>
                                <span className="w-6 text-center font-semibold text-sm">{count}</span>
                                <Button
                                  size="icon"
                                  variant="outline"
                                  className="h-8 w-8"
                                  onClick={() => addHeir(type)}
                                  disabled={atMax}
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

                <div className="flex justify-between">
                  <Button variant="outline" onClick={() => setStep(1)}>
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <Button
                    onClick={handleCalculate}
                    disabled={heirs.length === 0 || hasErrors}
                    className="gold-gradient text-emerald-dark font-semibold hover:opacity-90"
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
            <div className="animate-fade-in">
              <ResultsDisplay
                result={result}
                deceased={deceased}
                heirs={heirs}
                madhab={madhab}
                onBack={() => setStep(2)}
                onReset={() => {
                  setStep(1);
                  setHeirs([]);
                  setDeceased({ name: '', gender: 'male', totalEstate: 0, debts: 0, funeralExpenses: 0, bequests: 0 });
                  setResult(null);
                }}
              />
            </div>
          )}
        </div>
      </div>
      <Footer />
      <AIAssistant />
    </div>
  );
};

export default CalculatorPage;
