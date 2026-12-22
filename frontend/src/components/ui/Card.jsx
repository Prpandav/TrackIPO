import React from 'react';
import { cn } from '../../utils/format';

export function Card({
  children,
  className,
  padding = 'md',
  interactive = false,
  subtle = false,
  ...props
}) {
  const paddings = {
    none: '',
    sm: 'p-3.5 sm:p-4',
    md: 'p-4 sm:p-5',
    lg: 'p-5 sm:p-7',
  };

  return (
    <div
      className={cn(
        'rounded-[20px] sm:rounded-2xl border transition-all duration-200',
        subtle
          ? 'bg-slate-50/90 dark:bg-surface-subtle-dark/60 border-slate-200/70 dark:border-slate-800/70'
          : 'bg-white dark:bg-surface-dark border-slate-200/80 dark:border-slate-800/90 shadow-card dark:shadow-none',
        interactive &&
          'cursor-pointer hover:shadow-card-hover hover:border-slate-300/90 dark:hover:border-slate-700/90 active:scale-[0.99]',
        paddings[padding] ?? paddings.md,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
