import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Eye, Calculator, FolderOpen, Search, BarChart3, FileText, Bot, TrendingUp } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AIAssistant from '@/components/AIAssistant';
import { useCases, useDeleteCase } from '@/hooks/useCases';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { useState, useMemo } from 'react';

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  in_progress: 'bg-primary/15 text-primary border-primary/20',
  calculated: 'bg-accent/15 text-accent border-accent/20',
  completed: 'bg-primary/15 text-primary border-primary/20',
  archived: 'bg-muted text-muted-foreground border-border',
  finalized: 'bg-primary/15 text-primary border-primary/20',
};

const DashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: cases, isLoading } = useCases();
  const deleteCase = useDeleteCase();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredCases = useMemo(() => {
    if (!cases) return [];
    return cases.filter(c => {
      const matchesSearch = !search ||
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.deceased_name.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [cases, search, statusFilter]);

  const stats = useMemo(() => {
    if (!cases) return { total: 0, calculated: 0, draft: 0, totalEstate: 0 };
    return {
      total: cases.length,
      calculated: cases.filter(c => c.status === 'calculated' || c.status === 'finalized').length,
      draft: cases.filter(c => c.status === 'draft').length,
      totalEstate: cases.reduce((sum, c) => sum + c.total_estate, 0),
    };
  }, [cases]);

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      await deleteCase.mutateAsync(id);
      toast({ title: 'Case deleted' });
    } catch {
      toast({ title: 'Failed to delete', variant: 'destructive' });
    }
  };

  const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-24 pb-12 px-6">
        <div className="container mx-auto max-w-6xl">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="font-arabic text-3xl font-bold text-foreground">
                Dashboard <span className="text-accent text-lg font-normal">لوحة التحكم</span>
              </h1>
              <p className="text-muted-foreground text-sm mt-1">
                Welcome, {user?.user_metadata?.full_name || user?.email}
              </p>
            </div>
            <Button
              onClick={() => navigate('/calculator')}
              className="gold-gradient text-emerald-dark font-semibold hover:opacity-90"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Case
            </Button>
          </div>

          {/* Statistics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Total Cases</p>
                    <p className="text-2xl font-bold text-foreground">{stats.total}</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <FolderOpen className="w-5 h-5 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Completed</p>
                    <p className="text-2xl font-bold text-foreground">{stats.calculated}</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                    <Calculator className="w-5 h-5 text-accent" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Drafts</p>
                    <p className="text-2xl font-bold text-foreground">{stats.draft}</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                    <FileText className="w-5 h-5 text-muted-foreground" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Total Estate</p>
                    <p className="text-2xl font-bold text-foreground">${fmt(stats.totalEstate)}</p>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-accent" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
            <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => navigate('/calculator')}>
              <Calculator className="w-5 h-5 text-accent" />
              <span className="text-xs">Calculator</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => navigate('/reports')}>
              <BarChart3 className="w-5 h-5 text-accent" />
              <span className="text-xs">Reports</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => {}}>
              <FileText className="w-5 h-5 text-accent" />
              <span className="text-xs">Documents</span>
            </Button>
            <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => {}}>
              <Bot className="w-5 h-5 text-accent" />
              <span className="text-xs">AI Assistant</span>
            </Button>
          </div>

          {/* Search & Filter */}
          <div className="flex gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search cases by name or title..."
                className="pl-10"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="calculated">Calculated</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Cases List */}
          {isLoading ? (
            <div className="flex justify-center py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent" />
            </div>
          ) : filteredCases.length === 0 ? (
            <Card className="text-center py-16">
              <CardContent>
                <FolderOpen className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-foreground mb-2">
                  {cases && cases.length > 0 ? 'No matching cases' : 'No cases yet'}
                </h2>
                <p className="text-muted-foreground mb-6">
                  {cases && cases.length > 0
                    ? 'Try adjusting your search or filters.'
                    : 'Start by creating your first inheritance calculation.'}
                </p>
                {(!cases || cases.length === 0) && (
                  <Button
                    onClick={() => navigate('/calculator')}
                    className="gold-gradient text-emerald-dark font-semibold hover:opacity-90"
                  >
                    <Calculator className="w-4 h-4 mr-2" />
                    Create First Case
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              <div className="text-sm text-muted-foreground mb-2">
                {filteredCases.length} case{filteredCases.length !== 1 ? 's' : ''}
              </div>
              {filteredCases.map(c => (
                <Card key={c.id} className="hover:border-accent/30 transition-colors cursor-pointer" onClick={() => navigate(`/case/${c.id}`)}>
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-semibold text-foreground truncate">{c.title}</h3>
                          <Badge variant="outline" className={statusColors[c.status] || ''}>
                            {c.status}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          {c.deceased_name && <span>{c.deceased_name}</span>}
                          <span>Estate: ${fmt(c.total_estate)}</span>
                          <span className="capitalize">{c.madhab}</span>
                          <span>{new Date(c.updated_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-4" onClick={e => e.stopPropagation()}>
                        <Button size="sm" variant="outline" onClick={() => navigate(`/case/${c.id}`)}>
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(c.id, c.title)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer />
      <AIAssistant />
    </div>
  );
};

export default DashboardPage;
