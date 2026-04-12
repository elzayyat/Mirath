import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Calculator, Download } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useCase } from '@/hooks/useCases';
import { getHeirLabel, calculateInheritance, type DeceasedInfo, type Heir, type Madhab } from '@/lib/inheritance';
import ResultsDisplay from '@/components/ResultsDisplay';
import SharesPieChart from '@/components/SharesPieChart';
import { useState } from 'react';

const CaseDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading } = useCase(id);
  const [showResults, setShowResults] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-24 flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-24 text-center">
          <p className="text-muted-foreground">Case not found.</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/dashboard')}>
            Back to Dashboard
          </Button>
        </div>
        <Footer />
      </div>
    );
  }

  const { case: caseData, heirs: caseHeirs } = data;
  const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });

  const deceased: DeceasedInfo = {
    name: caseData.deceased_name,
    gender: caseData.deceased_gender as 'male' | 'female',
    totalEstate: caseData.total_estate,
    debts: caseData.debts,
    funeralExpenses: caseData.funeral_expenses,
    bequests: caseData.bequests,
  };

  const heirs: Heir[] = caseHeirs.map(h => ({
    id: h.id,
    type: h.heir_type as any,
    name: getHeirLabel(h.heir_type as any),
    count: h.heir_count,
  }));

  const result = calculateInheritance(deceased, heirs, caseData.madhab as Madhab);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-24 pb-12 px-6">
        <div className="container mx-auto max-w-4xl">
          <Button variant="outline" className="mb-6" onClick={() => navigate('/dashboard')}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
          </Button>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="font-arabic text-2xl">{caseData.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3 rounded-lg bg-muted">
                  <p className="text-xs text-muted-foreground">Deceased</p>
                  <p className="font-semibold text-foreground">{caseData.deceased_name || 'N/A'}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted">
                  <p className="text-xs text-muted-foreground">Total Estate</p>
                  <p className="font-semibold text-foreground">{fmt(caseData.total_estate)}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted">
                  <p className="text-xs text-muted-foreground">Madhab</p>
                  <p className="font-semibold text-foreground capitalize">{caseData.madhab}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted">
                  <p className="text-xs text-muted-foreground">Heirs</p>
                  <p className="font-semibold text-foreground">{caseHeirs.length} types</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pie chart */}
          <SharesPieChart shares={result.shares} distributableEstate={result.distributableEstate} />

          {/* Full results */}
          <div className="mt-6">
            <ResultsDisplay
              result={result}
              deceased={deceased}
              heirs={heirs}
              madhab={caseData.madhab as Madhab}
              onBack={() => navigate('/dashboard')}
              onReset={() => navigate('/calculator')}
            />
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default CaseDetailPage;
