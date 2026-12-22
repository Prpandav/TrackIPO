import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { RefreshCw, Loader2, Users, Search, X, Check } from 'lucide-react';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { useJobPoller } from '../hooks/useJobPoller';
import { Confetti } from '../components/Confetti';
import { StatusBadge } from '../components/StatusBadge';
import {
  PageHeader,
  Tabs,
  Card,
  Avatar,
  Badge,
  Button,
  buttonClasses,
  Input,
  ProgressBar,
  EmptyState,
  Skeleton,
} from '../components/ui';
import { getRegistrarMeta, cn } from '../utils/format';

function IpoStatusSkeleton() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 sm:py-8 space-y-4">
      <div className="flex items-center gap-3 py-3 sm:py-0">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="space-y-1.5 flex-1">
          <Skeleton className="h-5 w-44" />
          <Skeleton className="h-3.5 w-56" />
        </div>
      </div>
      <Skeleton className="h-12 rounded-2xl" />
      <div className="grid grid-cols-3 gap-2.5">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 rounded-[20px]" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-[22px]" />
    </div>
  );
}

export const IpoStatus = () => {
  const { id: ipoId } = useParams();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('status');
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [savingApplicants, setSavingApplicants] = useState(false);
  const [checking, setChecking] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showConfetti, setShowConfetti] = useState(false);

  const loadIpoResults = useCallback(async () => {
    try {
      const [res, membersRes] = await Promise.all([
        apiClient.get(`/ipos/${ipoId}/results`),
        apiClient.get('/members'),
      ]);
      setData(res.data);
      setMembers(membersRes.data);
      setSelectedMemberIds(res.data.results.map((r) => String(r.member_id)));
    } catch (err) {
      console.error('Failed to load IPO details:', err);
      showToast('Could not load IPO allotment data', 'error');
    } finally {
      setLoading(false);
    }
  }, [ipoId, showToast]);

  useEffect(() => {
    loadIpoResults();
  }, [loadIpoResults]);

  const { activeJob, progress, startJob, isRunning } = useJobPoller({
    onComplete: (job) => {
      setChecking(false);
      loadIpoResults();
      if (job.allotted_count > 0) {
        setShowConfetti(true);
        showToast(`Congratulations! ${job.allotted_count} application(s) allotted!`, 'success');
      } else {
        showToast('Verification complete. No allotments found.', 'info');
      }
    },
    onFail: () => {
      setChecking(false);
      loadIpoResults();
      showToast('Verification failed. Registrar portal may be busy.', 'error');
    },
    onError: () => {
      setChecking(false);
    },
  });

  const handleTriggerCheck = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const res = await apiClient.post(`/ipos/${ipoId}/check`);
      startJob({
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

  const handleManualOverride = async (resultId, newStatus) => {
    try {
      await apiClient.patch(`/results/${resultId}`, {
        status: newStatus,
        lots_allotted: newStatus === 'allotted' ? 1 : 0,
      });
      showToast(`Marked as ${newStatus === 'allotted' ? 'Allotted' : 'Not Allotted'}`, 'success');
      loadIpoResults();
    } catch (err) {
      showToast('Failed to update result', 'error');
    }
  };

  const handleToggleMember = (memberId) => {
    const targetId = String(memberId);
    setSelectedMemberIds((prev) =>
      prev.includes(targetId) ? prev.filter((id) => id !== targetId) : [...prev, targetId]
    );
  };

  const handleSaveApplicants = async () => {
    setSavingApplicants(true);
    try {
      await apiClient.post(`/ipos/${ipoId}/link`, {
        member_ids: selectedMemberIds,
      });
      showToast('Updated linked applicants for this IPO', 'success');
      setActiveTab('status');
      await loadIpoResults();
    } catch (err) {
      showToast('Failed to update applicants', 'error');
    } finally {
      setSavingApplicants(false);
    }
  };

  if (loading) {
    return <IpoStatusSkeleton />;
  }

  const ipo = data?.ipo;
  const reg = getRegistrarMeta(ipo?.registrar);
  const results = data?.results || [];
  const query = searchQuery.trim().toLowerCase();
  const filteredResults = results.filter(
    (r) =>
      !query ||
      r.member_name?.toLowerCase().includes(query) ||
      r.pan_masked?.toLowerCase().includes(query)
  );

  const tabs = [
    { id: 'status', label: 'Outcomes', count: results.length },
    { id: 'applicants', label: 'Applicants', count: selectedMemberIds.length },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 sm:py-8 space-y-4">
      {showConfetti && <Confetti duration={3200} onComplete={() => setShowConfetti(false)} />}

      <PageHeader
        backTo="/ipos"
        title={ipo?.short_name || 'IPO Status'}
        subtitle={ipo?.name}
        badge={
          <Badge tone={reg.tone} size="xs" mono uppercase>
            {reg.label}
          </Badge>
        }
        actions={
          <button
            type="button"
            onClick={loadIpoResults}
            className="h-10 w-10 inline-flex items-center justify-center rounded-full sm:rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-surface-dark text-slate-600 dark:text-slate-300 shadow-sm active:scale-95 transition-all"
            title="Refresh outcomes"
            aria-label="Refresh outcomes"
          >
            <RefreshCw className="w-[17px] h-[17px]" />
          </button>
        }
      />

      <Tabs items={tabs} value={activeTab} onChange={setActiveTab} variant="segmented" />

      {activeTab === 'status' ? (
        <div className="space-y-4">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-[20px] p-3.5 bg-emerald-50/85 border border-emerald-200/80 dark:bg-emerald-500/10 dark:border-emerald-500/25">
              <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums leading-none">
                {data?.allotted_count || 0}
              </div>
              <div className="text-[11px] font-semibold text-emerald-700/80 dark:text-emerald-400 mt-1.5 truncate tabular-nums">
                Allotted{data?.total_shares ? ` · ${data.total_shares}` : ''}
              </div>
            </div>

            <div className="rounded-[20px] p-3.5 bg-rose-50/85 border border-rose-200/80 dark:bg-rose-500/10 dark:border-rose-500/25">
              <div className="text-2xl font-extrabold text-rose-700 dark:text-rose-300 tabular-nums leading-none">
                {data?.not_allotted_count || 0}
              </div>
              <div className="text-[11px] font-semibold text-rose-700/80 dark:text-rose-400 mt-1.5">
                Missed
              </div>
            </div>

            <div className="rounded-[20px] p-3.5 bg-white border border-slate-200/80 dark:bg-surface-dark dark:border-slate-800/90">
              <div className="text-2xl font-extrabold text-slate-700 dark:text-slate-200 tabular-nums leading-none">
                {data?.pending_count || 0}
              </div>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1.5">
                Pending
              </div>
            </div>
          </div>

          {/* Active Polling Progress Banner */}
          {isRunning && activeJob && (
            <div className="p-4 rounded-[20px] bg-blue-50 border border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/25 space-y-2.5 animate-fade-in">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-blue-900 dark:text-blue-200 tabular-nums">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
                  <span>
                    Checking {reg.label} ({activeJob.checked_pans || 0}/{activeJob.total_pans || 0})
                  </span>
                </span>
                <Badge tone="brand" size="xs" mono uppercase>
                  {activeJob.status}
                </Badge>
              </div>
              <ProgressBar value={progress} />
            </div>
          )}

          {/* Search Filter */}
          {results.length >= 4 && (
            <Input
              type="text"
              inputMode="search"
              icon={Search}
              placeholder="Filter by name or PAN..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              rightElement={
                searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-full"
                    aria-label="Clear filter"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )
              }
            />
          )}

          {/* Applicant Outcomes List */}
          <Card padding="none" className="overflow-hidden rounded-[22px]">
            {results.length === 0 ? (
              <EmptyState
                icon={Users}
                title={`No applicants linked yet`}
                description="Tap Applicants to pick which family members applied for this IPO."
                action={
                  <Button variant="primary" size="md" onClick={() => setActiveTab('applicants')}>
                    Select Applicants
                  </Button>
                }
              />
            ) : filteredResults.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No matching applicants"
                description={`Nothing matched "${searchQuery}".`}
                action={
                  <Button variant="secondary" size="sm" onClick={() => setSearchQuery('')}>
                    Clear filter
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredResults.map((item, idx) => {
                  const isAllotted = item.status === 'allotted';
                  const isNotAllotted = item.status === 'not_allotted';
                  const isManual = item.status === 'manual_required';
                  const displayStatus = checking && item.status === 'pending' ? 'checking' : item.status;

                  return (
                    <div
                      key={item.result_id}
                      style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                      className={cn(
                        'animate-fade-in-up p-4 flex flex-col gap-3 transition-colors',
                        isAllotted && 'bg-emerald-50/40 dark:bg-emerald-500/5'
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar
                            name={item.member_name}
                            maxLength={1}
                            tone={isAllotted ? 'success' : 'brand'}
                            size="lg"
                          />
                          <div className="min-w-0">
                            <h4 className="text-[15px] font-bold text-slate-900 dark:text-white truncate leading-snug">
                              {item.member_name}
                            </h4>
                            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 block mt-0.5">
                              {item.pan_masked}
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0 flex flex-col items-end gap-1">
                          <StatusBadge status={displayStatus} size="sm" />
                          {isAllotted && (
                            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {item.shares_allotted ? `${item.shares_allotted} shares` : ''}
                              {item.shares_allotted && item.lots_allotted ? ' · ' : ''}
                              {item.lots_allotted ? `${item.lots_allotted} lot` : !item.shares_allotted ? '1 lot' : ''}
                            </span>
                          )}
                          {isNotAllotted && (
                            <span className="text-[11px] text-slate-400 dark:text-slate-500">
                              Refund initiated
                            </span>
                          )}
                        </div>
                      </div>

                      {isManual && (
                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/70">
                          <Button
                            variant="softSuccess"
                            size="sm"
                            onClick={() => handleManualOverride(item.result_id, 'allotted')}
                          >
                            Mark Allotted
                          </Button>
                          <Button
                            variant="softDanger"
                            size="sm"
                            onClick={() => handleManualOverride(item.result_id, 'not_allotted')}
                          >
                            Not Allotted
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      ) : (
        /* Select Applicants Tab */
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tap family members who applied
            </p>
            {members.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMemberIds(members.map((m) => String(m.id)))}
                  className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 active:scale-95 transition"
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedMemberIds([])}
                  className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 dark:bg-surface-subtle-dark dark:text-slate-300 active:scale-95 transition"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          <Card padding="none" className="overflow-hidden rounded-[22px]">
            {members.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No family PANs saved"
                description="Add family PANs in the PANs tab before linking applications."
                action={
                  <Link to="/members" className={buttonClasses({ variant: 'primary', size: 'md' })}>
                    Open PAN Vault
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {members.map((m) => {
                  const idStr = String(m.id);
                  const isChecked = selectedMemberIds.includes(idStr);
                  return (
                    <label
                      key={m.id}
                      className={cn(
                        'flex items-center justify-between gap-3 p-4 min-h-[68px] cursor-pointer select-none transition-colors active:bg-slate-100/70 dark:active:bg-slate-800/50',
                        isChecked
                          ? 'bg-blue-50/55 dark:bg-blue-500/10'
                          : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/30'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={m.name} maxLength={1} size="lg" tone={isChecked ? 'brand' : 'neutral'} />
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 dark:text-white text-[15px] block truncate">
                            {m.name}
                          </span>
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                            {m.pan_masked}
                          </span>
                        </div>
                      </div>

                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleMember(m.id)}
                        className="sr-only"
                      />
                      <span
                        className={cn(
                          'w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all',
                          isChecked
                            ? 'bg-blue-600 border-blue-600 text-white scale-105'
                            : 'bg-white dark:bg-canvas-dark border-slate-300 dark:border-slate-600'
                        )}
                        aria-hidden="true"
                      >
                        {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Docked Sticky Bottom Thumb Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/90 dark:bg-canvas-dark/90 backdrop-blur-2xl border-t border-slate-200/80 dark:border-slate-800/80 px-4 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))]">
        <div className="max-w-3xl mx-auto">
          {activeTab === 'status' ? (
            <Button
              variant="gradient"
              size="lg"
              fullWidth
              loading={checking}
              disabled={checking || results.length === 0}
              onClick={handleTriggerCheck}
              className="h-[52px] text-[15px] rounded-2xl shadow-lg shadow-blue-600/25"
            >
              {!checking && <RefreshCw className="w-4 h-4" />}
              <span>
                {checking
                  ? 'Checking Registrar...'
                  : `Check All (${results.length} PAN${results.length === 1 ? '' : 's'})`}
              </span>
            </Button>
          ) : (
            <Button
              variant="gradient"
              size="lg"
              fullWidth
              loading={savingApplicants}
              disabled={members.length === 0}
              onClick={handleSaveApplicants}
              className="h-[52px] text-[15px] rounded-2xl shadow-lg shadow-blue-600/25"
            >
              <span>
                {savingApplicants
                  ? 'Saving...'
                  : `Save ${selectedMemberIds.length} Applicant${selectedMemberIds.length === 1 ? '' : 's'}`}
              </span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default IpoStatus;
