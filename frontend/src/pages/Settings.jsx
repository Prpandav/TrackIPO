import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  ShieldAlert,
  LogOut,
  Sun,
  Moon,
  Shield,
  Award,
  ChevronRight,
  History as HistoryIcon,
  Users,
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { isStandaloneApp } from '../utils/pwa';
import {
  PageHeader,
  Card,
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
} from '../components/ui';
import { cn } from '../utils/format';

function SectionLabel({ children }) {
  return (
    <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-1.5 mb-2">
      {children}
    </h2>
  );
}

export const Settings = () => {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [emailNotifications, setEmailNotifications] = useState(true);
  const [telegramChatId, setTelegramChatId] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await apiClient.get('/settings');
        setEmailNotifications(res.data.email_notifications);
        setTelegramChatId(res.data.telegram_chat_id || '');
      } catch (err) {
        console.error('Failed to load settings:', err);
      }
    };
    fetchSettings();
  }, []);

  const handleToggleEmail = async (val) => {
    setEmailNotifications(val);
    try {
      await apiClient.patch('/settings', {
        email_notifications: val,
        telegram_chat_id: telegramChatId.trim() || null,
      });
      showToast(`Email alerts ${val ? 'enabled' : 'disabled'}`, 'success');
    } catch (err) {
      setEmailNotifications(!val);
      showToast('Failed to update email preferences', 'error');
    }
  };

  const handleLogout = () => {
    logout();
    navigate(isStandaloneApp() ? '/login' : '/', { replace: true });
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await apiClient.delete('/settings/account');
      showToast('Your account and all associated data have been deleted', 'success');
      setShowDeleteConfirm(false);
      logout();
      navigate(isStandaloneApp() ? '/login' : '/', { replace: true });
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to delete account', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 sm:py-8 space-y-5">
      <PageHeader title="Account" showMobileThemeToggle={false} />

      {/* Profile Hero Card */}
      <div className="rounded-[24px] p-5 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 dark:from-surface-dark dark:via-surface-dark dark:to-blue-950/70 text-white border border-slate-800/80 dark:border-blue-500/20 shadow-[0_10px_28px_-10px_rgba(15,23,42,0.35)] space-y-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <Avatar
            name={user?.email || 'U'}
            maxLength={1}
            size="lg"
            tone={user?.is_admin ? 'indigo' : 'brand'}
            rounded="xl"
            className="w-12 h-12 text-base bg-white/15 text-white ring-white/20 dark:bg-blue-500/20 dark:text-blue-200 dark:ring-blue-400/25"
          />
          <div className="min-w-0 flex-1">
            <span className="text-[11px] font-medium text-slate-400 block">
              Signed in with
            </span>
            <h2 className="text-base font-extrabold text-white truncate mt-0.5">
              {user?.email || 'Authenticated User'}
            </h2>
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/20">
                <Award className="w-3 h-3" /> Free Forever
              </span>
              {user?.is_admin && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/25">
                  <Shield className="w-3 h-3" /> Admin
                </span>
              )}
            </div>
          </div>
        </div>

        <div className={cn('grid gap-2.5', user?.is_admin ? 'grid-cols-2' : 'grid-cols-1')}>
          {user?.is_admin && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="h-11 px-4 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition"
            >
              <Shield className="w-4 h-4" />
              <span>Admin Panel</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="h-11 px-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Workspace Section */}
      <section>
        <SectionLabel>Workspace</SectionLabel>
        <Card padding="none" className="divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden rounded-[22px]">
          {user?.is_admin && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="w-full px-4 py-3.5 min-h-[60px] flex items-center justify-between gap-3 active:bg-slate-100/70 dark:active:bg-slate-800/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400 flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Admin Operations
                    </h3>
                    <Badge tone="purple" size="xs" mono uppercase>
                      Live
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    Master IPOs and global sweeps
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate('/members')}
            className="w-full px-4 py-3.5 min-h-[60px] flex items-center justify-between gap-3 active:bg-slate-100/70 dark:active:bg-slate-800/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Family PAN Vault</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  Manage encrypted PAN cards
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/history')}
            className="w-full px-4 py-3.5 min-h-[60px] flex items-center justify-between gap-3 active:bg-slate-100/70 dark:active:bg-slate-800/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400 flex items-center justify-center shrink-0">
                <HistoryIcon className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">History & CSV Export</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  Past checks and spreadsheet export
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        </Card>
      </section>

      {/* Preferences Section */}
      <section>
        <SectionLabel>Preferences</SectionLabel>
        <Card padding="none" className="divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden rounded-[22px]">
          <div className="px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 dark:bg-indigo-500/15 dark:text-indigo-400 flex items-center justify-center shrink-0">
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Appearance</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {theme === 'dark' ? 'Dark theme' : 'Light theme'}
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label="Theme selection"
              className="inline-flex p-1 bg-slate-100 dark:bg-canvas-dark rounded-full border border-slate-200/80 dark:border-slate-800 shrink-0"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-full transition-all',
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                )}
              >
                <Sun className={cn('w-3.5 h-3.5', theme === 'light' ? 'text-amber-500' : '')} />
                Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-full transition-all',
                  theme === 'dark'
                    ? 'bg-surface-subtle-dark text-white shadow-sm ring-1 ring-slate-700'
                    : 'text-slate-500 dark:text-slate-400'
                )}
              >
                <Moon className={cn('w-3.5 h-3.5', theme === 'dark' ? 'text-indigo-300' : '')} />
                Dark
              </button>
            </div>
          </div>

          <div className="px-4 py-3.5 min-h-[64px] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Email Alerts
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Allotment summary after checks
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => handleToggleEmail(e.target.checked)}
                className="sr-only peer"
                aria-label="Toggle email allotment alerts"
              />
              <div className="w-12 h-7 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-checked:bg-blue-600 transition-colors after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-[22px] after:w-[22px] after:shadow-sm after:transition-transform peer-checked:after:translate-x-5" />
            </label>
          </div>
        </Card>
      </section>

      {/* Danger Zone */}
      <section>
        <SectionLabel>Danger Zone</SectionLabel>
        <Card
          padding="md"
          className="rounded-[22px] bg-rose-50/60 border-rose-200/80 dark:bg-rose-500/5 dark:border-rose-500/20 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Delete Account
              </h3>
              <p className="text-[11px] text-rose-700/80 dark:text-rose-400 truncate mt-0.5">
                Erase PANs and all history permanently
              </p>
            </div>
          </div>
          <Button
            variant="dangerOutline"
            size="sm"
            onClick={() => setShowDeleteConfirm(true)}
            className="shrink-0"
          >
            Delete
          </Button>
        </Card>
      </section>

      <p className="text-center text-[11px] font-mono text-slate-400 dark:text-slate-600 pt-1">
        TrackIPO v2.0 • Multi-PAN Allotment Tracker
      </p>

      <ConfirmDialog
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteAccount}
        title="Delete your account?"
        description="This permanently erases all saved family PANs and historical allotment records. This cannot be undone."
        confirmLabel="Delete Account"
        loading={deleting}
      />
    </div>
  );
};

export default Settings;
