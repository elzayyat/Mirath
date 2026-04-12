import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Save, Calculator, FileText } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AIAssistant from '@/components/AIAssistant';
import AssetManager from '@/components/AssetManager';
import HeirManager from '@/components/HeirManager';
import DebtWillManager from '@/components/DebtWillManager';
import { useCase } from '@/hooks/useCases';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  in_progress: 'bg-primary/15 text-primary border-primary/20',
  calculated: 'bg-accent/15 text-accent border-accent/20',
  completed: 'bg-primary/15 text-primary border-primary/20',
  archived: 'bg-muted text-muted-foreground border-border',
};

const CaseManagementPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data, isLoading } = useCase(id);

  const [editMode, setEditMode] = useState(false);
  const [title, setTitle] = useState('');
  const [deceasedName, setDeceasedName] = useState('');
  const [deceasedGender, setDeceasedGender] = useState('male');
  const [madhab, setMadhab] = useState('general');
  const [totalEstate, setTotalEstate] = useState(0);
  const [notes, setNotes] = useState('');

  // Populate from loaded data
  const caseData = data?.case;
  if (caseData && !editMode && title === '') {
    setTimeout(() => {
      setTitle(caseData.title);
      setDeceasedName(caseData.deceased_name);
      setDeceasedGender(caseData.deceased_gender);
      setMadhab(caseData.madhab);
      setTotalEstate(caseData.total_estate);
      setNotes(caseData.notes || '');
    }, 0);
  }

  const handleSave = async () => {
    if (!id) return;
    try {
      const { error } = await supabase.from('cases').update({
        title,
        deceased_name: deceasedName,
        deceased_gender: deceasedGender,
        madhab,
        total_estate: totalEstate,
        notes: notes || null,
      }).eq('id', id);
      if (error) throw error;
      toast({ title: 'Case saved' });
      qc.invalidateQueries({ queryKey: ['case', id] });
      qc.invalidateQueries({ queryKey: ['cases'] });
      setEditMode(false);
    } catch {
      toast({ title: 'Save failed', variant: 'destructive' });
    }
  };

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

  if (!caseData) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="pt-24 text-center">
          <p className="text-muted-foreground">Case not found</p>
          <Button variant="link" onClick={() => navigate('/dashboard')}>Back to Dashboard</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-24 pb-12 px-6">
        <div className="container mx-auto max-w-5xl space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="font-arabic text-2xl font-bold text-foreground flex items-center gap-3">
                  {caseData.title}
                  <Badge variant="outline" className={statusColors[caseData.status] || ''}>
                    {caseData.status}
                  </Badge>
                </h1>
                <p className="text-sm text-muted-foreground">
                  {caseData.deceased_name} • {caseData.madhab} • Created {new Date(caseData.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate(`/calculator`)}>
                <Calculator className="w-4 h-4 mr-1" />
                Calculate
              </Button>
              <Button size="sm" onClick={() => editMode ? handleSave() : setEditMode(true)}>
                {editMode ? <><Save className="w-4 h-4 mr-1" /> Save</> : <><FileText className="w-4 h-4 mr-1" /> Edit</>}
              </Button>
            </div>
          </div>

          {/* Case Info (edit mode) */}
          {editMode && (
            <Card>
              <CardHeader>
                <CardTitle className="font-arabic text-lg">Case Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Title</Label>
                    <Input value={title} onChange={e => setTitle(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Deceased Name</Label>
                    <Input value={deceasedName} onChange={e => setDeceasedName(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Gender</Label>
                    <Select value={deceasedGender} onValueChange={setDeceasedGender}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male (ذكر)</SelectItem>
                        <SelectItem value="female">Female (أنثى)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Madhab</Label>
                    <Select value={madhab} onValueChange={setMadhab}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="general">General</SelectItem>
                        <SelectItem value="hanafi">Hanafi</SelectItem>
                        <SelectItem value="shafii">Shafi'i</SelectItem>
                        <SelectItem value="maliki">Maliki</SelectItem>
                        <SelectItem value="hanbali">Hanbali</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Case notes..." />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tabs: Assets, Heirs, Deductions */}
          <Tabs defaultValue="assets">
            <TabsList>
              <TabsTrigger value="assets">Assets</TabsTrigger>
              <TabsTrigger value="heirs">Heirs</TabsTrigger>
              <TabsTrigger value="deductions">Debts & Will</TabsTrigger>
            </TabsList>
            <TabsContent value="assets" className="mt-4">
              <AssetManager caseId={id!} />
            </TabsContent>
            <TabsContent value="heirs" className="mt-4">
              <HeirManager caseId={id!} deceasedGender={caseData.deceased_gender} />
            </TabsContent>
            <TabsContent value="deductions" className="mt-4">
              <DebtWillManager caseId={id!} totalEstate={caseData.total_estate} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
      <Footer />
      <AIAssistant />
    </div>
  );
};

export default CaseManagementPage;
