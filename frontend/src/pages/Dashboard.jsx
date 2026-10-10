import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import { 
  CheckCircle2, XCircle, Clock, AlertTriangle, RefreshCw, 
  Play, Loader2, Award, ArrowUpRight, X
} from 'lucide-react';

export const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkingIpoId, setCheckingIpoId] = useState(null);
  const [activeJob, setActiveJob] = useState(null);
  const { showToast } = useToast();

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
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  const { summary, active_ipos, latest_results } = data || {
    summary: { total_checks: 0, allotted: 0, not_allotted: 0, pending: 0, manual_required: 0 },
    active_ipos: [],
    latest_results: [],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8">
      {/* Top Welcome & Refresh */}
      <div className="flex justify-between items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Allotment Dashboard</h1>
          <p className="text-xs sm:text-sm text-slate-500">Live outcomes across family PANs</p>
        </div>
        <button
          onClick={fetchDashboard}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl shadow-sm hover:bg-slate-50 active:scale-95 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">Refresh</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider">Allotted</span>
            <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
              <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl sm:text-3xl font-extrabold text-emerald-600 tracking-tight">{summary.allotted}</div>
            <span className="text-[10px] sm:text-xs text-slate-400">Shares allocated</span>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider">Not Allotted</span>
            <div className="p-1.5 bg-rose-50 text-rose-500 rounded-lg">
              <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl sm:text-3xl font-extrabold text-rose-600 tracking-tight">{summary.not_allotted}</div>
            <span className="text-[10px] sm:text-xs text-slate-400">Applications refunded</span>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider">Pending</span>
            <div className="p-1.5 bg-sky-50 text-sky-500 rounded-lg">
              <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl sm:text-3xl font-extrabold text-sky-600 tracking-tight">{summary.pending}</div>
            <span className="text-[10px] sm:text-xs text-slate-400">Awaiting allotment</span>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 uppercase tracking-wider">Manual</span>
            <div className="p-1.5 bg-amber-50 text-amber-500 rounded-lg">
              <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 tracking-tight">{summary.manual_required}</div>
            <span className="text-[10px] sm:text-xs text-slate-400">Action needed</span>
          </div>
        </div>
      </div>

      {/* Active Check Job Banner */}
      {activeJob && (
        <div
          className={`p-4 rounded-2xl border transition-all duration-300 space-y-2.5 ${
            activeJob.status === 'completed'
              ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
              : activeJob.status === 'failed'
              ? 'bg-rose-50/90 border-rose-200 text-rose-950'
              : 'bg-blue-50/90 border-blue-200 text-blue-950'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {activeJob.status === 'completed' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : activeJob.status === 'failed' ? (
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              ) : (
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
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
                    ? 'bg-emerald-100 text-emerald-800'
                    : activeJob.status === 'failed'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-blue-100 text-blue-700'
                }`}
              >
                {activeJob.status}
              </span>
              <button
                type="button"
                onClick={() => setActiveJob(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="w-full bg-slate-200/70 rounded-full h-2 overflow-hidden">
            <div
              className={`h-2 transition-all duration-300 rounded-full ${
                activeJob.status === 'completed'
                  ? 'bg-emerald-600'
                  : activeJob.status === 'failed'
                  ? 'bg-rose-500'
                  : 'bg-blue-600'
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
        <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">Active IPOs in Directory</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {active_ipos.length === 0 ? (
            <div className="col-span-full bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/80 text-center text-slate-500 text-xs sm:text-sm">
              No active IPOs found in directory. New IPOs auto-sync from registrars every 6 hours.
            </div>
          ) : (
            active_ipos.map((ipo) => (
              <div key={ipo.id} className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between gap-4 hover:shadow-md transition">
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base line-clamp-1">{ipo.short_name}</h3>
                    <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-slate-600 whitespace-nowrap">
                      {ipo.registrar}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-1">{ipo.name}</p>
                  
                  <div className="mt-3.5 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs text-slate-600">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Allotment Date</span>
                      <span className="font-medium text-slate-800">{ipo.allotment_date || 'TBA'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-semibold">Your Applicants</span>
                      <span className="font-bold text-blue-600">{ipo.linked_members_count} family</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => handleCheckAll(ipo.id, ipo.short_name)}
                    disabled={checkingIpoId === ipo.id || ipo.linked_members_count === 0}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 sm:py-2 px-3 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-semibold rounded-xl shadow-sm disabled:opacity-50 transition"
                  >
                    {checkingIpoId === ipo.id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Verifying live...
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" /> Check Allotment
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
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">Recent Allotment Outcomes</h2>
            <span className="text-[11px] text-slate-400">Latest checks across family PANs</span>
          </div>
        </div>

        {/* Desktop View: Full Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-sm">
            <thead className="bg-slate-50/70 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3 text-left">Member</th>
                <th className="px-6 py-3 text-left">Masked PAN</th>
                <th className="px-6 py-3 text-left">IPO</th>
                <th className="px-6 py-3 text-left">Status</th>
                <th className="px-6 py-3 text-left">Lots Allotted</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {latest_results.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-500 text-sm">
                    No results recorded yet. Click "Check Allotment" on any IPO to start!
                  </td>
                </tr>
              ) : (
                latest_results.map((res) => (
                  <tr key={res.result_id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-3.5 font-semibold text-slate-900">{res.member_name}</td>
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-600">{res.pan_masked}</td>
                    <td className="px-6 py-3.5 text-slate-700">{res.ipo_name}</td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={res.status} />
                    </td>
                    <td className="px-6 py-3.5 text-slate-700 font-bold">
                      {res.shares_allotted ? `${res.shares_allotted} shares` : (res.lots_allotted ? `${res.lots_allotted} lot` : '-')}
                    </td>
                    <td className="px-6 py-3.5 text-right space-x-2">
                      {res.status === 'manual_required' && (
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => handleManualOverride(res.result_id, 'allotted')}
                            className="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold hover:bg-emerald-100"
                          >
                            Allotted
                          </button>
                          <button
                            onClick={() => handleManualOverride(res.result_id, 'not_allotted')}
                            className="px-2 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold hover:bg-rose-100"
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
        <div className="md:hidden divide-y divide-slate-100">
          {latest_results.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-xs">
              No results recorded yet. Check your first IPO above!
            </div>
          ) : (
            latest_results.map((res) => (
              <div key={res.result_id} className="p-4 space-y-2.5">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-bold text-slate-900 text-sm">{res.member_name}</span>
                    <span className="text-xs text-slate-500 font-mono block mt-0.5">{res.pan_masked}</span>
                  </div>
                  <StatusBadge status={res.status} />
                </div>

                <div className="flex justify-between items-center text-xs text-slate-600 bg-slate-50/80 px-3 py-2 rounded-xl">
                  <span>{res.ipo_name}</span>
                  <span className="font-bold text-slate-800">
                    {res.shares_allotted ? `${res.shares_allotted} shares` : (res.lots_allotted ? `${res.lots_allotted} lot(s)` : '0 lots')}
                  </span>
                </div>

                {res.status === 'manual_required' && (
                  <div className="pt-1 flex gap-2">
                    <button
                      onClick={() => handleManualOverride(res.result_id, 'allotted')}
                      className="flex-1 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold text-center"
                    >
                      Mark Allotted
                    </button>
                    <button
                      onClick={() => handleManualOverride(res.result_id, 'not_allotted')}
                      className="flex-1 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold text-center"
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
