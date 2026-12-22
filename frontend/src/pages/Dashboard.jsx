import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  Play,
  Loader2,
  X,
  ArrowRight,
  Inbox,
  FileSpreadsheet,
} from 'lucide-react';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { useJobPoller } from '../hooks/useJobPoller';
import { StatusBadge } from '../components/StatusBadge';
import {
  PageHeader,
  StatCard,
  Card,
  Badge,
  Button,
  buttonClasses,
  ProgressBar,
  EmptyState,
  Skeleton,
} from '../components/ui';
import { getRegistrarMeta, formatAllotmentQty, cn } from '../utils/format';

function DashboardSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6">
      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <Skeleton className="h-7 w-52" />
          <Skeleton className="h-4 w-40" />
        </div>
        <Skeleton className="h-9 w-24" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-44 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

export const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [checkingIpoId, setCheckingIpoId] = useState(null);
  const { showToast } = useToast();

  const fetchDashboard = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    try {
      const res = await apiClient.get('/dashboard');
      setData(res.data);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      showToast('Could not refresh dashboard data', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const { activeJob, progress, startJob, dismissJob } = useJobPoller({
    autoDismissMs: 3200,
    onComplete: (job) => {
      setCheckingIpoId(null);
      fetchDashboard({ silent: true });
      if (job.allotted_count > 0) {
        showToast(`Congratulations! ${job.allotted_count} application(s) allotted!`, 'success');
      } else {
        showToast('Allotment verification complete.', 'info');
      }
    },
    onFail: () => {
      setCheckingIpoId(null);
      fetchDashboard({ silent: true });
      showToast('Verification failed. Registrar portal may be busy.', 'error');
    },
    onError: () => {
      setCheckingIpoId(null);
    },
  });

  const handleCheckAll = async (ipoId, ipoName) => {
    setCheckingIpoId(ipoId);
    try {
      const res = await apiClient.post(`/ipos/${ipoId}/check`);
      startJob({
        job_id: res.data.job_id,
        status: 'queued',
        total_pans: res.data.total_pans,
        checked_pans: 0,
      });
      showToast(`Initiated live check for ${ipoName}`, 'info');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to start allotment check.', 'error');
      setCheckingIpoId(null);
    }
  };

  const handleManualOverride = async (resultId, newStatus) => {
    try {
      await apiClient.patch(`/results/${resultId}`, {
        status: newStatus,
        lots_allotted: newStatus === 'allotted' ? 1 : 0,
      });
      showToast(`Marked as ${newStatus === 'allotted' ? 'Allotted' : 'Not Allotted'}`, 'success');
      fetchDashboard({ silent: true });
    } catch (err) {
      showToast('Failed to update result', 'error');
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  const { summary, active_ipos, latest_results } = data || {
    summary: { total_checks: 0, allotted: 0, not_allotted: 0, pending: 0, manual_required: 0 },
    active_ipos: [],
    latest_results: [],
  };

  const isCompleted = activeJob?.status === 'completed';
  const isFailed = activeJob?.status === 'failed';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8">
      <PageHeader
        title="Allotment Dashboard"
        subtitle="Live outcomes across your family PAN vault"
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchDashboard({ silent: true })}
            disabled={refreshing}
          >
            <RefreshCw className={cn('w-3.5 h-3.5', refreshing && 'animate-spin')} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        }
      />

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Allotted"
          value={summary.allotted}
          sublabel="Shares allocated"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Not Allotted"
          value={summary.not_allotted}
          sublabel="Applications refunded"
          icon={XCircle}
          tone="danger"
        />
        <StatCard
          label="Pending"
          value={summary.pending}
          sublabel="Awaiting allotment"
          icon={Clock}
          tone="info"
        />
        <StatCard
          label="Manual"
          value={summary.manual_required}
          sublabel="Action needed"
          icon={AlertTriangle}
          tone="warning"
        />
      </div>

      {/* Active Check Job Banner */}
      {activeJob && (
        <div
          className={cn(
            'p-4 rounded-2xl border space-y-2.5 animate-fade-in',
            isCompleted
              ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950 dark:bg-emerald-500/10 dark:border-emerald-500/25 dark:text-emerald-100'
              : isFailed
              ? 'bg-rose-50/90 border-rose-200 text-rose-950 dark:bg-rose-500/10 dark:border-rose-500/25 dark:text-rose-100'
              : 'bg-blue-50/90 border-blue-200 text-blue-950 dark:bg-blue-500/10 dark:border-blue-500/25 dark:text-blue-100'
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              {isCompleted ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : isFailed ? (
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              ) : (
                <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400 shrink-0" />
              )}
              <span className="text-xs sm:text-sm font-semibold truncate tabular-nums">
                {isCompleted
                  ? `Live check complete (${activeJob.checked_pans || 0} / ${activeJob.total_pans || 0} verified)`
                  : isFailed
                  ? 'Verification incomplete (registrar busy)'
                  : `Live registrar check (${activeJob.checked_pans || 0} / ${activeJob.total_pans || 0})`}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Badge
                tone={isCompleted ? 'success' : isFailed ? 'danger' : 'brand'}
                size="xs"
                uppercase
              >
                {activeJob.status}
              </Badge>
              <button
                type="button"
                onClick={dismissJob}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors"
                aria-label="Dismiss progress banner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <ProgressBar value={progress} tone={isCompleted ? 'success' : isFailed ? 'danger' : 'brand'} />
        </div>
      )}

      {/* Active IPOs */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Active IPOs
          </h2>
          <Link
            to="/ipos"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <span>View directory</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {active_ipos.length === 0 ? (
          <Card>
            <EmptyState
              icon={FileSpreadsheet}
              title="No active IPOs in directory"
              description="New issues auto-sync from registrars every 6 hours."
              action={
                <Link to="/ipos" className={buttonClasses({ variant: 'softBrand', size: 'sm' })}>
                  Browse IPO directory
                </Link>
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {active_ipos.map((ipo) => {
              const reg = getRegistrarMeta(ipo.registrar);
              const isCheckingThis = checkingIpoId === ipo.id;

              return (
                <Card key={ipo.id} className="flex flex-col justify-between gap-4 hover:shadow-card-hover">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/ipos/${ipo.id}/status`}
                        className="font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 text-sm sm:text-base line-clamp-1 transition-colors"
                      >
                        {ipo.short_name}
                      </Link>
                      <Badge tone={reg.tone} size="xs" mono uppercase>
                        {reg.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 -mt-2">
                      {ipo.name}
                    </p>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          Allotment Date
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5 block">
                          {ipo.allotment_date || 'TBA'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          Applicants
                        </span>
                        <span className="font-bold text-blue-600 dark:text-blue-400 mt-0.5 block tabular-nums">
                          {ipo.linked_members_count} linked
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Link
                      to={`/ipos/${ipo.id}/status`}
                      className={buttonClasses({ variant: 'subtle', size: 'sm' })}
                    >
                      View Status
                    </Link>
                    <Button
                      variant="primary"
                      size="sm"
                      loading={isCheckingThis}
                      disabled={isCheckingThis || ipo.linked_members_count === 0}
                      onClick={() => handleCheckAll(ipo.id, ipo.short_name)}
                    >
                      {!isCheckingThis && <Play className="w-3 h-3 fill-current" />}
                      <span>{isCheckingThis ? 'Checking...' : 'Check All'}</span>
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Latest Results */}
      <Card padding="none" className="overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Recent Allotment Outcomes
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Latest checks across family PANs
            </p>
          </div>
          {latest_results.length > 0 && (
            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0"
            >
              <span>History</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {latest_results.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No allotment results yet"
            description="Select an active IPO above and run a check to see live results here."
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                <thead className="bg-slate-50/80 dark:bg-canvas-dark/60 text-slate-500 dark:text-slate-400 text-[11px] font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3 text-left">Member</th>
                    <th className="px-6 py-3 text-left">Masked PAN</th>
                    <th className="px-6 py-3 text-left">IPO</th>
                    <th className="px-6 py-3 text-left">Status</th>
                    <th className="px-6 py-3 text-left">Allocation</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {latest_results.map((res) => (
                    <tr
                      key={res.result_id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors"
                    >
                      <td className="px-6 py-3.5 font-semibold text-slate-900 dark:text-slate-100">
                        {res.member_name}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                        {res.pan_masked}
                      </td>
                      <td className="px-6 py-3.5 text-slate-700 dark:text-slate-300">
                        {res.ipo_name}
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge status={res.status} size="sm" />
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                        {formatAllotmentQty(res)}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        {res.status === 'manual_required' && (
                          <div className="inline-flex gap-1.5">
                            <Button
                              variant="softSuccess"
                              size="xs"
                              onClick={() => handleManualOverride(res.result_id, 'allotted')}
                            >
                              Allotted
                            </Button>
                            <Button
                              variant="softDanger"
                              size="xs"
                              onClick={() => handleManualOverride(res.result_id, 'not_allotted')}
                            >
                              Not Allotted
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
              {latest_results.map((res) => (
                <div key={res.result_id} className="p-4 space-y-2.5">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-white text-sm truncate">
                        {res.member_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                        {res.pan_masked}
                      </p>
                    </div>
                    <StatusBadge status={res.status} size="sm" />
                  </div>

                  <div className="flex justify-between items-center text-xs bg-slate-50 dark:bg-canvas-dark/70 px-3 py-2 rounded-xl border border-slate-100 dark:border-slate-800/70">
                    <span className="text-slate-600 dark:text-slate-300 truncate pr-2">
                      {res.ipo_name}
                    </span>
                    <span className="font-bold text-slate-800 dark:text-white tabular-nums shrink-0">
                      {formatAllotmentQty(res, '0 lots')}
                    </span>
                  </div>

                  {res.status === 'manual_required' && (
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <Button
                        variant="softSuccess"
                        size="xs"
                        onClick={() => handleManualOverride(res.result_id, 'allotted')}
                      >
                        Mark Allotted
                      </Button>
                      <Button
                        variant="softDanger"
                        size="xs"
                        onClick={() => handleManualOverride(res.result_id, 'not_allotted')}
                      >
                        Not Allotted
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default Dashboard;
