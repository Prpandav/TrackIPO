import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Sun, Moon, AlertCircle, Lock } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useIsStandaloneApp } from '../utils/pwa';
import { GoogleLoginButton } from './GoogleLoginButton';
import { BrandLogo, Button } from './ui';

export function AuthLayout({
  title,
  subtitle,
  googleText,
  showGoogle = true,
  error,
  footer,
  children,
}) {
  const { isDark, toggleTheme } = useTheme();
  const isStandalone = useIsStandaloneApp();

  return (
    <div className="min-h-[100dvh] relative flex flex-col bg-canvas-light dark:bg-canvas-dark overflow-x-hidden transition-colors">
      {/* Subtle Ambient Background */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-[780px] h-[360px] bg-gradient-to-b from-blue-200/50 via-indigo-100/30 to-transparent dark:from-blue-900/20 dark:via-indigo-950/15 blur-[100px] rounded-full" />
        <div className="absolute inset-0 bg-dot-grid opacity-60" />
      </div>

      {/* Mobile-First Top Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 h-14 sm:h-16 pt-[env(safe-area-inset-top)]">
        {!isStandalone ? (
          <Link
            to="/landing"
            className="h-10 px-3 -ml-1 inline-flex items-center gap-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white/80 dark:bg-surface-dark/80 border border-slate-200/70 dark:border-slate-800/80 backdrop-blur-md active:scale-95 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Home</span>
          </Link>
        ) : (
          <div />
        )}

        <Button
          variant="secondary"
          size="icon"
          onClick={toggleTheme}
          title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
          aria-label="Toggle theme"
          className="rounded-full"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </Button>
      </header>

      <main className="flex-1 flex flex-col justify-center px-5 sm:px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4 sm:py-8">
        <div className="w-full max-w-md mx-auto space-y-6 animate-fade-in-up">
          <div className="sm:text-center space-y-2">
            {isStandalone ? (
              <div className="inline-flex">
                <BrandLogo size="lg" />
              </div>
            ) : (
              <Link to="/landing" className="inline-flex">
                <BrandLogo size="lg" />
              </Link>
            )}
            <h1 className="text-[28px] sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-tight pt-1">
              {title}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              {subtitle}
            </p>
          </div>

          <div className="space-y-5 sm:bg-white sm:dark:bg-surface-dark sm:border sm:border-slate-200/80 sm:dark:border-slate-800/90 sm:rounded-3xl sm:p-7 sm:shadow-card-hover sm:dark:shadow-none">
            {error && (
              <div
                role="alert"
                className="p-3.5 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-2xl flex items-start gap-2.5 text-xs sm:text-sm text-rose-700 dark:text-rose-300 font-medium"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {showGoogle && (
              <div>
                <GoogleLoginButton text={googleText} />
                <div className="relative my-5">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-canvas-light sm:bg-white dark:bg-canvas-dark sm:dark:bg-surface-dark px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Or with email
                    </span>
                  </div>
                </div>
              </div>
            )}

            {children}

            {footer && (
              <div className="pt-3 border-t border-slate-200/70 sm:border-slate-100 dark:border-slate-800/80 text-center text-sm sm:text-xs text-slate-600 dark:text-slate-400">
                {footer}
              </div>
            )}
          </div>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Protected with Fernet AES-128 encryption</span>
          </p>
        </div>
      </main>
    </div>
  );
}

export default AuthLayout;
