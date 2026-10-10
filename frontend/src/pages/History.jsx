import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { Download, Filter, Loader2, ChevronLeft, ChevronRight, FileSpreadsheet, Calendar, User, Hash } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export const History = () => {
  const [data, setData] = useState({ results: [], total: 0, page: 1, per_page: 20 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [downloading, setDownloading] = useState(false);
  const { showToast } = useToast();

  const fetchHistory = async () => {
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
  };

  useEffect(() => {
    fetchHistory();
  }, [page, statusFilter]);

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
      showToast('Allotment history CSV exported', 'success');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to export CSV', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const totalPages = Math.ceil(data.total / data.per_page) || 1;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 pb-24 md:pb-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Historical Records</h1>
          <p className="text-xs sm:text-sm text-slate-500">Permanent audit trail of all previous allotment outcomes across family PANs</p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="flex-1 sm:flex-initial">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full text-xs font-medium bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-700 outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
            >
              <option value="">All Statuses</option>
              <option value="allotted">Allotted Only</option>
              <option value="not_allotted">Not Allotted Only</option>
              <option value="manual_required">Manual Required</option>
              <option value="pending">Pending</option>
            </select>
          </div>

          <button
            onClick={handleExportCSV}
            disabled={downloading}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 shadow-sm transition disabled:opacity-50 whitespace-nowrap"
          >
            {downloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Export CSV
          </button>
        </div>
      </div>

      {/* History Records Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : (
          <>
            {/* Mobile Card View (< md) */}
            <div className="block md:hidden divide-y divide-slate-100">
              {data.results.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-sm">
                  No matching records found.
                </div>
              ) : (
                data.results.map((r) => (
                  <div key={r.result_id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-slate-900 text-sm leading-tight">{r.ipo_name}</div>
                      <StatusBadge status={r.status} />
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-medium text-slate-800 truncate">{r.member_name}</span>
                      </div>
                      <div className="flex items-center justify-end gap-1.5">
                        <span className="font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-medium">
                          {r.pan_masked}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-50 pt-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800">
                          {r.shares_allotted ? `${r.shares_allotted} shares` : (r.lots_allotted ? `${r.lots_allotted} lot` : '0 lots')}
                        </span>
                        {r.check_method && (
                          <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">
                            {r.check_method}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {r.checked_at ? new Date(r.checked_at).toLocaleDateString() : '-'}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table View (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase">
                  <tr>
                    <th className="px-6 py-3 text-left">IPO Name</th>
                    <th className="px-6 py-3 text-left">Member</th>
                    <th className="px-6 py-3 text-left">Masked PAN</th>
                    <th className="px-6 py-3 text-left">Status</th>
                    <th className="px-6 py-3 text-left">Lots / Shares</th>
                    <th className="px-6 py-3 text-left">Check Method</th>
                    <th className="px-6 py-3 text-right">Checked Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.results.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="px-6 py-12 text-center text-slate-500 text-sm">
                        No matching records found.
                      </td>
                    </tr>
                  ) : (
                    data.results.map((r) => (
                      <tr key={r.result_id} className="hover:bg-slate-50/50">
                        <td className="px-6 py-3.5 font-medium text-slate-900">{r.ipo_name}</td>
                        <td className="px-6 py-3.5 text-slate-700">{r.member_name}</td>
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-600">{r.pan_masked}</td>
                        <td className="px-6 py-3.5">
                          <StatusBadge status={r.status} />
                        </td>
                        <td className="px-6 py-3.5 font-semibold text-slate-800">
                          {r.shares_allotted ? `${r.shares_allotted} shares` : (r.lots_allotted ? `${r.lots_allotted} lot` : '-')}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-500 uppercase font-mono">{r.check_method || '-'}</td>
                        <td className="px-6 py-3.5 text-right text-xs text-slate-500">
                          {r.checked_at ? new Date(r.checked_at).toLocaleString() : '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Pagination controls */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <div>
            Showing <strong>{data.results.length}</strong> of <strong>{data.total}</strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="p-1.5 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-40 transition"
              aria-label="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-semibold px-1">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="p-1.5 border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-40 transition"
              aria-label="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
