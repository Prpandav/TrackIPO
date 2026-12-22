import React from 'react';
import { cn } from '../../utils/format';

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={cn('py-10 px-4 text-center flex flex-col items-center justify-center', className)}>
      {Icon && (
        <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-surface-subtle-dark border border-slate-200/70 dark:border-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-3">
          <Icon className="w-5 h-5" />
        </div>
      )}
      {title && (
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">{title}</h3>
      )}
      {description && (
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
