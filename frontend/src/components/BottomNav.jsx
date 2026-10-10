import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Users, FileSpreadsheet, History, Settings, Shield } from 'lucide-react';

export const BottomNav = () => {
  const { user } = useAuth();

  const links = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/members', label: 'Family', icon: Users },
    { to: '/ipos', label: 'IPOs', icon: FileSpreadsheet },
    { to: '/history', label: 'History', icon: History },
  ];

  if (user?.is_admin) {
    links.push({ to: '/admin', label: 'Admin', icon: Shield });
  } else {
    links.push({ to: '/settings', label: 'Settings', icon: Settings });
  }

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg pb-safe">
      <nav className="flex justify-around items-center h-16 max-w-lg mx-auto px-2">
        {links.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center flex-1 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? 'text-blue-600 font-semibold'
                    : 'text-slate-500 hover:text-slate-800'
                }`
              }
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] sm:text-xs tracking-tight">{link.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
