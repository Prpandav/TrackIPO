import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Lock, Eye, EyeOff, CheckCircle2, ArrowRight, AlertCircle } from 'lucide-react';
import apiClient from '../api/client';
import { AuthLayout } from '../components/AuthLayout';
import { Input, Label, Button, buttonClasses } from '../components/ui';

export const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') || '').trim();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await apiClient.post('/auth/reset-password', {
        token,
        new_password: password,
      });
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid or expired password reset link');
    } finally {
      setLoading(false);
    }
  };

  const toggleBtn = (
    <button
      type="button"
      onClick={() => setShowPassword((prev) => !prev)}
      className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors"
      aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
    >
      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
    </button>
  );

  return (
    <AuthLayout
      title={done ? 'Password updated' : 'Set a new password'}
      subtitle={
        done
          ? 'Your password has been changed. Sign in with your new password.'
          : 'Choose a strong password (8 to 72 characters).'
      }
      showGoogle={false}
      error={error}
      footer={
        <Link to="/login" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
          Back to sign in
        </Link>
      }
    >
      {!token ? (
        <div className="space-y-4 text-center py-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <AlertCircle className="w-7 h-7" />
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            This password reset link is missing or incomplete. Please request a fresh link.
          </p>
          <Link
            to="/forgot-password"
            className={buttonClasses({ variant: 'gradient', size: 'lg', fullWidth: true })}
          >
            Request New Link
          </Link>
        </div>
      ) : done ? (
        <div className="space-y-4 text-center py-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <Link
            to="/login"
            className={buttonClasses({ variant: 'gradient', size: 'lg', fullWidth: true })}
          >
            <span>Sign In Now</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <Label htmlFor="reset-password">New Password</Label>
            <Input
              id="reset-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoFocus
              maxLength={72}
              autoComplete="new-password"
              icon={Lock}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              rightElement={toggleBtn}
            />
          </div>

          <div>
            <Label htmlFor="reset-confirm">Confirm New Password</Label>
            <Input
              id="reset-confirm"
              type={showPassword ? 'text' : 'password'}
              required
              maxLength={72}
              autoComplete="new-password"
              icon={Lock}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
            />
          </div>

          <Button type="submit" variant="gradient" size="lg" fullWidth loading={loading} className="mt-2">
            Update Password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ResetPassword;
