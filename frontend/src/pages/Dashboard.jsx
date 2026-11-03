import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import { 
  CheckCircle2, XCircle, Clock, AlertTriangle, RefreshCw, 
  Play, Loader2, Award, ArrowUpRight, X, ChevronRight
} from 'lucide-react';

export const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkingIpoId, setCheckingIpoId] = useState(null);
  const [activeJob, setActiveJob] = useState(null);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const fetchDashboard = async () => {
    try {
      const res = await apiClient.get('/dashboard');
      setData(res.data);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      showToast('Could not refresh dashboard data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  // Poll job status if a check job is active
  useEffect(() => {
    let interval = null;
    let autoDismissTimer = null;

    if (activeJob?.job_id && activeJob.status !== 'completed' && activeJob.status !== 'failed') {
      interval = setInterval(async () => {
        try {
          const res = await apiClient.get(`/jobs/${activeJob.job_id}/status`);
          setActiveJob(res.data);
          if (res.data.status === 'completed' || res.data.status === 'failed') {
            clearInterval(interval);
            setCheckingIpoId(null);
            fetchDashboard();
            if (res.data.status === 'completed') {
              if (res.data.allotted_count > 0) {
                showToast(`🎉 Congratulations! ${res.data.allotted_count} application(s) ALLOTTED!`, 'success');
              } else {
                showToast('Allotment verification complete.', 'info');
              }
            } else if (res.data.status === 'failed') {
              showToast('Verification failed. Registrar portal may be busy.', 'error');
            }

            // Auto-dismiss the banner after 3 seconds so user doesn't have to reload or switch pages
            autoDismissTimer = setTimeout(() => {
              setActiveJob(null);
            }, 3000);
          }
        } catch (e) {
          console.error('Error polling job:', e);
          clearInterval(interval);
          setCheckingIpoId(null);
          autoDismissTimer = setTimeout(() => {
            setActiveJob(null);
          }, 2000);
        }
      }, 2500);
    }

    return () => {
      if (interval) clearInterval(interval);
      if (autoDismissTimer) clearTimeout(autoDismissTimer);
    };
  }, [activeJob?.job_id, activeJob?.status]);

  const handleCheckAll = async (ipoId, ipoName) => {
    setCheckingIpoId(ipoId);
    try {
      const res = await apiClient.post(`/ipos/${ipoId}/check`);
      setActiveJob({ job_id: res.data.job_id, status: 'queued', total_pans: res.data.total_pans, checked_pans: 0 });
      showToast(`Initiated live check for ${ipoName}`, 'info');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to start allotment check.', 'error');
      setCheckingIpoId(null);
    }
  };

  const handleManualOverride = async (resultId, newStatus) => {
    try {
      await apiClient.patch(`/results/${resultId}`, { status: newStatus, lots_allotted: newStatus === 'allotted' ? 1 : 0 });
      showToast(`Marked as ${newStatus === 'allotted' ? 'Allotted' : 'Not Allotted'}`, 'success');
      fetchDashboard();
    } catch (err) {
      showToast('Failed to update result', 'error');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400" />
      </div>
    );
  }

  const { summary, active_ipos, latest_results } = data || {
    summary: { total_checks: 0, allotted: 0, not_allotted: 0, pending: 0, manual_required: 0 },
    active_ipos: [],
    latest_results: [],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8 pb-28 md:pb-12">
      {/* Top Welcome & Refresh */}
      <div className="flex justify-between items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Allotment Dashboard</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Live outcomes across family PANs</p>
        </div>
        <button
          onClick={fetchDashboard}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">Refresh</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-slate-900/90 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Allotted</span>
            <div className="p-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 tracking-tight">{summary.allotted}</div>
            <span className="text-[10px] sm:text-xs text-slate-400">Shares allocated</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900/90 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Not Allotted</span>
            <div className="p-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-500 dark:text-rose-400 rounded-lg">
              <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl sm:text-3xl font-extrabold text-rose-600 dark:text-rose-400 tracking-tight">{summary.not_allotted}</div>
            <span className="text-[10px] sm:text-xs text-slate-400">Applications refunded</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900/90 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Pending</span>
            <div className="p-1.5 bg-sky-50 dark:bg-sky-950/40 text-sky-500 dark:text-sky-400 rounded-lg">
              <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl sm:text-3xl font-extrabold text-sky-600 dark:text-sky-400 tracking-tight">{summary.pending}</div>
            <span className="text-[10px] sm:text-xs text-slate-400">Awaiting allotment</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900/90 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Manual</span>
            <div className="p-1.5 bg-amber-50 dark:bg-amber-950/40 text-amber-500 dark:text-amber-400 rounded-lg">
              <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 dark:text-amber-400 tracking-tight">{summary.manual_required}</div>
            <span className="text-[10px] sm:text-xs text-slate-400">Action needed</span>
          </div>
        </div>
      </div>

      {/* Active Check Job Banner */}
      {activeJob && (
        <div
          className={`p-4 rounded-2xl border transition-all duration-300 space-y-2.5 ${
            activeJob.status === 'completed'
              ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
              : activeJob.status === 'failed'
              ? 'bg-rose-50/90 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-100'
              : 'bg-blue-50/90 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-950 dark:text-blue-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {activeJob.status === 'completed' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              ) : activeJob.status === 'failed' ? (
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              ) : (
                <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
              )}
              <span className="text-xs sm:text-sm font-semibold">
                {activeJob.status === 'completed'
                  ? `Live Check Complete (${activeJob.checked_pans || 0} / ${activeJob.total_pans || 0} Verified)`
                  : activeJob.status === 'failed'
                  ? 'Verification Incomplete (Registrar Busy)'
                  : `Live Registrar Check (${activeJob.checked_pans || 0} / ${activeJob.total_pans || 0})`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] sm:text-xs uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
                  activeJob.status === 'completed'
                    ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200'
                    : activeJob.status === 'failed'
                    ? 'bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200'
                    : 'bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-200'
                }`}
              >
                {activeJob.status}
              </span>
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="w-full bg-slate-200/70 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
            <div
              className={`h-2 transition-all duration-300 rounded-full ${
                activeJob.status === 'completed'
                  ? 'bg-emerald-600 dark:bg-emerald-400'
                  : activeJob.status === 'failed'
                  ? 'bg-rose-500 dark:bg-rose-400'
                  : 'bg-blue-600 dark:bg-blue-400'
              }`}
              style={{
                width: `${
                  activeJob.status === 'completed'
                    ? 100
                    : activeJob.total_pans
                    ? Math.round(((activeJob.checked_pans || 0) / activeJob.total_pans) * 100)
                    : 15
                }%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Active / Allotting IPOs Section */}
      <div className="space-y-3.5">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">Active IPOs in Directory</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {active_ipos.length === 0 ? (
            <div className="col-span-full bg-white dark:bg-slate-900/90 p-6 sm:p-8 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-center text-slate-500 dark:text-slate-400 text-xs sm:text-sm">
              No active IPOs found in directory. New IPOs auto-sync from registrars every 6 hours.
            </div>
          ) : (
            active_ipos.map((ipo) => (
              <div key={ipo.id} className="bg-white dark:bg-slate-900/90 p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-4 hover:shadow-md transition">
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <Link to={`/ipos/${ipo.id}/status`} className="font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 text-sm sm:text-base line-clamp-1 transition-colors">
                      {ipo.short_name}
                    </Link>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap border border-slate-200 dark:border-slate-700">
                      {ipo.registrar}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">{ipo.name}</p>
                  
                  <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Allotment Date</span>
                      <span className="font-medium text-slate-800 dark:text-slate-200">{ipo.allotment_date || 'TBA'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Your Applicants</span>
                      <span className="font-bold text-blue-600 dark:text-blue-400">{ipo.linked_members_count} family</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex gap-2">
                  <Link
                    to={`/ipos/${ipo.id}/status`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl transition"
                  >
                    View Status
                  </Link>
                  <button
                    onClick={() => handleCheckAll(ipo.id, ipo.short_name)}
                    disabled={checkingIpoId === ipo.id || ipo.linked_members_count === 0}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-semibold rounded-xl shadow-sm disabled:opacity-50 transition"
                  >
                    {checkingIpoId === ipo.id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Live...
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" /> Check All
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Latest Results Section */}
      <div className="bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">Recent Allotment Outcomes</h2>
            <span className="text-[11px] text-slate-400">Latest checks across family PANs</span>
          </div>
        </div>

        {/* Desktop View: Full Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            <thead className="bg-slate-50/70 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3 text-left">Member</th>
                <th className="px-6 py-3 text-left">Masked PAN</th>
                <th className="px-6 py-3 text-left">IPO</th>
                <th className="px-6 py-3 text-left">Status</th>
                <th className="px-6 py-3 text-left">Lots Allotted</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {latest_results.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-500 dark:text-slate-400 text-sm">
                    No results recorded yet. Click "Check Allotment" on any IPO to start!
                  </td>
                </tr>
              ) : (
                latest_results.map((res) => (
                  <tr key={res.result_id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-6 py-3.5 font-semibold text-slate-900 dark:text-slate-100">{res.member_name}</td>
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-400">{res.pan_masked}</td>
                    <td className="px-6 py-3.5 text-slate-700 dark:text-slate-300">{res.ipo_name}</td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={res.status} />
                    </td>
                    <td className="px-6 py-3.5 text-slate-700 dark:text-slate-300 font-bold">
                      {res.shares_allotted ? `${res.shares_allotted} shares` : (res.lots_allotted ? `${res.lots_allotted} lot` : '-')}
                    </td>
                    <td className="px-6 py-3.5 text-right space-x-2">
                      {res.status === 'manual_required' && (
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => handleManualOverride(res.result_id, 'allotted')}
                            className="px-2 py-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition"
                          >
                            Allotted
                          </button>
                          <button
                            onClick={() => handleManualOverride(res.result_id, 'not_allotted')}
                            className="px-2 py-1 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-lg text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/60 transition"
                          >
                            Not Allotted
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile View: Vertical Cards */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {latest_results.length === 0 ? (
            <div className="p-6 text-center text-slate-500 dark:text-slate-400 text-xs">
              No results recorded yet. Check your first IPO above!
            </div>
          ) : (
            latest_results.map((res) => (
              <div key={res.result_id} className="p-4 space-y-2.5">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white text-sm">{res.member_name}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono block mt-0.5">{res.pan_masked}</span>
                  </div>
                  <StatusBadge status={res.status} />
                </div>

                <div className="flex justify-between items-center text-xs text-slate-600 dark:text-slate-300 bg-slate-50/80 dark:bg-slate-800/60 px-3 py-2 rounded-xl">
                  <span>{res.ipo_name}</span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {res.shares_allotted ? `${res.shares_allotted} shares` : (res.lots_allotted ? `${res.lots_allotted} lot(s)` : '0 lots')}
                  </span>
                </div>

                {res.status === 'manual_required' && (
                  <div className="pt-1 flex gap-2">
                    <button
                      onClick={() => handleManualOverride(res.result_id, 'allotted')}
                      className="flex-1 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs font-semibold text-center transition"
                    >
                      Mark Allotted
                    </button>
                    <button
                      onClick={() => handleManualOverride(res.result_id, 'not_allotted')}
                      className="flex-1 py-1.5 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-lg text-xs font-semibold text-center transition"
                    >
                      Mark Not Allotted
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
