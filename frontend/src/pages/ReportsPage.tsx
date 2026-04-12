import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart3, FolderOpen, Calculator, TrendingUp, Calendar } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from 'recharts';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AIAssistant from '@/components/AIAssistant';
import { useCases } from '@/hooks/useCases';

const COLORS = ['hsl(160, 85%, 25%)', 'hsl(42, 65%, 52%)', 'hsl(200, 70%, 45%)', 'hsl(340, 60%, 50%)', 'hsl(280, 50%, 55%)'];

const ReportsPage = () => {
  const { data: cases, isLoading } = useCases();

  const stats = useMemo(() => {
    if (!cases) return null;

    const total = cases.length;
    const calculated = cases.filter(c => c.status === 'calculated' || c.status === 'finalized').length;
    const totalEstate = cases.reduce((sum, c) => sum + c.total_estate, 0);
    const completionRate = total > 0 ? Math.round((calculated / total) * 100) : 0;

    // By madhab
    const byMadhab = cases.reduce((acc, c) => {
      acc[c.madhab] = (acc[c.madhab] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const madhabData = Object.entries(byMadhab).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
    }));

    // By status
    const byStatus = cases.reduce((acc, c) => {
      acc[c.status] = (acc[c.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const statusData = Object.entries(byStatus).map(([name, count]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      count,
    }));

    // Recent activity (last 10)
    const recentActivity = cases
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      .slice(0, 10);

    return { total, calculated, totalEstate, completionRate, madhabData, statusData, recentActivity };
  }, [cases]);

  const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });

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

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-24 pb-12 px-6">
        <div className="container mx-auto max-w-6xl">
          <h1 className="font-arabic text-3xl font-bold text-foreground mb-8">
            Reports & Analytics <span className="text-accent text-lg font-normal">التقارير والتحليلات</span>
          </h1>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Total Cases</p>
                <p className="text-2xl font-bold text-foreground">{stats?.total || 0}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Total Estate Value</p>
                <p className="text-2xl font-bold text-foreground">${fmt(stats?.totalEstate || 0)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold text-foreground">{stats?.calculated || 0}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Completion Rate</p>
                <p className="text-2xl font-bold text-foreground">{stats?.completionRate || 0}%</p>
                <div className="w-full bg-muted rounded-full h-1.5 mt-2">
                  <div className="h-1.5 rounded-full emerald-gradient" style={{ width: `${stats?.completionRate || 0}%` }} />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            {/* Cases by Status */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-accent" />
                  Cases by Status
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats?.statusData && stats.statusData.length > 0 ? (
                  <div className="h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.statusData}>
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'hsl(var(--card))',
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '0.5rem',
                            color: 'hsl(var(--foreground))',
                          }}
                        />
                        <Bar dataKey="count" fill="hsl(160, 85%, 25%)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">No data yet</p>
                )}
              </CardContent>
            </Card>

            {/* Cases by Madhab */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-accent" />
                  Distribution by Madhab
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats?.madhabData && stats.madhabData.length > 0 ? (
                  <div className="h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.madhabData}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={90}
                          paddingAngle={3}
                          dataKey="value"
                          label={({ name, value }: any) => `${name}: ${value}`}
                        >
                          {stats.madhabData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: 'hsl(var(--card))',
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '0.5rem',
                            color: 'hsl(var(--foreground))',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">No data yet</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="w-5 h-5 text-accent" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              {stats?.recentActivity && stats.recentActivity.length > 0 ? (
                <div className="space-y-3">
                  {stats.recentActivity.map(c => (
                    <div key={c.id} className="flex items-center justify-between p-3 rounded-lg border border-border">
                      <div>
                        <p className="font-medium text-sm text-foreground">{c.title}</p>
                        <p className="text-xs text-muted-foreground">{c.deceased_name} • {c.madhab}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-foreground">${fmt(c.total_estate)}</p>
                        <p className="text-xs text-muted-foreground">{new Date(c.updated_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">No activity yet</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      <Footer />
      <AIAssistant />
    </div>
  );
};

export default ReportsPage;
