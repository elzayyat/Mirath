import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import LayoutDashboard from '@/assets/icons/layout-dashboard.svg?react';
import BarChart3 from '@/assets/icons/bar-chart-3.svg?react';
import Calculator from '@/assets/icons/calculator.svg?react';
import LogOut from '@/assets/icons/log-out.svg?react';
import LogIn from '@/assets/icons/log-in.svg?react';
import { useAuth } from '@/hooks/useAuth';
import NotificationBell from '@/components/NotificationBell';

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-colors ${isHome ? 'bg-emerald-dark/60 backdrop-blur-md' : 'bg-card/90 backdrop-blur-md border-b border-border'}`}>
      <div className="container mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <span className={`font-arabic text-xl font-bold ${isHome ? 'text-primary-foreground' : 'text-foreground'}`}>
            Mirath
          </span>
          <span className={`font-arabic text-sm ${isHome ? 'text-gold' : 'text-accent'}`}>ميراث</span>
        </Link>
        <div className="flex items-center gap-2">
          {user && (
            <>
              <Link to="/dashboard">
                <Button size="sm" variant="ghost" className={isHome ? 'text-primary-foreground hover:bg-white/10' : ''}>
                  <LayoutDashboard className="w-4 h-4 mr-1" />
                  Dashboard
                </Button>
              </Link>
              <Link to="/reports">
                <Button size="sm" variant="ghost" className={isHome ? 'text-primary-foreground hover:bg-white/10' : ''}>
                  <BarChart3 className="w-4 h-4 mr-1" />
                  Reports
                </Button>
              </Link>
              <NotificationBell />
            </>
          )}
          <Link to="/calculator">
            <Button size="sm" className="gold-gradient text-emerald-dark font-semibold hover:opacity-90">
              <Calculator className="w-4 h-4 mr-1" />
              Calculator
            </Button>
          </Link>
          {user ? (
            <Button size="sm" variant="ghost" onClick={handleSignOut} className={isHome ? 'text-primary-foreground hover:bg-white/10' : ''}>
              <LogOut className="w-4 h-4 mr-1" />
              Sign Out
            </Button>
          ) : (
            <Link to="/auth">
              <Button size="sm" variant="ghost" className={isHome ? 'text-primary-foreground hover:bg-white/10' : ''}>
                <LogIn className="w-4 h-4 mr-1" />
                Sign In
              </Button>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
