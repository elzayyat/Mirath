import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarChart3, Shield, Briefcase, Calculator, FileText } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/hooks/useAuth';

const ReportsPage = () => {
  const { user } = useAuth();

  if (!user) return null;

  const capabilityRows = [
    { label: 'Advanced Calculator', value: user.subscription?.hasAdvancedCalculator ? 'Enabled' : 'Standard only', icon: Calculator },
    { label: 'PDF Exports', value: user.subscription?.hasPdfExports ? 'Enabled' : 'Upgrade required', icon: FileText },
    { label: 'Client Management', value: user.subscription?.hasClientManagement ? 'Enabled' : 'Upgrade required', icon: Briefcase },
    { label: 'Admin Analytics', value: user.subscription?.hasAdminAccess ? 'Enabled' : 'Restricted', icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-24 pb-12 px-6">
        <div className="container mx-auto max-w-5xl space-y-6">
          <div>
            <h1 className="font-arabic text-3xl font-bold text-foreground">
              Reports & Analytics <span className="text-accent text-lg font-normal">التقارير والتحليلات</span>
            </h1>
            <p className="text-muted-foreground mt-2">
              This reporting surface is now driven by your authenticated platform role and subscription plan.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Current Plan</p>
                <p className="text-2xl font-bold text-foreground">{user.subscription?.planName || 'Unassigned'}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Role</p>
                <p className="text-2xl font-bold text-foreground">{user.role}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Usage Window</p>
                <p className="text-2xl font-bold text-foreground">
                  {user.subscription?.usagePeriodEnd ? new Date(user.subscription.usagePeriodEnd).toLocaleDateString() : 'N/A'}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-accent" />
                Access Matrix
              </CardTitle>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-4">
              {capabilityRows.map(row => (
                <div key={row.label} className="rounded-lg border border-border p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <row.icon className="w-4 h-4 text-accent" />
                      <span className="font-medium text-foreground">{row.label}</span>
                    </div>
                    <Badge variant="outline">{row.value}</Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ReportsPage;
