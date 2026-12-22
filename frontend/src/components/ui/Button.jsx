import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/format';

const VARIANTS = {
  primary:
    'bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/15 border border-transparent focus-visible:ring-blue-500',
  gradient:
    'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-md shadow-blue-600/20 border border-transparent focus-visible:ring-blue-500',
  secondary:
    'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 shadow-sm dark:bg-surface-subtle-dark dark:hover:bg-slate-800 dark:text-slate-200 dark:border-slate-700/80 focus-visible:ring-slate-400',
  subtle:
    'bg-slate-100 hover:bg-slate-200/80 text-slate-700 border border-transparent dark:bg-surface-subtle-dark dark:hover:bg-slate-800 dark:text-slate-200 focus-visible:ring-slate-400',
  softBrand:
    'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/70 dark:bg-blue-500/10 dark:hover:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/25 focus-visible:ring-blue-500',
  softIndigo:
    'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/70 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/25 focus-visible:ring-indigo-500',
  softSuccess:
    'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/70 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/25 focus-visible:ring-emerald-500',
  softDanger:
    'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/70 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/25 focus-visible:ring-rose-500',
  danger:
    'bg-rose-600 hover:bg-rose-700 text-white shadow-sm border border-transparent focus-visible:ring-rose-500',
  dangerOutline:
    'bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 dark:bg-transparent dark:hover:bg-rose-500/10 dark:text-rose-400 dark:border-rose-800/70 focus-visible:ring-rose-500',
  ghost:
    'bg-transparent hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-transparent dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800/70 focus-visible:ring-slate-400',
};

const SIZES = {
  xs: 'h-8 px-2.5 text-xs rounded-lg gap-1.5',
  sm: 'h-9 px-3 text-xs rounded-xl gap-1.5',
  md: 'h-10 px-4 text-xs sm:text-sm rounded-xl gap-2',
  lg: 'h-12 px-5 text-sm rounded-2xl gap-2',
  icon: 'h-10 w-10 rounded-full sm:rounded-xl p-0',
  'icon-sm': 'h-9 w-9 rounded-xl p-0',
};

export function buttonClasses({ variant = 'primary', size = 'md', fullWidth = false, className } = {}) {
  return cn(
    'inline-flex items-center justify-center font-semibold whitespace-nowrap transition-all duration-150',
    'active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none',
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-surface-dark',
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.md,
    fullWidth && 'w-full',
    className
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  type = 'button',
  className,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...props}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
      {children}
    </button>
  );
}
