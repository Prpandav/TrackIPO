import React from 'react';
import { Flame } from 'lucide-react';
import { cn } from '../../utils/format';

export function BrandLogo({ showBadge = false, size = 'md', className }) {
  const sizes = {
    sm: { iconBox: 'w-7 h-7 rounded-lg', icon: 'w-3.5 h-3.5', text: 'text-base' },
    md: { iconBox: 'w-8 h-8 rounded-xl', icon: 'w-4 h-4', text: 'text-lg' },
    lg: { iconBox: 'w-10 h-10 rounded-xl', icon: 'w-5 h-5', text: 'text-2xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <span className={cn('inline-flex items-center gap-2 shrink-0 select-none', className)}>
      <span
        className={cn(
          'inline-flex items-center justify-center bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 text-white shadow-sm shadow-blue-500/20',
          s.iconBox
        )}
      >
        <Flame className={s.icon} />
      </span>
      <span className={cn('font-extrabold tracking-tight text-slate-900 dark:text-white leading-none', s.text)}>
        Track
        <span className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">
          IPO
        </span>
      </span>
      {showBadge && (
        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/25">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Live
        </span>
      )}
    </span>
  );
}
