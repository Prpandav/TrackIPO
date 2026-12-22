import React, { useState, useEffect, useCallback } from 'react';
import {
  Download,
  ChevronLeft,
  ChevronRight,
  User,
  Inbox,
  Loader2,
} from 'lucide-react';
import apiClient from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../context/ToastContext';
import {
  PageHeader,
  Card,
  Tabs,
  Button,
  Badge,
  EmptyState,
  Skeleton,
} from '../components/ui';
import { formatAllotmentQty } from '../utils/format';

const STATUS_FILTERS = [
  { id: '', label: 'All' },
  { id: 'allotted', label: 'Allotted' },
  { id: 'not_allotted', label: 'Missed' },
  { id: 'manual_required', label: 'Manual' },
  { id: 'pending', label: 'Pending' },
];

export const History = () => {
  const [data, setData] = useState({ results: [], total: 0, page: 1, per_page: 20 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [downloading, setDownloading] = useState(false);
  const { showToast } = useToast();

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, per_page: 20 };
      if (statusFilter) params.status = statusFilter;
      const res = await apiClient.get('/dashboard/history', { params });
      setData(res.data);
    } catch (err) {
      console.error('Failed to load history:', err);
      showToast('Failed to load allotment history', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, showToast]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleExportCSV = async () => {
    setDownloading(true);
    try {
      const res = await apiClient.get('/dashboard/history/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'trackipo_history.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast('Allotment history CSV exported', 'success');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to export CSV', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const totalPages = Math.ceil(data.total / data.per_page) || 1;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 sm:py-8 space-y-4">
      <PageHeader
        title="History"
        subtitle={`${data.total} recorded ${data.total === 1 ? 'outcome' : 'outcomes'}`}
        actions={
          <>
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={downloading}
              className="sm:hidden h-10 px-3.5 rounded-full border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-surface-dark text-slate-700 dark:text-slate-200 shadow-sm text-xs font-bold inline-flex items-center gap-1.5 active:scale-95 transition-all disabled:opacity-50"
              aria-label="Export CSV"
            >
              {downloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>CSV</span>
            </button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCSV}
              loading={downloading}
              className="hidden sm:inline-flex"
            >
              {!downloading && <Download className="w-3.5 h-3.5" />}
              <span>Export CSV</span>
            </Button>
          </>
        }
      />

      {/* Thumb-friendly Horizontal Filter Chips */}
      <Tabs
        items={STATUS_FILTERS}
        value={statusFilter}
        onChange={(next) => {
          setStatusFilter(next);
          setPage(1);
        }}
        variant="pills"
      />

      <Card padding="none" className="overflow-hidden rounded-[22px] sm:rounded-2xl">
        {loading ? (
          <div className="p-4 sm:p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20 md:h-12 rounded-2xl md:rounded-xl" />
            ))}
          </div>
        ) : data.results.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No matching records"
            description={
              statusFilter
                ? 'Try switching to All to see past checks.'
                : 'Completed allotment checks appear here automatically.'
            }
            action={
              statusFilter ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setStatusFilter('');
                    setPage(1);
                  }}
                >
                  Show all statuses
                </Button>
              ) : null
            }
          />
        ) : (
          <>
            {/* Mobile Ledger Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
              {data.results.map((r) => (
                <div key={r.result_id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2.5">
                    <h3 className="font-bold text-slate-900 dark:text-white text-[15px] leading-snug">
                      {r.ipo_name}
                    </h3>
                    <StatusBadge status={r.status} size="sm" />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium truncate">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{r.member_name}</span>
                    </span>
                    <Badge tone="neutral" size="xs" mono>
                      {r.pan_masked}
                    </Badge>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/70 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                        {formatAllotmentQty(r, '0 lots')}
                      </span>
                      {r.check_method && (
                        <Badge tone="neutral" size="xs" mono uppercase>
                          {r.check_method}
                        </Badge>
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 tabular-nums">
                      {r.checked_at ? new Date(r.checked_at).toLocaleDateString() : '—'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                <thead className="bg-slate-50/80 dark:bg-canvas-dark/60 text-slate-500 dark:text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3 text-left">IPO Name</th>
                    <th className="px-6 py-3 text-left">Member</th>
                    <th className="px-6 py-3 text-left">Masked PAN</th>
                    <th className="px-6 py-3 text-left">Status</th>
                    <th className="px-6 py-3 text-left">Allocation</th>
                    <th className="px-6 py-3 text-left">Method</th>
                    <th className="px-6 py-3 text-right">Checked At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {data.results.map((r) => (
                    <tr
                      key={r.result_id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors"
                    >
                      <td className="px-6 py-3.5 font-semibold text-slate-900 dark:text-white">
                        {r.ipo_name}
                      </td>
                      <td className="px-6 py-3.5 text-slate-700 dark:text-slate-300">
                        {r.member_name}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                        {r.pan_masked}
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge status={r.status} size="sm" />
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        {formatAllotmentQty(r)}
                      </td>
                      <td className="px-6 py-3.5">
                        {r.check_method ? (
                          <Badge tone="neutral" size="xs" mono uppercase>
                            {r.check_method}
                          </Badge>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-right text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {r.checked_at ? new Date(r.checked_at).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Pagination */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="tabular-nums">
            <strong className="text-slate-800 dark:text-slate-200">{data.results.length}</strong> of{' '}
            <strong className="text-slate-800 dark:text-slate-200">{data.total}</strong>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Prev</span>
            </Button>
            <span className="font-bold px-2 text-slate-800 dark:text-slate-200 tabular-nums">
              {page} / {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              aria-label="Next page"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default History;
