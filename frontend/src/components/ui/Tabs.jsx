import React from 'react';
import { cn } from '../../utils/format';

export function Tabs({ items, value, onChange, variant = 'pills', className }) {
  if (variant === 'segmented') {
    return (
      <div
        role="tablist"
        className={cn(
          'grid p-1 rounded-2xl bg-slate-200/75 dark:bg-surface-subtle-dark border border-slate-200/60 dark:border-slate-800/80',
          className
        )}
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((tab) => {
          const active = value === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className={cn(
                'h-10 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 flex items-center justify-center gap-1.5 select-none active:scale-[0.98]',
                active
                  ? 'bg-white dark:bg-surface-dark text-slate-900 dark:text-white shadow-sm ring-1 ring-slate-200/70 dark:ring-slate-700/70'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              )}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={cn(
                    'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full tabular-nums',
                    active
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300'
                      : 'bg-slate-300/60 text-slate-600 dark:bg-slate-700/70 dark:text-slate-300'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      className={cn(
        'flex items-center gap-2 overflow-x-auto no-scrollbar snap-x py-0.5 -mx-4 px-4 sm:mx-0 sm:px-0',
        className
      )}
    >
      {items.map((tab) => {
        const active = value === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              'snap-start h-9 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 inline-flex items-center gap-1.5 select-none active:scale-[0.96] border',
              active
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-500 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200/90 hover:bg-slate-50 dark:bg-surface-dark dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800'
            )}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={cn(
                  'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full tabular-nums leading-none',
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
