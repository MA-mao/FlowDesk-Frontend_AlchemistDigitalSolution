import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute, PublicOnlyRoute } from '@/components/layout/RouteGuards';
import { Splash, shouldShowSplash } from '@/components/layout/Splash';
import { PageSpinner } from '@/components/ui/Primitives';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

const LoginPage = lazy(() => import('@/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const ProjectsPage = lazy(() => import('@/pages/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('@/pages/ProjectDetailPage'));
const InvoicesPage = lazy(() => import('@/pages/InvoicesPage'));
const InvoiceFormPage = lazy(() => import('@/pages/InvoiceFormPage'));
const InvoicePreviewPage = lazy(() => import('@/pages/InvoicePreviewPage'));
const ClientsPage = lazy(() => import('@/pages/ClientsPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

/** When the API layer reports a 401, tell the user and send them to the login screen. */
function SessionWatcher() {
  const { sessionExpired, clearSessionExpired } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (!sessionExpired) return;
    toast.warning('Session expired', 'Please sign in again to continue.');
    clearSessionExpired();
    navigate('/login', { replace: true });
  }, [sessionExpired, clearSessionExpired, toast, navigate]);

  return null;
}

export default function App() {
  const [splash, setSplash] = useState(shouldShowSplash);
  const hideSplash = useCallback(() => setSplash(false), []);

  return (
    <>
      {splash && <Splash onDone={hideSplash} />}
      <SessionWatcher />
      <Suspense fallback={<PageSpinner />}>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/projects/:id" element={<ProjectDetailPage />} />
              <Route path="/invoices" element={<InvoicesPage />} />
              <Route path="/invoices/:id" element={<InvoicePreviewPage />} />
              <Route element={<ProtectedRoute roles={['admin']} />}>
                <Route path="/invoices/new" element={<InvoiceFormPage />} />
                <Route path="/invoices/:id/edit" element={<InvoiceFormPage />} />
                <Route path="/clients" element={<ClientsPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </>
  );
}
