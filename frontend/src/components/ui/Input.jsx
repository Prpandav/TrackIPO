import React from 'react';
import { cn } from '../../utils/format';

export function Label({ htmlFor, className, children }) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn(
        'block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5',
        className
      )}
    >
      {children}
    </label>
  );
}

// 16px (text-base) on mobile prevents iOS Safari auto-zoom on focus
const fieldBase =
  'w-full text-base sm:text-sm bg-white dark:bg-canvas-dark border border-slate-200/90 dark:border-slate-700/80 rounded-2xl sm:rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:[color-scheme:dark] disabled:opacity-60';

export function Input({ icon: Icon, rightElement, className, containerClassName, ...props }) {
  return (
    <div className={cn('relative', containerClassName)}>
      {Icon && (
        <Icon className="w-[18px] h-[18px] sm:w-4 sm:h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      )}
      <input
        className={cn(
          fieldBase,
          'h-12 sm:h-10 px-4 sm:px-3.5',
          Icon && 'pl-11 sm:pl-10',
          rightElement && 'pr-11 sm:pr-10',
          className
        )}
        {...props}
      />
      {rightElement && (
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center">
          {rightElement}
        </div>
      )}
    </div>
  );
}

export function Select({ className, children, ...props }) {
  return (
    <select
      className={cn(fieldBase, 'h-12 sm:h-10 px-3.5 pr-8 cursor-pointer font-medium', className)}
      {...props}
    >
      {children}
    </select>
  );
}
