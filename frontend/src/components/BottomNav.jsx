import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Rocket, Users, User } from 'lucide-react';

export const BottomNav = () => {
  const location = useLocation();
  const currentPath = location.pathname;

  const isIposActive = currentPath === '/' || currentPath.startsWith('/ipos');
  const isPansActive = currentPath === '/members';
  const isUserActive = currentPath === '/settings' || currentPath === '/admin';

  const navItems = [
    {
      to: '/ipos',
      label: 'IPOs',
      icon: Rocket,
      isActive: isIposActive,
    },
    {
      to: '/members',
      label: 'PANs',
      icon: Users,
      isActive: isPansActive,
    },
    {
      to: '/settings',
      label: 'User',
      icon: User,
      isActive: isUserActive,
    },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0B0F17]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800/80 shadow-[0_-4px_16px_rgba(0,0,0,0.04)] pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-colors">
      <nav className="flex justify-around items-center h-16 max-w-md mx-auto px-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              className="flex flex-col items-center justify-center flex-1 py-1 group select-none"
            >
              <div
                className={`flex items-center justify-center px-4 py-1 rounded-full transition-all duration-200 ${
                  item.isActive
                    ? 'bg-blue-600/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 font-bold'
                    : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-800 dark:group-hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5 stroke-[2.2]" />
              </div>
              <span
                className={`text-[11px] mt-0.5 tracking-tight transition-colors ${
                  item.isActive
                    ? 'font-bold text-blue-600 dark:text-blue-400'
                    : 'font-medium text-slate-500 dark:text-slate-400'
                }`}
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
