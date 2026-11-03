import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { Loader2 } from 'lucide-react';
import { LandingPage } from './pages/LandingPage';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Members } from './pages/Members';
import { Ipos } from './pages/Ipos';
import { History } from './pages/History';
import { Settings } from './pages/Settings';
import { Admin } from './pages/Admin';
import { IpoStatus } from './pages/IpoStatus';

function AppLayout({ children }) {
  const location = useLocation();
  const isDetailRoute = location.pathname.includes('/status');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#080B11] text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* Hide global navbar on mobile detail screen for native back-bar view */}
      <div className={isDetailRoute ? 'hidden md:block' : ''}>
        <Navbar />
      </div>
      <main className={`flex-1 ${isDetailRoute ? 'pb-20 md:pb-16' : 'pb-24 md:pb-16'}`}>{children}</main>
      {!isDetailRoute && <BottomNav />}
    </div>
  );
}

function HomeResponsive() {
  const [isMobile, setIsMobile] = React.useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  React.useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return isMobile ? <Ipos /> : <Dashboard />;
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#080B11] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400" />
      </div>
    );
  }

  return (
    <Routes>
      {/* Explicit Landing Route */}
      <Route path="/landing" element={<LandingPage />} />

      {/* Public Authentication routes: if already logged in, redirect to dashboard */}
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />

      {/* Root Route: Responsive Home (IPOs on mobile, Dashboard on desktop) */}
      <Route
        path="/"
        element={
          user ? (
            <AppLayout>
              <HomeResponsive />
            </AppLayout>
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

            {/* Protected Admin routes */}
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
