import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Rocket, Users, History, User, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../utils/format';

export const BottomNav = () => {
  const location = useLocation();
  const { user } = useAuth();
  const currentPath = location.pathname;

  const navItems = [
    {
      to: '/ipos',
      label: 'IPOs',
      icon: Rocket,
      isActive: currentPath === '/' || currentPath.startsWith('/ipos'),
    },
    {
      to: '/members',
      label: 'PANs',
      icon: Users,
      isActive: currentPath.startsWith('/members'),
    },
    {
      to: '/history',
      label: 'History',
      icon: History,
      isActive: currentPath.startsWith('/history'),
    },
    {
      to: '/settings',
      label: 'Account',
      icon: user?.is_admin ? Shield : User,
      isAdmin: Boolean(user?.is_admin),
      isActive: currentPath.startsWith('/settings') || currentPath.startsWith('/admin'),
    },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] pointer-events-none">
      <nav
        aria-label="Mobile navigation"
        className="pointer-events-auto max-w-md mx-auto grid grid-cols-4 h-[64px] rounded-[24px] bg-white/95 dark:bg-surface-dark/95 backdrop-blur-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-[0_8px_30px_rgba(15,23,42,0.12)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.45)] px-1.5"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={item.isActive ? 'page' : undefined}
              className="flex flex-col items-center justify-center gap-0.5 select-none group active:scale-95 transition-transform"
            >
              <span
                className={cn(
                  'relative flex items-center justify-center w-12 h-8 rounded-2xl transition-all duration-200',
                  item.isActive
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 dark:bg-blue-500'
                    : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200'
                )}
              >
                <Icon className={cn('w-[18px] h-[18px]', item.isActive ? 'stroke-[2.3]' : 'stroke-[1.9]')} />
                {item.isAdmin && !item.isActive && (
                  <span className="absolute top-1 right-2.5 w-2 h-2 rounded-full bg-purple-500 ring-2 ring-white dark:ring-surface-dark" />
                )}
              </span>
              <span
                className={cn(
                  'text-[10px] leading-tight tracking-tight transition-colors',
                  item.isActive
                    ? 'font-bold text-blue-600 dark:text-blue-400'
                    : 'font-medium text-slate-500 dark:text-slate-400'
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default BottomNav;
