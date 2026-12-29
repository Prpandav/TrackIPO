import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/format';

export function PageHeader({
  title,
  subtitle,
  leading,
  backTo,
  onBack,
  badge,
  actions,
  showMobileThemeToggle = true,
  className,
}) {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();

  const handleBack = () => {
    if (onBack) return onBack();
    if (backTo) return navigate(backTo);
    navigate(-1);
  };

  return (
    <div
      className={cn(
        // Sticky translucent mobile app bar; relaxed normal header on desktop
        'sticky top-0 z-20 -mx-4 px-4 py-3 sm:py-0 sm:static sm:mx-0 sm:px-0',
        'bg-canvas-light/85 dark:bg-canvas-dark/85 backdrop-blur-xl sm:bg-transparent sm:dark:bg-transparent sm:backdrop-blur-none',
        'border-b border-slate-200/60 dark:border-slate-800/70 sm:border-0',
        'pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-0',
        'flex items-center justify-between gap-2.5 sm:gap-3',
        className
      )}
    >
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
        {(backTo || onBack) && (
          <button
            type="button"
            onClick={handleBack}
            className="h-10 w-10 -ml-1.5 inline-flex items-center justify-center rounded-full sm:rounded-xl text-slate-700 dark:text-slate-200 bg-white/90 sm:bg-transparent dark:bg-surface-dark/90 sm:dark:bg-transparent border border-slate-200/70 sm:border-0 dark:border-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all shrink-0"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        {leading && <span className="shrink-0">{leading}</span>}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-[19px] sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate leading-tight">
              {title}
            </h1>
            {badge && <span className="shrink-0">{badge}</span>}
          </div>
          {subtitle && (
            <p className="text-[11px] sm:text-sm text-slate-500 dark:text-slate-400 truncate mt-0.5 leading-snug">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {actions}
        {showMobileThemeToggle && (
          <button
            type="button"
            onClick={toggleTheme}
            className="md:hidden h-10 w-10 inline-flex items-center justify-center rounded-full border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-surface-dark text-slate-600 dark:text-slate-300 shadow-sm active:scale-95 transition-all"
            title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-[18px] h-[18px] text-amber-400" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>
        )}
      </div>
    </div>
  );
}
