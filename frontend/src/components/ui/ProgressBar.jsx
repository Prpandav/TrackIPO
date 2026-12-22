import React from 'react';
import { cn } from '../../utils/format';

const BAR_TONES = {
  brand: 'bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-500 dark:to-indigo-400',
  success: 'bg-emerald-600 dark:bg-emerald-400',
  danger: 'bg-rose-500 dark:bg-rose-400',
};

export function ProgressBar({ value = 0, tone = 'brand', size = 'md', className }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        'w-full bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden',
        size === 'sm' ? 'h-1.5' : 'h-2',
        className
      )}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn('h-full rounded-full transition-all duration-300 ease-out', BAR_TONES[tone] || BAR_TONES.brand)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
