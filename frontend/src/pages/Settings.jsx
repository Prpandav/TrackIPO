import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Bell, ShieldAlert, Check, Loader2, Mail } from 'lucide-react';

export const Settings = () => {
  const { user, logout } = useAuth();
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [telegramChatId, setTelegramChatId] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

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

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    try {
      await apiClient.patch('/settings', {
        email_notifications: emailNotifications,
        telegram_chat_id: telegramChatId.trim() || null,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      alert('Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm('WARNING: Are you sure you want to permanently delete your account and all family PAN records? This action cannot be reversed.')) {
      return;
    }
    try {
      await apiClient.delete('/settings/account');
      alert('Your account and all associated data have been deleted.');
      logout();
    } catch (err) {
      alert('Failed to delete account');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Account & Notification Settings</h1>
        <p className="text-sm text-slate-500">Configure how AutoIPO communicates allotment updates with you</p>
      </div>

      {/* Notifications Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Bell className="w-5 h-5 text-blue-600" />
          Notification Preferences
        </h2>

        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="flex items-start justify-between border-b border-slate-100 pb-5">
            <div>
              <span className="text-sm font-semibold text-slate-800">Email Notifications (Brevo SMTP)</span>
              <p className="text-xs text-slate-500 mt-0.5">
                Receive automated summary digests whenever an IPO allotment check completes for your family.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Telegram Chat ID (Optional / V2)
            </label>
            <input
              type="text"
              value={telegramChatId}
              onChange={(e) => setTelegramChatId(e.target.value)}
              placeholder="e.g. 123456789"
              className="w-full sm:w-80 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
            <p className="text-xs text-slate-400 mt-1">
              Configure your Telegram user ID once Telegram Bot integration is deployed.
            </p>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Save Preferences
            </button>
            {savedSuccess && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                <Check className="w-4 h-4" /> Settings updated
              </span>
            )}
          </div>
        </form>
      </div>

      {/* Danger Zone */}
      <div className="bg-red-50/50 rounded-xl border border-red-200 p-6 space-y-4">
        <h2 className="text-base font-bold text-red-900 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-red-600" />
          Danger Zone
        </h2>
        <p className="text-xs text-red-700">
          Permanently delete your account, encrypted PAN records, and application history. This action cannot be undone.
        </p>
        <button
          onClick={handleDeleteAccount}
          className="px-4 py-2 bg-white border border-red-300 text-red-600 hover:bg-red-600 hover:text-white rounded-lg text-xs font-semibold transition"
        >
          Delete Account & All Family Data
        </button>
      </div>
    </div>
  );
};
