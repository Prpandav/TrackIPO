import React from 'react';
import { cn, getInitials } from '../../utils/format';

const TONES = {
  brand: 'bg-blue-50 text-blue-700 ring-blue-200/60 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/25',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200/60 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/25',
  warning: 'bg-amber-50 text-amber-700 ring-amber-200/60 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/25',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200/60 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/25',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200/70 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700/70',
};

const SIZES = {
  sm: 'w-8 h-8 text-[11px]',
  md: 'w-10 h-10 text-xs',
  lg: 'w-11 h-11 text-sm',
};

export function Avatar({ name, initials, maxLength = 2, tone = 'brand', size = 'md', rounded = 'full', className }) {
  const label = initials || getInitials(name, '?', maxLength);

  return (
    <div
      className={cn(
        'inline-flex items-center justify-center font-bold shrink-0 ring-1 select-none',
        rounded === 'xl' ? 'rounded-xl' : 'rounded-full',
        TONES[tone] || TONES.brand,
        SIZES[size] || SIZES.md,
        className
      )}
    >
      {label}
    </div>
  );
}
