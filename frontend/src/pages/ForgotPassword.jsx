import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, CheckCircle2, ArrowRight } from 'lucide-react';
import apiClient from '../api/client';
import { AuthLayout } from '../components/AuthLayout';
import { Input, Label, Button, buttonClasses } from '../components/ui';

export const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiClient.post('/auth/forgot-password', { email: email.trim() });
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not process request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={submitted ? 'Check your inbox' : 'Forgot password?'}
      subtitle={
        submitted
          ? 'If an account matches that email, we sent a 30-minute reset link.'
          : 'Enter your email and we will send you a one-time reset link.'
      }
      showGoogle={false}
      error={error}
      footer={
        <>
          Remember your password?{' '}
          <Link to="/login" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
            Back to sign in
          </Link>
        </>
      }
    >
      {submitted ? (
        <div className="space-y-4 text-center py-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Sent to <strong className="text-slate-900 dark:text-white">{email.trim()}</strong> if registered. Check your spam folder if it does not arrive within a minute.
          </p>
          <div className="space-y-2 pt-1">
            <Link
              to="/login"
              className={buttonClasses({ variant: 'gradient', size: 'lg', fullWidth: true })}
            >
              <span>Return to Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Button
              variant="ghost"
              size="md"
              fullWidth
              onClick={() => {
                setSubmitted(false);
                setError('');
              }}
            >
              Use a different email
            </Button>
          </div>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <Label htmlFor="forgot-email">Email Address</Label>
            <Input
              id="forgot-email"
              type="email"
              inputMode="email"
              required
              autoFocus
              autoComplete="email"
              icon={Mail}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </div>

          <Button type="submit" variant="gradient" size="lg" fullWidth loading={loading} className="mt-2">
            Send Reset Link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ForgotPassword;
