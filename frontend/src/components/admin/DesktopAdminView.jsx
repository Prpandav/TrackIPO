import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Plus,
  Play,
  RefreshCw,
  Users,
  Layers,
  FileSpreadsheet,
  Activity,
  Search,
  X,
  Pencil,
  Trash2,
  ExternalLink,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';
import { Card, Badge, Avatar, Button, buttonClasses, Input, Select, EmptyState } from '../ui';
import {
  getRegistrarMeta,
  formatIpoStatus,
  formatPrice,
  parseGmp,
  cn,
} from '../../utils/format';

const STATUS_BADGE_TONE = {
  upcoming: 'info',
  open: 'success',
  closed: 'neutral',
  allotting: 'warning',
  allotted: 'success',
  listed: 'brand',
};

const RESULT_BAR_CONFIG = [
  { key: 'allotted', label: 'Allotted', color: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-500' },
  { key: 'not_allotted', label: 'Not Allotted', color: 'bg-rose-500', text: 'text-rose-700 dark:text-rose-300', dot: 'bg-rose-500' },
  { key: 'pending', label: 'Pending', color: 'bg-sky-500', text: 'text-sky-700 dark:text-sky-300', dot: 'bg-sky-500' },
  { key: 'manual_required', label: 'Manual Check', color: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-300', dot: 'bg-amber-500' },
  { key: 'failed', label: 'Failed', color: 'bg-red-600', text: 'text-red-700 dark:text-red-300', dot: 'bg-red-600' },
];

const REGISTRAR_OPTIONS = [
  { id: 'all', label: 'All Registrars' },
  { id: 'kfintech', label: 'KFintech', barColor: 'bg-blue-500' },
  { id: 'linkintime', label: 'Link Intime', barColor: 'bg-indigo-500' },
  { id: 'bigshare', label: 'Bigshare', barColor: 'bg-amber-500' },
  { id: 'cameo', label: 'Cameo', barColor: 'bg-emerald-500' },
];

const IPO_STATUSES = ['upcoming', 'open', 'closed', 'allotting', 'allotted', 'listed'];

export function DesktopAdminView({
  stats,
  ipos,
  refreshing,
  triggeringId,
  onRefresh,
  onOpenCreate,
  onOpenEdit,
  onDeleteRequest,
  onTriggerSweep,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [registrarFilter, setRegistrarFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const breakdown = stats?.results_breakdown || {};
  const totalChecks = useMemo(
    () => Object.values(breakdown).reduce((sum, count) => sum + Number(count || 0), 0),
    [breakdown]
  );

  const allottedCount = Number(breakdown.allotted || 0);
  const resolvedCount = allottedCount + Number(breakdown.not_allotted || 0);
  const allotmentRate = resolvedCount > 0 ? Math.round((allottedCount / resolvedCount) * 100) : 0;

  const registrarCounts = useMemo(() => {
    const counts = { kfintech: 0, linkintime: 0, bigshare: 0, cameo: 0 };
    ipos.forEach((ipo) => {
      const key = String(ipo.registrar || '').toLowerCase();
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [ipos]);

  const activeAllottingCount = useMemo(
    () => ipos.filter((i) => i.status === 'allotting' || i.status === 'open').length,
    [ipos]
  );

  const filteredIpos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ipos.filter((ipo) => {
      const matchesQuery =
        !q ||
        ipo.short_name?.toLowerCase().includes(q) ||
        ipo.name?.toLowerCase().includes(q) ||
        ipo.registrar?.toLowerCase().includes(q);
      const matchesRegistrar =
        registrarFilter === 'all' || String(ipo.registrar || '').toLowerCase() === registrarFilter;
      const matchesStatus =
        statusFilter === 'all' || String(ipo.status || '').toLowerCase() === statusFilter;
      return matchesQuery && matchesRegistrar && matchesStatus;
    });
  }, [ipos, searchQuery, registrarFilter, statusFilter]);

  const hasFilters = Boolean(searchQuery.trim()) || registrarFilter !== 'all' || statusFilter !== 'all';

  return (
    <div className="hidden md:block w-full max-w-[1600px] mx-auto px-6 lg:px-8 py-7 space-y-6">
      {/* Desktop Command Header */}
      <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-500/20 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Admin Operations Console
              </h1>
              <Badge tone="purple" size="xs" mono uppercase>
                Control Plane
              </Badge>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/20 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Auto-sync active
              </span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Manage master IPO listings, monitor allotment health, and dispatch global registrar sweeps.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button variant="secondary" size="md" onClick={onRefresh} disabled={refreshing}>
            <RefreshCw className={cn('w-4 h-4', refreshing && 'animate-spin')} />
            <span>Refresh</span>
          </Button>
          <Link to="/ipos" className={buttonClasses({ variant: 'secondary', size: 'md' })}>
            <span>Public Directory</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
          <Button variant="gradient" size="md" onClick={onOpenCreate}>
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Master IPO</span>
          </Button>
        </div>
      </div>

      {/* Executive KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Registered Users
            </span>
            <span className="p-2 rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
              {stats?.total_users ?? 0}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Active investor accounts
            </p>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Stored Family PANs
            </span>
            <span className="p-2 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-blue-600 dark:text-blue-400 tracking-tight tabular-nums">
              {stats?.total_members ?? 0}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {stats?.total_users
                ? `~${(stats.total_members / stats.total_users).toFixed(1)} PANs per account`
                : 'Fernet encrypted vault'}
            </p>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Master IPO Catalog
            </span>
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <FileSpreadsheet className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400 tracking-tight tabular-nums">
              {stats?.total_ipos ?? ipos.length}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {activeAllottingCount} open / allotting right now
            </p>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Allotment Checks
            </span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <Activity className="w-4 h-4" />
            </span>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums">
              {totalChecks}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>{allotmentRate}% allotment hit rate</span>
            </p>
          </div>
        </Card>
      </div>

      {/* Analytics Row: Results Breakdown + Registrar Coverage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                Allotment Results Breakdown
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Aggregate status distribution across all user checks
              </p>
            </div>
            <Badge tone="neutral" size="xs" mono>
              {totalChecks} total
            </Badge>
          </div>

          {totalChecks === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50/80 dark:bg-canvas-dark/60 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
              No allotment check records recorded yet.
            </div>
          ) : (
            <>
              <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
                {RESULT_BAR_CONFIG.map((cfg) => {
                  const count = Number(breakdown[cfg.key] || 0);
                  if (!count) return null;
                  const pct = (count / totalChecks) * 100;
                  return (
                    <div
                      key={cfg.key}
                      style={{ width: `${pct}%` }}
                      title={`${cfg.label}: ${count} (${Math.round(pct)}%)`}
                      className={cn(cfg.color, 'h-full transition-all duration-300')}
                    />
                  );
                })}
              </div>

              <div className="grid grid-cols-2 xl:grid-cols-5 gap-2.5">
                {RESULT_BAR_CONFIG.map((cfg) => {
                  const count = Number(breakdown[cfg.key] || 0);
                  const pct = totalChecks > 0 ? Math.round((count / totalChecks) * 100) : 0;
                  return (
                    <div
                      key={cfg.key}
                      className="rounded-xl bg-slate-50/90 dark:bg-canvas-dark/70 border border-slate-100 dark:border-slate-800/80 px-3 py-2.5"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        <span className={cn('w-2 h-2 rounded-full shrink-0', cfg.dot)} />
                        <span className="truncate">{cfg.label}</span>
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between gap-1 tabular-nums">
                        <span className={cn('text-lg font-extrabold leading-none', cfg.text)}>
                          {count}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                Registrar Coverage
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Click any registrar to filter the table below
              </p>
            </div>
            {registrarFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setRegistrarFilter('all')}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          <div className="space-y-3">
            {REGISTRAR_OPTIONS.slice(1).map((reg) => {
              const count = registrarCounts[reg.id] || 0;
              const pct = ipos.length > 0 ? Math.round((count / ipos.length) * 100) : 0;
              const selected = registrarFilter === reg.id;
              return (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => setRegistrarFilter(selected ? 'all' : reg.id)}
                  className={cn(
                    'w-full text-left rounded-xl px-3 py-2 transition-all border',
                    selected
                      ? 'bg-blue-50/70 border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/30'
                      : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  )}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {reg.label}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {count} IPO{count === 1 ? '' : 's'} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={cn('h-full rounded-full transition-all duration-300', reg.barColor)}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Full-Width Master IPO Data Table */}
      <Card padding="none" className="overflow-hidden">
        {/* Table Toolbar */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 dark:bg-canvas-dark/30">
          <div className="flex items-center gap-3 flex-wrap flex-1 min-w-0">
            <div className="w-72">
              <Input
                type="text"
                icon={Search}
                placeholder="Search IPO ticker, name, registrar..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                rightElement={
                  searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )
                }
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {REGISTRAR_OPTIONS.map((opt) => {
                const active = registrarFilter === opt.id;
                const count = opt.id === 'all' ? ipos.length : registrarCounts[opt.id] || 0;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRegistrarFilter(opt.id)}
                    className={cn(
                      'h-8 px-3 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5',
                      active
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-500'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-surface-dark dark:text-slate-300 dark:border-slate-700/80 dark:hover:bg-slate-800'
                    )}
                  >
                    <span>{opt.id === 'all' ? 'All' : opt.label}</span>
                    <span
                      className={cn(
                        'text-[10px] font-mono tabular-nums',
                        active ? 'text-white/80' : 'text-slate-400 dark:text-slate-500'
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="w-40">
              <Select
                aria-label="Filter by IPO status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs h-9"
              >
                <option value="all">All Statuses</option>
                {IPO_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {formatIpoStatus(st)}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setRegistrarFilter('all');
                  setStatusFilter('all');
                }}
                className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Clear filters
              </button>
            )}
            <span>
              Showing <strong className="text-slate-800 dark:text-slate-200">{filteredIpos.length}</strong> of{' '}
              <strong className="text-slate-800 dark:text-slate-200">{ipos.length}</strong> IPOs
            </span>
          </div>
        </div>

        {/* Table */}
        {filteredIpos.length === 0 ? (
          <EmptyState
            icon={FileSpreadsheet}
            title={hasFilters ? 'No IPOs match your filters' : 'No master IPOs registered'}
            description={
              hasFilters
                ? 'Adjust your search or clear registrar/status filters to see all listings.'
                : 'Add an IPO manually to register it into the global allotment sync engine.'
            }
            action={
              hasFilters ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    setRegistrarFilter('all');
                    setStatusFilter('all');
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Button variant="gradient" size="sm" onClick={onOpenCreate}>
                  <Plus className="w-4 h-4" />
                  <span>Add Master IPO</span>
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto max-h-[68vh] overflow-y-auto">
            <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-canvas-dark/95 backdrop-blur-md text-slate-500 dark:text-slate-400 text-[11px] font-semibold uppercase tracking-wider border-b border-slate-200/70 dark:border-slate-800">
                <tr>
                  <th className="px-5 py-3 text-left">IPO</th>
                  <th className="px-4 py-3 text-left">Registrar</th>
                  <th className="px-4 py-3 text-left">Issue Window</th>
                  <th className="px-4 py-3 text-left">Allotment / Listing</th>
                  <th className="px-4 py-3 text-left">Price Band / GMP</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 bg-white dark:bg-surface-dark">
                {filteredIpos.map((ipo) => {
                  const reg = getRegistrarMeta(ipo.registrar);
                  const gmp = parseGmp(ipo.gmp, ipo.gmp_percent);
                  const isTriggering = triggeringId === ipo.id;
                  const statusTone = STATUS_BADGE_TONE[String(ipo.status || '').toLowerCase()] || 'neutral';

                  return (
                    <tr
                      key={ipo.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors group"
                    >
                      <td className="px-5 py-3.5 max-w-[320px]">
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar
                            name={ipo.short_name}
                            tone={reg.tone === 'warning' ? 'warning' : reg.tone === 'indigo' ? 'indigo' : 'brand'}
                            size="md"
                            rounded="xl"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Link
                                to={`/ipos/${ipo.id}/status`}
                                className="font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 truncate transition-colors"
                              >
                                {ipo.short_name}
                              </Link>
                              {ipo.registrar_url && /^https?:\/\//i.test(ipo.registrar_url) && (
                                <a
                                  href={ipo.registrar_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 shrink-0"
                                  title="Open registrar URL"
                                  aria-label={`Open registrar portal for ${ipo.short_name}`}
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {ipo.name}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Badge tone={reg.tone} size="xs" mono uppercase>
                          {reg.label}
                        </Badge>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {ipo.open_date || ipo.close_date ? (
                          <span>
                            {ipo.open_date || 'TBA'} <span className="text-slate-400">→</span> {ipo.close_date || 'TBA'}
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">TBA</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap tabular-nums">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {ipo.allotment_date || 'TBA'}
                        </div>
                        {ipo.listing_date && (
                          <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                            Lists {ipo.listing_date}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap tabular-nums">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {formatPrice(ipo.price_range)}
                        </div>
                        <div
                          className={cn(
                            'text-[11px] font-bold mt-0.5',
                            gmp.positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'
                          )}
                        >
                          GMP: {gmp.label}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Badge tone={statusTone} size="xs" uppercase>
                          {formatIpoStatus(ipo.status)}
                        </Badge>
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="softIndigo"
                            size="xs"
                            loading={isTriggering}
                            onClick={() => onTriggerSweep(ipo.id, ipo.short_name)}
                          >
                            {!isTriggering && <Play className="w-3 h-3 fill-current" />}
                            <span>Sweep</span>
                          </Button>
                          <button
                            type="button"
                            onClick={() => onOpenEdit(ipo)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:text-blue-400 dark:hover:bg-blue-500/15 transition-colors"
                            title={`Edit ${ipo.short_name}`}
                            aria-label={`Edit ${ipo.short_name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRequest(ipo)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/15 transition-colors"
                            title={`Deactivate ${ipo.short_name}`}
                            aria-label={`Deactivate ${ipo.short_name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export default DesktopAdminView;
