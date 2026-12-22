import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/format';

export function Skeleton({ className }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl bg-slate-200/75 dark:bg-slate-800/80',
        className
      )}
    />
  );
}

export function PageLoader({ label = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3',
        fullScreen ? 'min-h-screen bg-canvas-light dark:bg-canvas-dark' : 'min-h-[60vh]'
      )}
    >
      <Loader2 className="w-7 h-7 animate-spin text-blue-600 dark:text-blue-400" />
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
    </div>
  );
}
