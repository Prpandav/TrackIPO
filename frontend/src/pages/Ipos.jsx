import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { 
  FileSpreadsheet, Users, Play, Loader2, Check, Calendar, 
  Search, SlidersHorizontal, ChevronRight, Sparkles, Building2
} from 'lucide-react';

const REGISTRAR_COLORS = {
  kfintech: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/40',
  linkintime: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40',
  bigshare: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40',
};

const formatPrice = (val) => {
  if (!val) return 'Book Building';
  const clean = String(val)
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, '')
    .replace(/&#?8377;?/g, '₹')
    .replace(/&amp;/g, '&')
    .trim();
  return clean || 'Book Building';
};

export const Ipos = () => {
  const [ipos, setIpos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'allotted' | 'open' | 'upcoming'
  const navigate = useNavigate();
  const { showToast } = useToast();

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
  const filteredIpos = ipos.filter((ipo) => {
    const matchesSearch =
      ipo.short_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ipo.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ipo.registrar?.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (filterTab === 'allotted') {
      return ipo.status === 'allotted' || ipo.status === 'allotting' || Boolean(ipo.allotment_date);
    }
    if (filterTab === 'open') {
      return ipo.status === 'active' || ipo.status === 'open';
    }
    if (filterTab === 'upcoming') {
      return ipo.status === 'upcoming';
    }
    return true;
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
      {/* Header & Search Bar (Narada Screen 1 Header) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            All IPOs
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Check live allotment outcomes across India's top registrars
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search IPO or registrar..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 dark:text-slate-200"
          />
        </div>
      </div>

      {/* Segmented Filter Pills (Narada Screen 1 Tabs) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-semibold no-scrollbar">
        {[
          { id: 'all', label: 'All IPOs' },
          { id: 'allotted', label: 'Allotted / Listed' },
          { id: 'open', label: 'Open / Closing' },
          { id: 'upcoming', label: 'Upcoming' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterTab(tab.id)}
            className={`px-3 py-1.5 rounded-full transition-all shrink-0 ${
              filterTab === tab.id
                ? 'bg-blue-600 text-white font-bold shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* IPOs Card Feed (Narada Screen 1 Cards) */}
      <div className="space-y-3">
        {filteredIpos.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-slate-500 dark:text-slate-400 text-xs">
            No IPOs matching your filter. Registrars auto-sync every 6 hours.
          </div>
        ) : (
          filteredIpos.map((ipo) => {
            const linkedCount = ipo.user_linked_members?.length || 0;
            const regColor =
              REGISTRAR_COLORS[ipo.registrar?.toLowerCase()] ||
              'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

            // Generate clean 2-letter avatar from short_name
            const initials = (ipo.short_name || 'IP')
              .replace(/[^A-Za-z0-9]/g, '')
              .slice(0, 2)
              .toUpperCase();

            return (
              <div
                key={ipo.id}
                onClick={() => navigate(`/ipos/${ipo.id}/status`)}
                className="group cursor-pointer bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/90 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500/50 shadow-sm hover:shadow-md p-4 transition-all duration-200 space-y-3"
              >
                {/* Top Row: Avatar + Ticker + Registrar Tag + Applied Badge */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600/10 to-indigo-600/20 dark:from-blue-500/20 dark:to-indigo-500/20 border border-blue-200/60 dark:border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400 font-black text-xs shrink-0 group-hover:scale-105 transition-transform">
                      {initials}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base tracking-tight truncate">
                          {ipo.short_name}
                        </h3>
                        <span
                          className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full border ${regColor}`}
                        >
                          {ipo.registrar}
                        </span>
                        {linkedCount > 0 && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100/90 dark:text-emerald-300 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/60 px-2 py-0.5 rounded-full shrink-0">
                            <Users className="w-3 h-3" /> {linkedCount} Applied
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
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
                <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">
                      Price range
                    </span>
                    <strong className="text-slate-800 dark:text-slate-200 font-medium truncate block">
                      {formatPrice(ipo.price_range)}
                    </strong>
                  </div>

                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">
                      GMP
                    </span>
                    {(() => {
                      const gmpVal = ipo.gmp ? String(ipo.gmp).replace(/&#?8377;?/g, '').trim() : '';
                      const gmpNum = parseFloat(gmpVal.replace(/[^0-9.-]/g, ''));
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
                            ? `+₹${gmpVal} (${ipo.gmp_percent || '0%'})`
                            : !isNaN(gmpNum) && gmpNum === 0
                            ? '₹0.0 (0.0%)'
                            : gmpVal
                            ? `₹${gmpVal}`
                            : '--'}
                        </span>
                      );
                    })()}
                  </div>

                  <div>
                    <span className="block text-[10px] text-slate-400 uppercase font-semibold">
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
