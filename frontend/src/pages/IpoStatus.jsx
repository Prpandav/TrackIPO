import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { Confetti } from '../components/Confetti';
import { 
  ArrowLeft, RefreshCw, CheckCircle2, XCircle, Clock, 
  Loader2, Users, ShieldCheck, Check, Search, Calendar, ChevronRight,
  Sun, Moon, Sparkles
} from 'lucide-react';

export const IpoStatus = () => {
  const { id: ipoId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { theme, toggleTheme } = useTheme();

  const [data, setData] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('status'); // 'status' | 'applicants'
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [savingApplicants, setSavingApplicants] = useState(false);
  const [checking, setChecking] = useState(false);
  const [activeJob, setActiveJob] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showConfetti, setShowConfetti] = useState(false);

  const loadIpoResults = async () => {
    try {
      const [res, membersRes] = await Promise.all([
        apiClient.get(`/ipos/${ipoId}/results`),
        apiClient.get('/members'),
      ]);
      setData(res.data);
      setMembers(membersRes.data);
      const linkedIds = res.data.results.map((r) => String(r.member_id));
      setSelectedMemberIds(linkedIds);
    } catch (err) {
      console.error('Failed to load IPO details:', err);
      showToast('Could not load IPO allotment data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIpoResults();
  }, [ipoId]);

  // Poll job status if check is running
  useEffect(() => {
    let interval = null;
    if (activeJob?.job_id && activeJob.status !== 'completed' && activeJob.status !== 'failed') {
      interval = setInterval(async () => {
        try {
          const res = await apiClient.get(`/jobs/${activeJob.job_id}/status`);
          setActiveJob(res.data);
          if (res.data.status === 'completed' || res.data.status === 'failed') {
            clearInterval(interval);
            setChecking(false);
            loadIpoResults();
            if (res.data.status === 'completed') {
              if (res.data.allotted_count > 0) {
                setShowConfetti(true);
                showToast(`🎉 Congratulations! ${res.data.allotted_count} application(s) ALLOTTED!`, 'success');
              } else {
                showToast('Verification complete. No allotments found.', 'info');
              }
            } else {
              showToast('Verification failed. Registrar portal may be busy.', 'error');
            }
          }
        } catch (e) {
          console.error('Error polling job:', e);
          clearInterval(interval);
          setChecking(false);
        }
      }, 2500);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeJob?.job_id, activeJob?.status]);

  const handleTriggerCheck = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const res = await apiClient.post(`/ipos/${ipoId}/check`);
      setActiveJob({
        job_id: res.data.job_id,
        status: 'running',
        total_pans: res.data.total_pans,
        checked_pans: 0,
      });
      showToast('Live registrar verification started...', 'info');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to start check', 'error');
      setChecking(false);
    }
  };

  const handleToggleMember = (memberId) => {
    const targetId = String(memberId);
    setSelectedMemberIds((prev) => {
      const exists = prev.some((id) => String(id) === targetId);
      return exists ? prev.filter((id) => String(id) !== targetId) : [...prev, targetId];
    });
  };

  const handleSaveApplicants = async () => {
    setSavingApplicants(true);
    try {
      await apiClient.post(`/ipos/${ipoId}/link`, {
        member_ids: selectedMemberIds,
      });
      showToast('Updated linked applicants for this IPO!', 'success');
      setActiveTab('status');
      await loadIpoResults();
    } catch (err) {
      showToast('Failed to update applicants', 'error');
    } finally {
      setSavingApplicants(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400" />
      </div>
    );
  }

  const ipo = data?.ipo;
  const results = data?.results || [];
  const filteredResults = results.filter((r) => 
    r.member_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.pan_masked.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-28">
      {/* Allotment Celebration Confetti */}
      {showConfetti && <Confetti duration={3200} onComplete={() => setShowConfetti(false)} />}
      {/* Top App Bar (Narada Screen 2 Header) */}
      <div className="flex items-center justify-between gap-2 pt-1 pb-1">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <button
            onClick={() => navigate('/ipos')}
            className="p-2 -ml-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
                {ipo?.short_name}
              </h1>
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0">
                {ipo?.registrar}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
              {ipo?.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition md:hidden"
            title="Toggle theme"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>
          <button
            onClick={loadIpoResults}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Segmented Sub-Tabs (Saved PANs vs Manage Applicants) */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('status')}
          className={`pb-2.5 px-3 transition-colors relative ${
            activeTab === 'status'
              ? 'text-blue-600 dark:text-blue-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Allotment Outcomes ({results.length})
          {activeTab === 'status' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-full" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('applicants')}
          className={`pb-2.5 px-3 transition-colors relative ${
            activeTab === 'applicants'
              ? 'text-blue-600 dark:text-blue-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          Select Applicants ({selectedMemberIds.length})
          {activeTab === 'applicants' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-full" />
          )}
        </button>
      </div>

      {activeTab === 'status' ? (
        <>
          {/* Summary Status Badges Row (Narada Screen 2 - Borderless Pills) */}
          <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
            <div className="py-2.5 px-2 rounded-2xl bg-emerald-500/10 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-bold">
              <span className="block text-base sm:text-lg font-black font-mono">
                {data?.allotted_count || 0}
              </span>
              <span className="text-[10px] sm:text-xs tracking-tight">
                Allotted ({data?.total_shares || 0} shares)
              </span>
            </div>

            <div className="py-2.5 px-2 rounded-2xl bg-rose-500/10 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 font-bold">
              <span className="block text-base sm:text-lg font-black font-mono">
                {data?.not_allotted_count || 0}
              </span>
              <span className="text-[10px] sm:text-xs tracking-tight">Not Allotted</span>
            </div>

            <div className="py-2.5 px-2 rounded-2xl bg-slate-500/10 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 font-bold">
              <span className="block text-base sm:text-lg font-black font-mono">
                {data?.pending_count || 0}
              </span>
              <span className="text-[10px] sm:text-xs tracking-tight">Pending</span>
            </div>
          </div>

          {/* Active Job Checking Progress Banner */}
          {activeJob && activeJob.status !== 'completed' && (
            <div className="p-3.5 bg-blue-500/10 dark:bg-blue-950/40 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
                  <span className="font-semibold text-blue-900 dark:text-blue-200">
                    Scanning {ipo?.registrar} API ({activeJob.checked_pans || 0} / {activeJob.total_pans || 0})
                  </span>
                </div>
                <span className="text-[10px] font-mono text-blue-700 dark:text-blue-300 uppercase font-bold">
                  {activeJob.status}
                </span>
              </div>
              <div className="w-full bg-blue-200/60 dark:bg-blue-900/50 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-blue-600 dark:bg-blue-400 h-1.5 transition-all duration-300 rounded-full"
                  style={{
                    width: `${activeJob.total_pans ? Math.round(((activeJob.checked_pans || 0) / activeJob.total_pans) * 100) : 15}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Applicant Rows List (Narada Screen 2 - Borderless Linear Layout) */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/50 pt-1">
            {results.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <Users className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No family members linked to {ipo?.short_name} yet.
                </p>
                <button
                  onClick={() => setActiveTab('applicants')}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition"
                >
                  Select Applicants Now
                </button>
              </div>
            ) : (
              filteredResults.map((item, index) => {
                const initial = item.member_name ? item.member_name.charAt(0).toUpperCase() : '?';
                const isAllotted = item.status === 'allotted';
                const isNotAllotted = item.status === 'not_allotted';

                return (
                  <div
                    key={item.result_id}
                    style={{ animationDelay: `${index * 50}ms` }}
                    className="animate-fade-in-up py-3 sm:py-3.5 flex items-center justify-between gap-3 hover:bg-slate-100/50 dark:hover:bg-slate-800/20 transition rounded-xl px-1"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Avatar Circle */}
                      <div className="w-10 h-10 rounded-full bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 font-bold flex items-center justify-center text-sm shrink-0">
                        {initial}
                      </div>

                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {item.member_name}
                        </h4>
                        <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 block mt-0.5">
                          {item.pan_masked}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {isAllotted ? (
                        <div>
                          <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400">
                            {item.shares_allotted ? `${item.shares_allotted} Shares Allotted` : 'Allotted'}
                          </span>
                          <span className="block text-[10px] text-emerald-700/80 dark:text-emerald-500/80 font-medium">
                            {item.lots_allotted ? `${item.lots_allotted} Lot` : '1 Lot'}
                          </span>
                        </div>
                      ) : isNotAllotted ? (
                        <div>
                          <span className="text-xs sm:text-sm font-semibold text-rose-600 dark:text-rose-400">
                            Not Allotted
                          </span>
                          <span className="block text-[10px] text-slate-400">
                            Refund Initiated
                          </span>
                        </div>
                      ) : checking ? (
                        <div className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 font-semibold">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Checking</span>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-slate-400">
                          Pending
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        /* Manage Applicants Tab - Borderless */
        <div className="space-y-4 pt-1">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Who applied for this IPO?</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Select all family members with active applications</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedMemberIds(members.map((m) => String(m.id)))}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Select All
              </button>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <button
                type="button"
                onClick={() => setSelectedMemberIds([])}
                className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition"
              >
                Deselect All
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/50">
            {members.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No family members found. Add members in the PANs tab first.
              </div>
            ) : (
              members.map((m) => {
                const memberIdStr = String(m.id);
                const isChecked = selectedMemberIds.some((id) => String(id) === memberIdStr);
                const initial = m.name ? m.name.charAt(0).toUpperCase() : '?';
                return (
                  <label
                    key={m.id}
                    className="flex items-center justify-between py-3 cursor-pointer hover:bg-slate-100/40 dark:hover:bg-slate-800/20 select-none transition rounded-xl px-1"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleMember(m.id)}
                        className="w-4 h-4 text-blue-600 rounded border-slate-300 dark:border-slate-700 focus:ring-blue-500 dark:bg-slate-800"
                      />
                      <div className="w-9 h-9 rounded-full bg-blue-500/10 dark:bg-blue-500/20 flex items-center justify-center text-xs font-bold text-blue-600 dark:text-blue-400">
                        {initial}
                      </div>
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-200 text-xs sm:text-sm block">
                          {m.name}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 block">
                          {m.pan_masked}
                        </span>
                      </div>
                    </div>
                  </label>
                );
              })
            )}
          </div>

          <button
            onClick={handleSaveApplicants}
            disabled={savingApplicants}
            className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs sm:text-sm font-bold rounded-2xl shadow-md shadow-blue-500/20 transition disabled:opacity-50"
          >
            {savingApplicants ? 'Saving...' : 'Save & View Allotment'}
          </button>
        </div>
      )}

      {/* Floating Bottom Action Dock (Narada Screen 2 & 5) */}
      <div className="fixed bottom-4 sm:bottom-6 left-0 right-0 z-30 pointer-events-none px-4">
        <div className="max-w-md mx-auto pointer-events-auto">
          {/* Main 1-Click Batch Check Button */}
          <button
            onClick={handleTriggerCheck}
            disabled={checking || results.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-95 text-white text-xs sm:text-sm font-bold rounded-2xl shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50"
          >
            {checking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Verifying Live...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" /> Check All ({results.length} PANs)
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default IpoStatus;
