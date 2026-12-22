import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  History,
  Settings,
  Shield,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { isStandaloneApp } from '../utils/pwa';
import { BrandLogo, Avatar, Button } from './ui';
import { cn } from '../utils/format';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate(isStandaloneApp() ? '/login' : '/', { replace: true });
  };

  const navLinks = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, match: (p) => p === '/' },
    { to: '/ipos', label: 'IPOs', icon: FileSpreadsheet, match: (p) => p.startsWith('/ipos') },
    { to: '/members', label: 'PANs', icon: Users, match: (p) => p.startsWith('/members') },
    { to: '/history', label: 'History', icon: History, match: (p) => p.startsWith('/history') },
    { to: '/settings', label: 'Settings', icon: Settings, match: (p) => p.startsWith('/settings') },
  ];

  if (user?.is_admin) {
    navLinks.push({
      to: '/admin',
      label: 'Admin',
      icon: Shield,
      match: (p) => p.startsWith('/admin'),
      admin: true,
    });
  }

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-canvas-dark/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          <div className="flex items-center gap-6 lg:gap-8 min-w-0">
            <Link to="/" className="shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg">
              <BrandLogo showBadge size="md" />
            </Link>

            <nav className="flex items-center gap-1" aria-label="Main navigation">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const active = link.match(location.pathname);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap',
                      active
                        ? link.admin
                          ? 'bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300 font-semibold'
                          : 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                    )}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{link.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="icon"
              onClick={toggleTheme}
              title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </Button>

            {user?.email && (
              <Link
                to="/settings"
                className="hidden lg:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-surface-dark hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
                title={user.email}
              >
                <Avatar name={user.email} maxLength={1} size="sm" tone={user.is_admin ? 'indigo' : 'brand'} className="w-6 h-6 text-[10px]" />
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300 max-w-[140px] truncate">
                  {user.email}
                </span>
              </Link>
            )}

            <Button
              variant="secondary"
              size="sm"
              onClick={handleLogout}
              className="hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/70 dark:hover:text-rose-400 dark:hover:border-rose-900/70 dark:hover:bg-rose-950/30"
              aria-label="Logout"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Logout</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
