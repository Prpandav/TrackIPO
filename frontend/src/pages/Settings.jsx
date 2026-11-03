import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { 
  Bell, ShieldAlert, Check, Loader2, Mail, AlertTriangle, 
  User, LogOut, Sun, Moon, Shield, Award, ChevronRight, Sparkles 
} from 'lucide-react';

export const Settings = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [emailNotifications, setEmailNotifications] = useState(true);
  const [telegramChatId, setTelegramChatId] = useState('');
  const [saving, setSaving] = useState(false);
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
      showToast('Failed to update email preferences', 'error');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await apiClient.delete('/settings/account');
      showToast('Your account and all associated data have been deleted', 'success');
      setShowDeleteConfirm(false);
      logout();
      navigate('/');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to delete account', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-4 space-y-5 pb-28">
      {/* Title (Narada Screen 3) */}
      <div className="pt-1">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          User
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Account information, appearance, and alerts
        </p>
      </div>

      {/* Big Logged-in Account Card (Narada Screen 3 Card) */}
      <div className="bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
        <div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            You're logged in with
          </span>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate mt-0.5">
            {user?.email || 'Authenticated User'}
          </h2>
          {user?.is_admin && (
            <span className="inline-block mt-1 text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Administrator
            </span>
          )}
        </div>

        {/* 1-Tap Logout Button (Narada Screen 3 Style) */}
        <button
          onClick={handleLogout}
          className="w-full py-2.5 px-4 bg-blue-100 hover:bg-blue-200 dark:bg-blue-500/20 dark:hover:bg-blue-500/30 text-blue-700 dark:text-blue-300 text-xs sm:text-sm font-bold rounded-xl transition flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>

      {/* Menu Options List (Narada Screen 3 Menu) */}
      <div className="bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
        {/* Tier Status (Our 100% Free Advantage over Narada Pro!) */}
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                TrackIPO Free Tier
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Unlimited PANs • 100% Free Forever • Zero Ads
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800/40">
            Active
          </span>
        </div>

        {/* Dark / Light Theme Toggle Item */}
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              {theme === 'dark' ? <Moon className="w-5 h-5 text-indigo-400" /> : <Sun className="w-5 h-5 text-amber-500" />}
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Appearance
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Switch between Light & Dark theme
              </p>
            </div>
          </div>

          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setTheme('light')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                theme === 'light'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              <Sun className={`w-3.5 h-3.5 ${theme === 'light' ? 'text-amber-200' : 'text-amber-500'}`} />
              Light
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                theme === 'dark'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-200 dark:text-slate-400'
              }`}
            >
              <Moon className={`w-3.5 h-3.5 ${theme === 'dark' ? 'text-indigo-200' : 'text-indigo-400'}`} />
              Dark
            </button>
          </div>
        </div>

        {/* Admin Link if User is Admin */}
        {user?.is_admin && (
          <Link
            to="/admin"
            className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  Admin Operations Panel
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Manage master IPO directory and trigger global sweeps
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </Link>
        )}

        {/* Email Digest Alerts */}
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                Email Allotment Alerts
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Receive email digest on allotment completion
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => handleToggleEmail(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>

        {/* Admin Link if admin */}
        {user?.is_admin && (
          <button
            onClick={() => navigate('/admin')}
            className="w-full p-4 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  Admin Dashboard
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Manage active IPOs, registrar syncs & system logs
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        )}
      </div>

      {/* Danger Zone (Account Deletion) */}
      <div className="bg-red-50/50 dark:bg-red-950/20 rounded-2xl border border-red-200 dark:border-red-900/40 p-4 sm:p-5 space-y-3">
        <h3 className="text-xs sm:text-sm font-bold text-red-900 dark:text-red-300 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-red-600" />
          Delete Account
        </h3>
        <p className="text-[11px] text-red-700 dark:text-red-400 leading-relaxed">
          Permanently delete your account, encrypted family PANs, and application history.
        </p>

        {!showDeleteConfirm ? (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="px-3.5 py-1.5 bg-white dark:bg-slate-900 border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white rounded-xl text-xs font-semibold transition"
          >
            Delete Account Data
          </button>
        ) : (
          <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-red-300 dark:border-red-800 space-y-2.5">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                Are you sure? This will immediately erase all saved family PANs and history.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3 py-1 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting}
                className="px-3 py-1 bg-red-600 text-white text-xs font-semibold rounded-lg shadow-sm hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Version Tag (Narada Screen 3 Footer) */}
      <div className="text-center text-[11px] text-slate-400 dark:text-slate-600 font-mono pt-2">
        TrackIPO v2.0 • Narada-Grade Multi-PAN Engine
      </div>
    </div>
  );
};

export default Settings;
