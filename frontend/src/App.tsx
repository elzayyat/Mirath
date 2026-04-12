import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider } from '@/hooks/useAuth';
import Index from '@/pages/Index';
import AuthPage from '@/pages/AuthPage';
import CalculatorPage from '@/pages/CalculatorPage';
import DashboardPage from '@/pages/DashboardPage';
import CaseDetailPage from '@/pages/CaseDetailPage';
import CaseManagementPage from '@/pages/CaseManagementPage';
import ReportsPage from '@/pages/ReportsPage';
import NotFound from '@/pages/NotFound';
import ProtectedRoute from '@/components/ProtectedRoute';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/calculator" element={<CalculatorPage />} />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            } />
            <Route path="/case/:id" element={
              <ProtectedRoute>
                <CaseDetailPage />
              </ProtectedRoute>
            } />
            <Route path="/case/:id/manage" element={
              <ProtectedRoute>
                <CaseManagementPage />
              </ProtectedRoute>
            } />
            <Route path="/reports" element={
              <ProtectedRoute>
                <ReportsPage />
              </ProtectedRoute>
            } />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <Toaster />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;