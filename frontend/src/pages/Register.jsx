import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthLayout } from '../components/AuthLayout';
import { Input, Label, Button } from '../components/ui';

export const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    setLoading(true);
    try {
      await register(email, password);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to register account');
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
      title="Create your account"
      subtitle="Store family PANs securely once and check allotments across every IPO"
      googleText="Sign up with Google"
      error={error}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <Label htmlFor="register-email">Email Address</Label>
          <Input
            id="register-email"
            type="email"
            required
            autoComplete="email"
            icon={Mail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
          />
        </div>

        <div>
          <Label htmlFor="register-password">Password (Min 8 characters)</Label>
          <Input
            id="register-password"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="new-password"
            icon={Lock}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a strong password"
            rightElement={toggleBtn}
          />
        </div>

        <div>
          <Label htmlFor="register-confirm">Confirm Password</Label>
          <Input
            id="register-confirm"
            type={showPassword ? 'text' : 'password'}
            required
            autoComplete="new-password"
            icon={Lock}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
          />
        </div>

        <Button type="submit" variant="gradient" size="lg" fullWidth loading={loading} className="mt-2">
          Get Started Free
        </Button>
      </form>
    </AuthLayout>
  );
};

export default Register;
