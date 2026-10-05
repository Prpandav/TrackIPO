import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import { StatusBadge } from '../components/StatusBadge';
import { 
  CheckCircle2, XCircle, Clock, AlertTriangle, RefreshCw, 
  ExternalLink, Play, Loader2, Check 
} from 'lucide-react';

export const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkingIpoId, setCheckingIpoId] = useState(null);
  const [activeJob, setActiveJob] = useState(null);

  const fetchDashboard = async () => {
    try {
      const res = await apiClient.get('/dashboard');
      setData(res.data);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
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
    if (activeJob?.job_id) {
      interval = setInterval(async () => {
        try {
          const res = await apiClient.get(`/jobs/${activeJob.job_id}/status`);
          setActiveJob(res.data);
          if (res.data.status === 'completed' || res.data.status === 'failed') {
            clearInterval(interval);
            setCheckingIpoId(null);
            fetchDashboard(); // Refresh full dashboard
          }
        } catch (e) {
          console.error('Error polling job:', e);
          clearInterval(interval);
          setCheckingIpoId(null);
        }
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [activeJob?.job_id]);

  const handleCheckAll = async (ipoId) => {
    setCheckingIpoId(ipoId);
    try {
      const res = await apiClient.post(`/ipos/${ipoId}/check`);
      setActiveJob({ job_id: res.data.job_id, status: 'queued', total_pans: res.data.total_pans, checked_pans: 0 });
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to start allotment check.');
      setCheckingIpoId(null);
    }
  };

  const handleManualOverride = async (resultId, newStatus) => {
    try {
      await apiClient.patch(`/results/${resultId}`, { status: newStatus, lots_allotted: newStatus === 'allotted' ? 1 : 0 });
      fetchDashboard();
    } catch (err) {
      alert('Failed to update result');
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Welcome & Refresh */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Allotment Dashboard</h1>
          <p className="text-sm text-slate-500">Monitor family IPO applications and live allotment outcomes</p>
        </div>
        <button
          onClick={fetchDashboard}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg shadow-sm hover:bg-slate-50 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Allotted</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">{summary.allotted}</div>
          <span className="text-xs text-slate-400">Successful allotments</span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Not Allotted</span>
            <XCircle className="w-5 h-5 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-rose-600">{summary.not_allotted}</div>
          <span className="text-xs text-slate-400">Applications refunded</span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Pending</span>
            <Clock className="w-5 h-5 text-sky-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-sky-600">{summary.pending}</div>
          <span className="text-xs text-slate-400">Awaiting allotment</span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Manual Required</span>
            <AlertTriangle className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600">{summary.manual_required}</div>
          <span className="text-xs text-slate-400">Verification needed</span>
        </div>
      </div>

      {/* Active Check Job Banner */}
      {activeJob && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span className="text-sm font-semibold text-blue-900">
                Checking Allotment Status ({activeJob.checked_pans || 0} / {activeJob.total_pans || 0})
              </span>
            </div>
            <span className="text-xs text-blue-700 uppercase font-semibold">
              {activeJob.status}
            </span>
          </div>
          <div className="w-full bg-blue-200 rounded-full h-2 overflow-hidden">
            <div
              className="bg-blue-600 h-2 transition-all duration-300"
              style={{
                width: `${activeJob.total_pans ? Math.round(((activeJob.checked_pans || 0) / activeJob.total_pans) * 100) : 0}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Active / Allotting IPOs Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Current IPOs Ready for Check</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {active_ipos.length === 0 ? (
            <div className="col-span-full bg-white p-6 rounded-xl border border-slate-200 text-center text-slate-500 text-sm">
              No active IPOs found. Add IPOs or link family PANs in the directory.
            </div>
          ) : (
            active_ipos.map((ipo) => (
              <div key={ipo.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <h3 className="font-semibold text-slate-900 text-base">{ipo.short_name}</h3>
                    <span className="text-xs uppercase px-2 py-0.5 rounded bg-slate-100 font-medium text-slate-600">
                      {ipo.registrar}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{ipo.name}</p>
                  <div className="mt-3 text-xs text-slate-600 space-y-1">
                    <div>Allotment Date: <span className="font-medium text-slate-800">{ipo.allotment_date || 'TBA'}</span></div>
                    <div>Linked Family Members: <span className="font-semibold text-blue-600">{ipo.linked_members_count}</span></div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => handleCheckAll(ipo.id)}
                    disabled={checkingIpoId === ipo.id || ipo.linked_members_count === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm disabled:opacity-50 transition"
                  >
                    {checkingIpoId === ipo.id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Checking...
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" /> Check All PANs
                      </>
                    )}
                  </button>
                  <span className="text-xs text-slate-400 capitalize">{ipo.status}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Latest Results Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center">
          <h2 className="text-base font-bold text-slate-900">Latest Allotment Outcomes</h2>
          <span className="text-xs text-slate-500">Showing recent 10 records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase">
              <tr>
                <th className="px-6 py-3 text-left">Member</th>
                <th className="px-6 py-3 text-left">Masked PAN</th>
                <th className="px-6 py-3 text-left">IPO</th>
                <th className="px-6 py-3 text-left">Status</th>
                <th className="px-6 py-3 text-left">Lots</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {latest_results.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-slate-500 text-sm">
                    No allotment results recorded yet. Click "Check All PANs" above once IPOs are ready!
                  </td>
                </tr>
              ) : (
                latest_results.map((res) => (
                  <tr key={res.result_id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-3.5 font-medium text-slate-800">{res.member_name}</td>
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-600">{res.pan_masked}</td>
                    <td className="px-6 py-3.5 text-slate-700">{res.ipo_name}</td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={res.status} />
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 font-semibold">{res.lots_allotted ?? '-'}</td>
                    <td className="px-6 py-3.5 text-right space-x-2">
                      {res.status === 'manual_required' && (
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => handleManualOverride(res.result_id, 'allotted')}
                            className="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-xs font-medium hover:bg-emerald-100"
                            title="Mark Allotted"
                          >
                            Mark Allotted
                          </button>
                          <button
                            onClick={() => handleManualOverride(res.result_id, 'not_allotted')}
                            className="px-2 py-1 bg-rose-50 text-rose-700 border border-rose-200 rounded text-xs font-medium hover:bg-rose-100"
                            title="Mark Not Allotted"
                          >
                            Mark Not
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
      </div>
    </div>
  );
};
