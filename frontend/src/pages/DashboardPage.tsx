import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, Briefcase, UserRound, Calculator, FileText, Users, LifeBuoy, ArrowRight } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuth } from '@/hooks/useAuth';

const DashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const modules = useMemo(() => {
    if (!user) return [];

    const common = [
      { title: 'Inheritance Calculator', description: 'Create, validate, and review inheritance cases.', icon: Calculator, action: () => navigate('/calculator') },
      { title: 'Reports', description: 'Access summary reports and future PDF exports.', icon: FileText, action: () => navigate('/reports') },
    ];

    if (user.role === 'Admin') {
      return [
        ...common,
        { title: 'User Administration', description: 'Manage users, lawyers, admins, plans, and locked accounts.', icon: Shield, action: () => navigate('/dashboard') },
        { title: 'System Oversight', description: 'Review audit activity, subscriptions, and security posture.', icon: Users, action: () => navigate('/dashboard') },
      ];
    }

    if (user.role === 'Lawyer') {
      return [
        ...common,
        { title: 'Client Case Management', description: 'Track multiple client inheritances and advanced workflows.', icon: Briefcase, action: () => navigate('/dashboard') },
        { title: 'Priority Support', description: 'Escalate urgent scholarly and technical requests.', icon: LifeBuoy, action: () => navigate('/dashboard') },
      ];
    }

    return [
      ...common,
      { title: 'Upgrade Plan', description: 'Move to the lawyer plan for unlimited cases and advanced tools.', icon: UserRound, action: () => navigate('/auth') },
    ];
  }, [navigate, user]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-24 pb-12 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="font-arabic text-3xl font-bold text-foreground">
                Dashboard <span className="text-accent text-lg font-normal">لوحة التحكم</span>
              </h1>
              <p className="text-muted-foreground text-sm mt-1">
                Welcome, {user.fullName}
              </p>
            </div>
            <Badge variant="outline" className="text-sm px-3 py-1">
              {user.role} · {user.subscription?.planName || 'No plan'}
            </Badge>
          </div>

          <div className="grid md:grid-cols-3 gap-4 mb-8">
            <Card>
              <CardContent className="p-4 space-y-2">
                <p className="text-xs text-muted-foreground">Account Status</p>
                <p className="text-2xl font-bold text-foreground">{user.status}</p>
                <p className="text-sm text-muted-foreground">Email verification: {user.isEmailVerified ? 'Verified' : 'Pending'}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 space-y-2">
                <p className="text-xs text-muted-foreground">Monthly Usage</p>
                <p className="text-2xl font-bold text-foreground">
                  {user.subscription?.casesUsedThisPeriod ?? 0}
                  <span className="text-base text-muted-foreground ml-1">
                    / {user.subscription?.monthlyCaseLimit === 2147483647 ? 'Unlimited' : user.subscription?.monthlyCaseLimit ?? 0}
                  </span>
                </p>
                <p className="text-sm text-muted-foreground">
                  Reset date: {user.subscription?.usagePeriodEnd ? new Date(user.subscription.usagePeriodEnd).toLocaleDateString() : 'N/A'}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 space-y-2">
                <p className="text-xs text-muted-foreground">Enabled Features</p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary">Secure JWT Session</Badge>
                  {user.subscription?.hasAdvancedCalculator && <Badge variant="secondary">Advanced Calculator</Badge>}
                  {user.subscription?.hasPdfExports && <Badge variant="secondary">PDF Export</Badge>}
                  {user.subscription?.hasClientManagement && <Badge variant="secondary">Client Management</Badge>}
                  {user.subscription?.hasPrioritySupport && <Badge variant="secondary">Priority Support</Badge>}
                  {user.subscription?.hasAdminAccess && <Badge variant="secondary">Admin Access</Badge>}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid md:grid-cols-2 gap-4 mb-8">
            <Card className="border-accent/20 bg-accent/5">
              <CardHeader>
                <CardTitle>Plan Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>You are on the <span className="font-semibold text-foreground">{user.subscription?.planName || 'unassigned'}</span> plan.</p>
                <p>Role access: <span className="font-semibold text-foreground">{user.role}</span></p>
                <p>Authentication provider: <span className="font-semibold text-foreground">{user.authProvider}</span></p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Next Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button className="w-full gold-gradient text-emerald-dark font-semibold hover:opacity-90" onClick={() => navigate('/calculator')}>
                  Open Calculator
                </Button>
                <Button className="w-full" variant="outline" onClick={() => navigate('/reports')}>
                  Open Reports
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {modules.map(module => (
              <Card key={module.title} className="hover:border-accent/40 transition-colors">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <module.icon className="w-5 h-5 text-primary" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">{module.title}</h3>
                  <p className="text-sm text-muted-foreground mb-4">{module.description}</p>
                  <Button variant="outline" onClick={module.action}>
                    Open
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default DashboardPage;
