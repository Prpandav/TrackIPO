import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { 
  FileSpreadsheet, Users, Play, Loader2, Check, Calendar, 
  Search, SlidersHorizontal, ChevronRight, Sparkles, Building2,
  Sun, Moon
} from 'lucide-react';

const REGISTRAR_COLORS = {
  kfintech: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/40',
  linkintime: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40',
  bigshare: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40',
};

const formatPrice = (val) => {
  if (!val || val === '--') return 'Book Building';
  let clean = String(val)
    .replace(/&amp;#8377;?/gi, '₹')
    .replace(/&#?8377;?/gi, '₹')
    .replace(/&amp;/gi, '&')
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .trim();
  if (clean && !clean.startsWith('₹') && /^[0-9]/.test(clean)) {
    clean = `₹${clean}`;
  }
  return clean || 'Book Building';
};

export const Ipos = () => {
  const [ipos, setIpos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'upcoming' | 'open' | 'allotted'
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { isDark, toggleTheme } = useTheme();

  const loadData = async () => {
    try {
      const res = await apiClient.get('/ipos');
      setIpos(res.data);
    } catch (err) {
      console.error('Error fetching data:', err);
      showToast('Could not load IPO directory', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter IPOs by search and tab
  const appliedCount = ipos.filter((ipo) => (ipo.user_linked_members?.length || 0) > 0).length;

  const filteredIpos = ipos.filter((ipo) => {
    const matchesSearch =
      ipo.short_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ipo.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ipo.registrar?.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (filterTab === 'applied') {
      return (ipo.user_linked_members?.length || 0) > 0;
    }
    if (filterTab === 'allotted') {
      return ipo.status === 'allotted' || ipo.status === 'allotting' || Boolean(ipo.allotment_date);
    }
    if (filterTab === 'upcoming') {
      return ipo.status === 'upcoming';
    }
    return true; // 'all'
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-24">
      {/* Header (Narada Screen 1 Header) */}
      <div className="pt-1 pb-1">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            All IPOs
          </h1>
          <div className="flex items-center gap-1">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition md:hidden"
              aria-label="Toggle Theme"
            >
              {isDark ? <Sun className="w-5 h-5 text-amber-500" /> : <Moon className="w-5 h-5 text-slate-600" />}
            </button>
            <button
              onClick={() => setShowSearch(!showSearch)}
              className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Expandable Search Input */}
        {showSearch && (
          <div className="mt-3 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              autoFocus
              placeholder="Search IPO, ticker or registrar..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-100 dark:bg-[#151C28] rounded-xl outline-none text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
      </div>

      {/* Tabs with Clean Active Underline (Practical & Honest Tabs) */}
      <div className="flex items-center gap-6 overflow-x-auto border-b border-slate-200/60 dark:border-slate-800/60 text-xs font-semibold no-scrollbar pt-1">
        {[
          { id: 'all', label: 'All IPOs' },
          { id: 'applied', label: `Applied (${appliedCount})` },
          { id: 'allotted', label: 'Allotted' },
          { id: 'upcoming', label: 'Upcoming' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterTab(tab.id)}
            className={`pb-2.5 whitespace-nowrap transition-colors relative shrink-0 ${
              filterTab === tab.id
                ? 'text-blue-600 dark:text-blue-400 font-bold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
            {filterTab === tab.id && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-full animate-pop-in" />
            )}
          </button>
        ))}
      </div>

      {/* IPOs Card Feed (Narada Screen 1 Cards - Borderless on Mobile) */}
      <div className="space-y-3">
        {filteredIpos.length === 0 ? (
          <div className="bg-white dark:bg-[#151C28] rounded-2xl p-8 text-center text-slate-500 dark:text-slate-400 text-xs sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60">
            {filterTab === 'applied'
              ? 'No family applications linked yet. Tap any IPO to link PANs that applied.'
              : 'No IPOs matching your filter. Registrars auto-sync every 6 hours.'}
          </div>
        ) : (
          filteredIpos.map((ipo, idx) => {
            const linkedCount = ipo.user_linked_members?.length || 0;
            const regColor =
              REGISTRAR_COLORS[ipo.registrar?.toLowerCase()] ||
              'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

            // Generate clean 2-letter avatar from short_name
            const initials = (ipo.short_name || 'IP')
              .replace(/[^A-Za-z0-9]/g, '')
              .slice(0, 2)
              .toUpperCase();

            return (
              <div
                key={ipo.id}
                onClick={() => navigate(`/ipos/${ipo.id}/status`)}
                style={{ animationDelay: `${Math.min(idx * 35, 300)}ms` }}
                className="animate-fade-in-up group cursor-pointer bg-white dark:bg-[#151C28] rounded-2xl p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none hover:shadow-md active:scale-[0.985] transition-all duration-200 space-y-3 sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60"
              >
                {/* Top Row: Avatar + Ticker + Registrar Tag + Applied Badge */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 font-black text-xs flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      {initials}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base tracking-tight truncate">
                          {ipo.short_name}
                        </h3>
                        <span
                          className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full ${regColor}`}
                        >
                          {ipo.registrar}
                        </span>
                        {linkedCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100/90 dark:text-emerald-300 dark:bg-emerald-950/70 px-2 py-0.5 rounded-full shrink-0">
                            <Users className="w-3 h-3" /> {linkedCount} Applied
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 font-medium">
                        {ipo.name}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                        {ipo.open_date && ipo.close_date ? `${ipo.open_date} - ${ipo.close_date}` : ipo.allotment_date ? `Allotment: ${ipo.allotment_date}` : 'Dates TBA'}
                      </p>
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                </div>

                {/* 3-Column Metric Grid (Narada Screen 1: Price Range | GMP | Subscription) */}
                <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800/50 text-xs">
                  <div>
                    <span className="block text-[10px] text-slate-400 dark:text-slate-500 uppercase font-semibold">
                      Price range
                    </span>
                    <strong className="text-slate-800 dark:text-slate-200 font-medium truncate block">
                      {formatPrice(ipo.price_range)}
                    </strong>
                  </div>

                  <div>
                    <span className="block text-[10px] text-slate-400 dark:text-slate-500 uppercase font-semibold">
                      GMP
                    </span>
                    {(() => {
                      const cleanGmp = ipo.gmp
                        ? String(ipo.gmp)
                            .replace(/&amp;#8377;?/gi, '')
                            .replace(/&#?8377;?/gi, '')
                            .replace(/₹/g, '')
                            .trim()
                        : '';
                      const gmpNum = parseFloat(cleanGmp.replace(/[^0-9.-]/g, ''));
                      const hasGmp = !isNaN(gmpNum) && gmpNum > 0;
                      return (
                        <span
                          className={`inline-block font-bold ${
                            hasGmp
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {hasGmp
                            ? `+₹${cleanGmp} (${ipo.gmp_percent || '0%'})`
                            : !isNaN(gmpNum) && gmpNum === 0
                            ? '₹0.0 (0.0%)'
                            : cleanGmp
                            ? `₹${cleanGmp}`
                            : '--'}
                        </span>
                      );
                    })()}
                  </div>

                  <div>
                    <span className="block text-[10px] text-slate-400 dark:text-slate-500 uppercase font-semibold">
                      Subscription
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {ipo.subscription && ipo.subscription !== '--'
                        ? ipo.subscription
                        : ipo.status === 'allotting'
                        ? 'Live'
                        : ipo.status}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Ipos;
