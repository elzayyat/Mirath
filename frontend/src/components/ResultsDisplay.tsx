import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Download, FileText, RefreshCw, ArrowLeft, CheckCircle, AlertCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface ResultsDisplayProps {
  result: any;
  deceased: any;
  madhab: string;
  onBack: () => void;
  onReset: () => void;
}

const COLORS = ["#d4af37", "#0a2e36", "#1a5a5a", "#2a7a7a", "#3a9a9a", "#c5a028", "#b89020"];

const ResultsDisplay = ({ result, deceased, madhab, onBack, onReset }: ResultsDisplayProps) => {
  const { shares, steps, netEstate, isAwlApplied, isRaddApplied } = result;

  // Prepare chart data
  const chartData = shares.map((share: any) => ({
    name: share.heirName,
    value: share.amount,
    percentage: share.percentage,
  }));

  const madhabNames: Record<string, string> = {
    general: "General / Majority View (الرأي العام)",
    hanafi: "Hanafi (حنفي)",
    shafii: "Shafi'i (شافعي)",
    maliki: "Maliki (مالكي)",
    hanbali: "Hanbali (حنبلية)",
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <Card className="border-gold/20 shadow-lg">
        <CardContent className="pt-6">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div>
              <h2 className="text-2xl font-bold">Inheritance Distribution</h2>
              <p className="text-muted-foreground">
                Deceased: {deceased.name || "Unknown"} | Madhab: {madhabNames[madhab]}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onBack}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Edit
              </Button>
              <Button variant="outline" onClick={onReset}>
                <RefreshCw className="w-4 h-4 mr-2" />
                New Case
              </Button>
              <Button variant="gold">
                <Download className="w-4 h-4 mr-2" />
                PDF Report
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card className="border-gold/20">
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Net Estate</p>
            <p className="text-2xl font-bold text-gold">{formatCurrency(netEstate)}</p>
          </CardContent>
        </Card>
        <Card className="border-gold/20">
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Total Heirs</p>
            <p className="text-2xl font-bold text-emerald-dark">{shares.length}</p>
          </CardContent>
        </Card>
        <Card className="border-gold/20">
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Status</p>
            <div className="flex items-center gap-2">
              {isAwlApplied && (
                <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded">Awl Applied</span>
              )}
              {isRaddApplied && (
                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">Radd Applied</span>
              )}
              {!isAwlApplied && !isRaddApplied && (
                <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">Standard Distribution</span>
              )}
            </div>
          </CardContent>
        </Card>
        <Card className="border-gold/20">
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Madhab</p>
            <p className="text-lg font-semibold">{madhabNames[madhab]}</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Table */}
      <Tabs defaultValue="table" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="table">Table</TabsTrigger>
          <TabsTrigger value="pie">Pie Chart</TabsTrigger>
          <TabsTrigger value="bar">Bar Chart</TabsTrigger>
        </TabsList>

        <TabsContent value="table" className="mt-4">
          <Card className="border-gold/20">
            <CardHeader>
              <CardTitle>Distribution Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gold/20">
                      <th className="text-left py-3 px-2">Heir</th>
                      <th className="text-left py-3 px-2">Type</th>
                      <th className="text-right py-3 px-2">Fraction</th>
                      <th className="text-right py-3 px-2">Percentage</th>
                      <th className="text-right py-3 px-2">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shares.map((share: any, index: number) => (
                      <tr key={index} className="border-b border-border">
                        <td className="py-3 px-2 font-medium">{share.heirName}</td>
                        <td className="py-3 px-2 text-muted-foreground">{share.shareType}</td>
                        <td className="py-3 px-2 text-right font-arabic">{share.fraction}</td>
                        <td className="py-3 px-2 text-right">{(share.percentage * 100).toFixed(2)}%</td>
                        <td className="py-3 px-2 text-right font-semibold text-gold">
                          {formatCurrency(share.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-gold/20">
                      <td colSpan={4} className="py-3 px-2 text-right font-bold">Total</td>
                      <td className="py-3 px-2 text-right font-bold text-gold">
                        {formatCurrency(shares.reduce((sum: number, s: any) => sum + s.amount, 0))}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pie" className="mt-4">
          <Card className="border-gold/20">
            <CardHeader>
              <CardTitle>Distribution Chart</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                    outerRadius={150}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {chartData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bar" className="mt-4">
          <Card className="border-gold/20">
            <CardHeader>
              <CardTitle>Distribution Bar Chart</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={chartData}>
                  <XAxis dataKey="name" />
                  <YAxis tickFormatter={(value) => formatCurrency(value)} />
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend />
                  <Bar dataKey="value" fill="#d4af37" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Step by Step Explanation */}
      <Card className="border-gold/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-gold" />
            Step-by-Step Explanation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {steps.map((step: any, index: number) => (
              <div key={index} className="flex gap-3 p-3 bg-muted/30 rounded-lg">
                <div className="w-8 h-8 gold-gradient rounded-full flex items-center justify-center text-emerald-dark font-bold text-sm shrink-0">
                  {step.stepOrder}
                </div>
                <div>
                  <h4 className="font-semibold">{step.title}</h4>
                  <p className="text-sm text-muted-foreground mt-1">{step.description}</p>
                  {step.beforeValue !== undefined && step.afterValue !== undefined && (
                    <div className="flex gap-4 mt-2 text-xs">
                      <span className="text-muted-foreground">Before: {step.beforeValue}</span>
                      <span className="text-gold">→</span>
                      <span className="text-emerald-dark">After: {step.afterValue}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quranic References */}
      <Card className="border-gold/20 bg-emerald-dark/5">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-gold shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-arabic text-right mb-2">
                {`{يُوصِيكُمُ ٱللَّهُ فِىٓ أَوْلَـٰدِكُمْ ۖ لِلذَّكَرِ مِثْلُ حَظِّ ٱلْأُنثَيَيْنِ ۚ}`}
              </p>
              <p className="text-xs text-muted-foreground">
                Quran 4:11 - Allah instructs you concerning your children: for the male, what is equal to the share of two females.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-4 justify-center">
        <Button variant="gold" size="lg">
          <Download className="w-4 h-4 mr-2" />
          Download PDF Certificate
        </Button>
        <Button variant="outline" size="lg">
          <Share2 className="w-4 h-4 mr-2" />
          Share Results
        </Button>
      </div>
    </div>
  );
};

export default ResultsDisplay;