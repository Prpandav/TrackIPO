import React from 'react';
import { cn } from '../../utils/format';
import { Card } from './Card';

const TONE_STYLES = {
  brand: {
    icon: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400',
    value: 'text-blue-600 dark:text-blue-400',
  },
  indigo: {
    icon: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400',
    value: 'text-indigo-600 dark:text-indigo-400',
  },
  success: {
    icon: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
    value: 'text-emerald-600 dark:text-emerald-400',
  },
  danger: {
    icon: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
    value: 'text-rose-600 dark:text-rose-400',
  },
  info: {
    icon: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400',
    value: 'text-sky-600 dark:text-sky-400',
  },
  warning: {
    icon: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
    value: 'text-amber-600 dark:text-amber-400',
  },
  neutral: {
    icon: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    value: 'text-slate-900 dark:text-white',
  },
};

export function StatCard({ label, value, sublabel, icon: Icon, tone = 'neutral', compact = false, className }) {
  const style = TONE_STYLES[tone] || TONE_STYLES.neutral;

  return (
    <Card padding={compact ? 'sm' : 'md'} className={cn('flex flex-col justify-between gap-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate">
          {label}
        </span>
        {Icon && (
          <span className={cn('p-1.5 rounded-lg shrink-0', style.icon)}>
            <Icon className="w-4 h-4" />
          </span>
        )}
      </div>
      <div>
        <div
          className={cn(
            'font-extrabold tracking-tight tabular-nums leading-none',
            compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl',
            style.value
          )}
        >
          {value}
        </div>
        {sublabel && (
          <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
            {sublabel}
          </span>
        )}
      </div>
    </Card>
  );
}
