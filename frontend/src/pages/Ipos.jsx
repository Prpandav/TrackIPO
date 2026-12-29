import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Users,
  Search,
  ChevronRight,
  X,
  FileSpreadsheet,
  RefreshCw,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import {
  BrandMark,
  PageHeader,
  Tabs,
  Card,
  Avatar,
  Badge,
  Button,
  Input,
  EmptyState,
  Skeleton,
} from '../components/ui';
import {
  formatPrice,
  parseGmp,
  getRegistrarMeta,
  formatIpoStatus,
  cn,
} from '../utils/format';

function IposSkeleton() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 sm:py-8 space-y-4">
      <div className="flex justify-between items-center py-3 sm:py-0">
        <Skeleton className="h-7 w-32" />
        <div className="flex gap-2">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-10 w-10 rounded-full" />
        </div>
      </div>
      <Skeleton className="md:hidden h-[118px] rounded-[24px]" />
      <div className="flex gap-2">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-40 rounded-[22px]" />
        ))}
      </div>
    </div>
  );
}

export const Ipos = () => {
  const [ipos, setIpos] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [filterTab, setFilterTab] = useState('all');
  const navigate = useNavigate();
  const { showToast } = useToast();

  const loadData = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    try {
      const [iposRes, dashRes] = await Promise.allSettled([
        apiClient.get('/ipos'),
        apiClient.get('/dashboard'),
      ]);
      if (iposRes.status === 'fulfilled') {
        setIpos(iposRes.value.data);
      } else {
        throw iposRes.reason;
      }
      if (dashRes.status === 'fulfilled') {
        setSummary(dashRes.value.data?.summary || null);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      showToast('Could not load IPO directory', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const appliedCount = ipos.filter((ipo) => (ipo.user_linked_members?.length || 0) > 0).length;
  const allottedCount = ipos.filter((ipo) => (ipo.user_allotted_count || 0) > 0).length;
  const upcomingCount = ipos.filter((ipo) => ipo.status === 'upcoming').length;
  const query = searchQuery.trim().toLowerCase();

  const filteredIpos = ipos.filter((ipo) => {
    const matchesSearch =
      !query ||
      ipo.short_name?.toLowerCase().includes(query) ||
      ipo.name?.toLowerCase().includes(query) ||
      ipo.registrar?.toLowerCase().includes(query);

    if (!matchesSearch) return false;

    if (filterTab === 'applied') {
      return (ipo.user_linked_members?.length || 0) > 0;
    }
    if (filterTab === 'allotted') {
      return (ipo.user_allotted_count || 0) > 0;
    }
    if (filterTab === 'upcoming') {
      return ipo.status === 'upcoming';
    }
    return true;
  });

  if (loading) {
    return <IposSkeleton />;
  }

  const tabs = [
    { id: 'all', label: 'All IPOs', count: ipos.length },
    { id: 'applied', label: 'Applied', count: appliedCount },
    { id: 'allotted', label: 'Allotted', count: allottedCount },
    { id: 'upcoming', label: 'Upcoming', count: upcomingCount },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 sm:py-8 space-y-4">
      <PageHeader
        leading={<BrandMark className="w-8 h-8 rounded-[10px] md:hidden" />}
        title="IPOs"
        subtitle={`${ipos.length} live issues • ${appliedCount} applied`}
        actions={
          <>
            <button
              type="button"
              onClick={() => loadData({ silent: true })}
              disabled={refreshing}
              className="h-10 w-10 inline-flex items-center justify-center rounded-full sm:rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-surface-dark text-slate-600 dark:text-slate-300 shadow-sm active:scale-95 transition-all disabled:opacity-50"
              aria-label="Refresh IPOs"
            >
              <RefreshCw className={cn('w-[17px] h-[17px]', refreshing && 'animate-spin')} />
            </button>
            <button
              type="button"
              onClick={() => {
                if (showSearch && searchQuery) setSearchQuery('');
                setShowSearch((prev) => !prev);
              }}
              className={cn(
                'h-10 w-10 inline-flex items-center justify-center rounded-full sm:rounded-xl border shadow-sm active:scale-95 transition-all',
                showSearch || searchQuery
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-surface-dark text-slate-600 dark:text-slate-300'
              )}
              aria-label="Toggle search"
            >
              {showSearch ? <X className="w-[18px] h-[18px]" /> : <Search className="w-[17px] h-[17px]" />}
            </button>
          </>
        }
      />

      {/* Mobile Compact Fintech Summary Card */}
      {summary && (
        <div className="md:hidden rounded-[24px] p-4 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 dark:from-blue-950/90 dark:via-slate-900 dark:to-indigo-950/90 text-white shadow-[0_10px_28px_-10px_rgba(15,23,42,0.4)] border border-slate-800/80 dark:border-blue-500/20 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-white/10 flex items-center justify-center text-emerald-400">
                <TrendingUp className="w-4 h-4" />
              </span>
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block leading-none">
                  Family Pulse
                </span>
                <span className="text-xs font-bold text-white mt-0.5 block tabular-nums">
                  {appliedCount} IPO{appliedCount === 1 ? '' : 's'} tracked
                </span>
              </div>
            </div>
            <Link
              to="/history"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-blue-100 active:scale-95 transition"
            >
              <span>History</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Link
              to="/history"
              className="rounded-2xl bg-emerald-500/15 border border-emerald-400/20 px-3 py-2.5 active:scale-95 transition"
            >
              <span className="block text-xl font-extrabold text-emerald-300 tabular-nums leading-none">
                {summary.allotted ?? 0}
              </span>
              <span className="block text-[10px] font-medium text-emerald-100/80 mt-1">
                Allotted
              </span>
            </Link>
            <Link
              to="/history"
              className="rounded-2xl bg-rose-500/15 border border-rose-400/20 px-3 py-2.5 active:scale-95 transition"
            >
              <span className="block text-xl font-extrabold text-rose-300 tabular-nums leading-none">
                {summary.not_allotted ?? 0}
              </span>
              <span className="block text-[10px] font-medium text-rose-100/80 mt-1">
                Missed
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setFilterTab('applied')}
              className="text-left rounded-2xl bg-white/10 border border-white/10 px-3 py-2.5 active:scale-95 transition"
            >
              <span className="block text-xl font-extrabold text-sky-300 tabular-nums leading-none">
                {summary.pending ?? 0}
              </span>
              <span className="block text-[10px] font-medium text-slate-200/80 mt-1">
                Pending
              </span>
            </button>
          </div>
        </div>
      )}

      {showSearch && (
        <div className="animate-fade-in">
          <Input
            autoFocus
            type="text"
            inputMode="search"
            icon={Search}
            placeholder="Search IPO, ticker, or registrar..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            rightElement={
              searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-full"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )
            }
          />
        </div>
      )}

      <Tabs items={tabs} value={filterTab} onChange={setFilterTab} variant="pills" />

      {filteredIpos.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileSpreadsheet}
            title={
              searchQuery
                ? 'No matching IPOs'
                : filterTab === 'applied'
                ? 'No applied IPOs yet'
                : filterTab === 'allotted'
                ? 'No allotted IPOs yet'
                : filterTab === 'upcoming'
                ? 'No upcoming IPOs right now'
                : 'No active IPOs'
            }
            description={
              searchQuery
                ? `No listings matched "${searchQuery}". Try another keyword.`
                : filterTab === 'applied'
                ? 'Tap any IPO to link the family PANs that applied.'
                : filterTab === 'allotted'
                ? 'Active IPOs where at least one family PAN won shares appear here. Check History for past wins.'
                : filterTab === 'upcoming'
                ? 'Newly announced issues auto-sync from registrars every 6 hours.'
                : 'Registrars auto-sync every 6 hours.'
            }
            action={
              filterTab === 'allotted' && !searchQuery ? (
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setFilterTab('all')}>
                    View All IPOs
                  </Button>
                  <Button variant="softBrand" size="sm" onClick={() => navigate('/history')}>
                    Open History
                  </Button>
                </div>
              ) : searchQuery || filterTab !== 'all' ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setFilterTab('all');
                  }}
                >
                  Reset filters
                </Button>
              ) : null
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredIpos.map((ipo, idx) => {
            const linkedCount = ipo.user_linked_members?.length || 0;
            const wonCount = ipo.user_allotted_count || 0;
            const reg = getRegistrarMeta(ipo.registrar);
            const gmp = parseGmp(ipo.gmp, ipo.gmp_percent);
            const dateLabel =
              ipo.open_date && ipo.close_date
                ? `${ipo.open_date} – ${ipo.close_date}`
                : ipo.allotment_date
                ? `Allotment ${ipo.allotment_date}`
                : 'Dates TBA';
            const subLabel =
              ipo.subscription && ipo.subscription !== '--'
                ? ipo.subscription
                : ipo.status === 'allotting'
                ? 'Live'
                : formatIpoStatus(ipo.status);

            return (
              <Card
                key={ipo.id}
                padding="sm"
                interactive
                role="link"
                tabIndex={0}
                onClick={() => navigate(`/ipos/${ipo.id}/status`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/ipos/${ipo.id}/status`);
                  }
                }}
                style={{ animationDelay: `${Math.min(idx * 25, 200)}ms` }}
                className="animate-fade-in-up group flex flex-col gap-3 rounded-[22px] sm:rounded-2xl active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-3 min-w-0">
                    <Avatar
                      name={ipo.short_name}
                      tone={reg.tone === 'warning' ? 'warning' : reg.tone === 'indigo' ? 'indigo' : 'brand'}
                      size="lg"
                      rounded="xl"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-[15px] tracking-tight truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          {ipo.short_name}
                        </h3>
                        <Badge tone={reg.tone} size="xs" mono uppercase>
                          {reg.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {ipo.name}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 tabular-nums">
                          {dateLabel}
                        </span>
                        {linkedCount > 0 && (
                          <Badge tone="brand" size="xs">
                            <Users className="w-3 h-3" /> {linkedCount} applied
                          </Badge>
                        )}
                        {wonCount > 0 && (
                          <Badge tone="success" size="xs">
                            {wonCount} allotted
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="w-7 h-7 rounded-full bg-slate-100 dark:bg-surface-subtle-dark flex items-center justify-center text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0 mt-0.5 transition-colors">
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </div>

                {/* Crisp Tinted Metric Strip */}
                <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-50/95 dark:bg-canvas-dark/75 border border-slate-100 dark:border-slate-800/70 px-3 py-2.5 text-xs tabular-nums">
                  <div className="min-w-0">
                    <span className="block text-[10px] text-slate-400 dark:text-slate-500 uppercase font-semibold tracking-wider">
                      Price Band
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-100 truncate block mt-0.5">
                      {formatPrice(ipo.price_range)}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-[10px] text-slate-400 dark:text-slate-500 uppercase font-semibold tracking-wider">
                      GMP
                    </span>
                    <span
                      className={cn(
                        'font-bold truncate block mt-0.5',
                        gmp.positive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      )}
                    >
                      {gmp.label}
                    </span>
                  </div>
                  <div className="min-w-0 text-right">
                    <span className="block text-[10px] text-slate-400 dark:text-slate-500 uppercase font-semibold tracking-wider">
                      Status
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-100 truncate block mt-0.5">
                      {subLabel}
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Ipos;
