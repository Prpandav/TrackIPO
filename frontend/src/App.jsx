import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { PageLoader } from './components/ui';
import { useIsStandaloneApp } from './utils/pwa';
import { LandingPage } from './pages/LandingPage';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { ForgotPassword } from './pages/ForgotPassword';
import { ResetPassword } from './pages/ResetPassword';
import { Dashboard } from './pages/Dashboard';
import { Members } from './pages/Members';
import { Ipos } from './pages/Ipos';
import { History } from './pages/History';
import { Settings } from './pages/Settings';
import { Admin } from './pages/Admin';
import { IpoStatus } from './pages/IpoStatus';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppLayout({ children }) {
  const location = useLocation();
  const isDetailRoute = location.pathname.includes('/status');

  return (
    <div className="min-h-[100dvh] bg-canvas-light dark:bg-canvas-dark text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      <div className="hidden md:block">
        <Navbar />
      </div>
      <main className={`flex-1 ${isDetailRoute ? 'pb-32 md:pb-28' : 'pb-28 md:pb-12'}`}>
        {children}
      </main>
      {!isDetailRoute && <BottomNav />}
    </div>
  );
}

function HomeResponsive() {
  const [isMobile, setIsMobile] = React.useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768
  );

  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const handleChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  return isMobile ? <Ipos /> : <Dashboard />;
}

function getPostAuthDestination(location) {
  const from = location.state?.from;
  if (!from?.pathname) return '/';
  if (['/login', '/register', '/landing'].includes(from.pathname)) return '/';
  return `${from.pathname}${from.search || ''}`;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  const isStandalone = useIsStandaloneApp();
  const location = useLocation();

  if (loading) {
    return <PageLoader fullScreen label="Loading TrackIPO..." />;
  }

  const postAuthTarget = getPostAuthDestination(location);

  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Landing page is strictly for unauthenticated regular browser visitors */}
        <Route
          path="/landing"
          element={
            user ? (
              <Navigate to="/" replace />
            ) : isStandalone ? (
              <Navigate to="/login" replace />
            ) : (
              <LandingPage />
            )
          }
        />

        <Route
          path="/login"
          element={user ? <Navigate to={postAuthTarget} replace /> : <Login />}
        />
        <Route
          path="/register"
          element={user ? <Navigate to={postAuthTarget} replace /> : <Register />}
        />
        <Route
          path="/forgot-password"
          element={user ? <Navigate to="/" replace /> : <ForgotPassword />}
        />
        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        {/* Root route: App if logged in, /login in installed PWA, LandingPage in regular browser */}
        <Route
          path="/"
          element={
            user ? (
              <AppLayout>
                <HomeResponsive />
              </AppLayout>
            ) : isStandalone ? (
              <Navigate to="/login" replace />
            ) : (
              <LandingPage />
            )
          }
        />
        <Route
          path="/members"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Members />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/ipos"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Ipos />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/ipos/:id/status"
          element={
            <ProtectedRoute>
              <AppLayout>
                <IpoStatus />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <AppLayout>
                <History />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Settings />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin={true}>
              <AppLayout>
                <Admin />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <AppRoutes />
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
