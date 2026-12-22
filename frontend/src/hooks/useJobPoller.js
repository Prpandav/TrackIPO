import { useState, useEffect, useRef, useCallback } from 'react';
import apiClient from '../api/client';

export function useJobPoller({ onComplete, onFail, onError, intervalMs = 2500, autoDismissMs = 0 } = {}) {
  const [activeJob, setActiveJob] = useState(null);
  const callbacksRef = useRef({ onComplete, onFail, onError });
  callbacksRef.current = { onComplete, onFail, onError };

  const startJob = useCallback((job) => {
    setActiveJob(job);
  }, []);

  const dismissJob = useCallback(() => {
    setActiveJob(null);
  }, []);

  const jobId = activeJob?.job_id;
  const jobStatus = activeJob?.status;

  useEffect(() => {
    if (!jobId || jobStatus === 'completed' || jobStatus === 'failed') {
      return undefined;
    }

    let cancelled = false;
    let dismissTimer = null;

    const interval = setInterval(async () => {
      try {
        const res = await apiClient.get(`/jobs/${jobId}/status`);
        if (cancelled) return;

        setActiveJob(res.data);

        if (res.data.status === 'completed' || res.data.status === 'failed') {
          clearInterval(interval);
          if (res.data.status === 'completed') {
            callbacksRef.current.onComplete?.(res.data);
          } else {
            callbacksRef.current.onFail?.(res.data);
          }

          if (autoDismissMs > 0) {
            dismissTimer = setTimeout(() => {
              if (!cancelled) setActiveJob(null);
            }, autoDismissMs);
          }
        }
      } catch (err) {
        if (cancelled) return;
        clearInterval(interval);
        callbacksRef.current.onError?.(err);
        if (autoDismissMs > 0) {
          dismissTimer = setTimeout(() => {
            if (!cancelled) setActiveJob(null);
          }, Math.min(autoDismissMs, 2000));
        } else {
          setActiveJob(null);
        }
      }
    }, intervalMs);

    return () => {
      cancelled = true;
      clearInterval(interval);
      if (dismissTimer) clearTimeout(dismissTimer);
    };
  }, [jobId, jobStatus, intervalMs, autoDismissMs]);

  const progress =
    activeJob?.status === 'completed'
      ? 100
      : activeJob?.total_pans
      ? Math.max(8, Math.round(((activeJob.checked_pans || 0) / activeJob.total_pans) * 100))
      : 15;

  return {
    activeJob,
    progress,
    isRunning: Boolean(activeJob && activeJob.status !== 'completed' && activeJob.status !== 'failed'),
    startJob,
    dismissJob,
  };
}
