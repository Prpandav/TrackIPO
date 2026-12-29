import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/format';
import { BrandLogo } from './BrandLogo';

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
        'flex flex-col items-center justify-center gap-4',
        fullScreen ? 'min-h-[100dvh] bg-canvas-light dark:bg-canvas-dark px-6' : 'min-h-[60vh]'
      )}
    >
      {fullScreen && <BrandLogo size="lg" className="mb-1" />}
      <div className="inline-flex items-center gap-2 text-slate-500 dark:text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin text-blue-600 dark:text-blue-400" />
        <span className="text-xs font-medium">{label}</span>
      </div>
    </div>
  );
}
