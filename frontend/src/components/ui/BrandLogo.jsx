import React, { useId } from 'react';
import { cn } from '../../utils/format';

/**
 * TrackIPO Hybrid Brand Mark:
 * Obsidian navy tile + fanned multi-PAN cards + sculpted T monogram + emerald check seal.
 */
export function BrandMark({ className, ...props }) {
  const uid = useId().replace(/:/g, '');
  const glowId = `${uid}-glow`;
  const leftId = `${uid}-left`;
  const rightId = `${uid}-right`;
  const topId = `${uid}-top`;
  const sealId = `${uid}-seal`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      fill="none"
      className={cn('shrink-0 rounded-xl shadow-sm shadow-slate-900/15 dark:shadow-black/40', className)}
      aria-hidden="true"
      {...props}
    >
      <defs>
        <radialGradient id={glowId} cx="50%" cy="48%" r="48%">
          <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.6" />
          <stop offset="55%" stopColor="#0F1B35" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#090E17" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={leftId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id={rightId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id={topId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
        <linearGradient id={sealId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>

      <rect width="512" height="512" rx="112" fill="#090E17" />
      <rect x="6" y="6" width="500" height="500" rx="106" stroke="#3B82F6" strokeOpacity="0.22" strokeWidth="6" />
      <circle cx="256" cy="256" r="224" fill={`url(#${glowId})`} />

      <rect x="132" y="138" width="194" height="246" rx="28" fill={`url(#${leftId})`} transform="rotate(-12 229 261)" />
      <rect x="186" y="138" width="194" height="246" rx="28" fill={`url(#${rightId})`} transform="rotate(10 283 261)" />

      <rect x="156" y="128" width="200" height="258" rx="30" fill="#FFFFFF" />

      <rect x="190" y="182" width="132" height="34" rx="10" fill={`url(#${topId})`} />
      <rect x="237" y="210" width="38" height="122" rx="10" fill="#0F172A" />

      <circle cx="348" cy="138" r="46" fill="#090E17" />
      <circle cx="348" cy="138" r="37" fill={`url(#${sealId})`} />
      <path d="M332 138.5L343 149.5L365 126.5" stroke="#FFFFFF" strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BrandLogo({ showBadge = false, size = 'md', className }) {
  const sizes = {
    sm: { mark: 'w-7 h-7 rounded-lg', text: 'text-base' },
    md: { mark: 'w-8 h-8 rounded-[10px]', text: 'text-lg' },
    lg: { mark: 'w-11 h-11 rounded-xl', text: 'text-2xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <span className={cn('inline-flex items-center gap-2 shrink-0 select-none', className)}>
      <BrandMark className={s.mark} />
      <span className={cn('font-extrabold tracking-tight text-slate-900 dark:text-white leading-none', s.text)}>
        Track
        <span className="text-emerald-600 dark:text-emerald-400">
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
