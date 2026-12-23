import React, { useState, useEffect, useCallback } from 'react';
import { Shield, Plus, Play, Users, FileSpreadsheet, Layers } from 'lucide-react';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { DesktopAdminView } from '../components/admin/DesktopAdminView';
import {
  PageHeader,
  StatCard,
  Card,
  Badge,
  Avatar,
  Button,
  Modal,
  ConfirmDialog,
  Input,
  Select,
  Label,
  EmptyState,
  Skeleton,
} from '../components/ui';
import { getRegistrarMeta, formatIpoStatus } from '../utils/format';

export const Admin = () => {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [ipos, setIpos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showIpoModal, setShowIpoModal] = useState(false);
  const [editingIpo, setEditingIpo] = useState(null);
  const [ipoToDelete, setIpoToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [triggeringId, setTriggeringId] = useState(null);

  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [registrar, setRegistrar] = useState('kfintech');
  const [status, setStatus] = useState('allotting');
  const [openDate, setOpenDate] = useState('');
  const [closeDate, setCloseDate] = useState('');
  const [allotmentDate, setAllotmentDate] = useState('');
  const [listingDate, setListingDate] = useState('');
  const [companyCode, setCompanyCode] = useState('');
  const [registrarUrl, setRegistrarUrl] = useState('');

  const loadAdminData = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    try {
      const [statsRes, iposRes] = await Promise.all([
        apiClient.get('/admin/stats'),
        apiClient.get('/ipos'),
      ]);
      setStats(statsRes.data);
      setIpos(iposRes.data);
    } catch (err) {
      console.error('Failed to load admin metrics:', err);
      showToast('Failed to load admin metrics', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const resetForm = () => {
    setName('');
    setShortName('');
    setRegistrar('kfintech');
    setStatus('allotting');
    setOpenDate('');
    setCloseDate('');
    setAllotmentDate('');
    setListingDate('');
    setCompanyCode('');
    setRegistrarUrl('');
    setEditingIpo(null);
  };

  const openCreateModal = () => {
    resetForm();
    setShowIpoModal(true);
  };

  const openEditModal = (ipo) => {
    setEditingIpo(ipo);
    setName(ipo.name || '');
    setShortName(ipo.short_name || '');
    setRegistrar(String(ipo.registrar || 'kfintech').toLowerCase());
    setStatus(ipo.status || 'allotting');
    setOpenDate(ipo.open_date || '');
    setCloseDate(ipo.close_date || '');
    setAllotmentDate(ipo.allotment_date || '');
    setListingDate(ipo.listing_date || '');
    setCompanyCode('');
    setRegistrarUrl(ipo.registrar_url || '');
    setShowIpoModal(true);
  };

  const closeIpoModal = () => {
    setShowIpoModal(false);
    resetForm();
  };

  const handleSaveIpo = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingIpo) {
        const payload = {
          name: name.trim(),
          short_name: shortName.trim(),
          registrar,
          status,
          open_date: openDate || null,
          close_date: closeDate || null,
          allotment_date: allotmentDate || null,
          listing_date: listingDate || null,
          registrar_url: registrarUrl.trim() || null,
        };
        // Avoid overwriting existing code with null since GET /ipos omits it
        if (companyCode.trim()) {
          payload.registrar_company_code = companyCode.trim();
        }
        await apiClient.patch(`/admin/ipos/${editingIpo.id}`, payload);
        showToast(`Updated "${shortName.trim()}"`, 'success');
      } else {
        await apiClient.post('/admin/ipos', {
          name: name.trim(),
          short_name: shortName.trim(),
          registrar,
          status,
          open_date: openDate || null,
          close_date: closeDate || null,
          allotment_date: allotmentDate || null,
          listing_date: listingDate || null,
          registrar_company_code: companyCode.trim() || null,
          registrar_url: registrarUrl.trim() || null,
        });
        showToast(`Master IPO "${shortName.trim()}" created`, 'success');
      }
      closeIpoModal();
      await loadAdminData({ silent: true });
    } catch (err) {
      showToast(
        err.response?.data?.detail || (editingIpo ? 'Failed to update IPO' : 'Failed to create IPO'),
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!ipoToDelete) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/admin/ipos/${ipoToDelete.id}`);
      showToast(`Deactivated "${ipoToDelete.short_name}"`, 'info');
      setIpoToDelete(null);
      await loadAdminData({ silent: true });
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to deactivate IPO', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleGlobalSweep = async (ipoId, ipoName) => {
    setTriggeringId(ipoId);
    try {
      const res = await apiClient.post(`/admin/ipos/${ipoId}/trigger-check`);
      showToast(res.data.message || `Sweep triggered for ${ipoName}`, 'success');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to trigger sweep', 'error');
    } finally {
      setTriggeringId(null);
    }
  };

  if (loading) {
    return (
      <>
        {/* Mobile Skeleton */}
        <div className="md:hidden max-w-5xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="flex justify-between items-center py-3">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-9 w-20 rounded-full" />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 rounded-[20px]" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-[22px]" />
        </div>

        {/* Desktop Full-View Skeleton */}
        <div className="hidden md:block w-full max-w-[1600px] mx-auto px-6 lg:px-8 py-7 space-y-6">
          <div className="flex justify-between items-center pb-5 border-b border-slate-200/80 dark:border-slate-800/80">
            <div className="space-y-2">
              <Skeleton className="h-7 w-72" />
              <Skeleton className="h-4 w-96" />
            </div>
            <div className="flex gap-2.5">
              <Skeleton className="h-10 w-24" />
              <Skeleton className="h-10 w-36" />
            </div>
          </div>
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-32 rounded-2xl" />
            ))}
          </div>
          <div className="grid grid-cols-12 gap-4">
            <Skeleton className="col-span-7 h-44 rounded-2xl" />
            <Skeleton className="col-span-5 h-44 rounded-2xl" />
          </div>
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </>
    );
  }

  return (
    <>
      {/* ─── Mobile Admin View (kept intact) ─────────────────────────────── */}
      <div className="md:hidden max-w-5xl mx-auto px-4 space-y-4">
        <PageHeader
          backTo="/settings"
          title="Admin"
          subtitle="Master catalog & global sweeps"
          actions={
            <Button
              variant="gradient"
              size="sm"
              onClick={openCreateModal}
              className="rounded-full"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add</span>
            </Button>
          }
        />

        {stats && (
          <div className="grid grid-cols-3 gap-2.5">
            <StatCard label="Users" value={stats.total_users} icon={Users} tone="neutral" compact />
            <StatCard label="PANs" value={stats.total_members} icon={Layers} tone="brand" compact />
            <StatCard label="IPOs" value={stats.total_ipos} icon={FileSpreadsheet} tone="indigo" compact />
          </div>
        )}

        <Card padding="none" className="overflow-hidden rounded-[22px]">
          <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight tabular-nums">
              Master IPOs ({ipos.length})
            </h2>
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
              Auto-synced
            </span>
          </div>

          {ipos.length === 0 ? (
            <EmptyState
              icon={FileSpreadsheet}
              title="No master IPOs registered"
              description="Add an IPO manually to register it into the global allotment sync engine."
              action={
                <Button variant="primary" size="md" onClick={openCreateModal}>
                  <Plus className="w-4 h-4" />
                  <span>Add Master IPO</span>
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {ipos.map((ipo) => {
                const reg = getRegistrarMeta(ipo.registrar);
                const isTriggering = triggeringId === ipo.id;

                return (
                  <div key={ipo.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          name={ipo.short_name}
                          tone={reg.tone === 'warning' ? 'warning' : reg.tone === 'indigo' ? 'indigo' : 'brand'}
                          size="md"
                          rounded="xl"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-bold text-slate-900 dark:text-white text-[15px] truncate">
                              {ipo.short_name}
                            </h3>
                            <Badge tone={reg.tone} size="xs" mono uppercase>
                              {reg.label}
                            </Badge>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {ipo.name}
                          </p>
                        </div>
                      </div>
                      <Badge tone="neutral" size="xs" uppercase>
                        {formatIpoStatus(ipo.status)}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-canvas-dark/70 rounded-2xl px-3.5 py-2.5 border border-slate-100 dark:border-slate-800/70">
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">
                          Allotment
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                          {ipo.allotment_date || 'TBA'}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-400 uppercase font-semibold">
                          Code
                        </span>
                        <span className="font-mono text-slate-700 dark:text-slate-300 truncate block">
                          {ipo.registrar_company_code || 'Auto'}
                        </span>
                      </div>
                    </div>

                    <Button
                      variant="softIndigo"
                      size="md"
                      fullWidth
                      loading={isTriggering}
                      onClick={() => handleGlobalSweep(ipo.id, ipo.short_name)}
                      className="h-11 rounded-2xl"
                    >
                      {!isTriggering && <Play className="w-3.5 h-3.5 fill-current" />}
                      <span>{isTriggering ? 'Running Sweep...' : 'Trigger Global Sweep'}</span>
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* ─── Desktop Full-View Operations Console ────────────────────────── */}
      <DesktopAdminView
        stats={stats}
        ipos={ipos}
        refreshing={refreshing}
        triggeringId={triggeringId}
        onRefresh={() => loadAdminData({ silent: true })}
        onOpenCreate={openCreateModal}
        onOpenEdit={openEditModal}
        onDeleteRequest={setIpoToDelete}
        onTriggerSweep={handleGlobalSweep}
      />

      {/* Shared Create / Edit Master IPO Modal */}
      <Modal
        open={showIpoModal}
        onClose={closeIpoModal}
        title={editingIpo ? `Edit ${editingIpo.short_name}` : 'Add Master IPO'}
        description={
          editingIpo
            ? 'Update listing details, dates, status, or registrar configuration.'
            : 'Registers the company into the global allotment sync engine.'
        }
        icon={Shield}
        iconClassName="text-purple-600 dark:text-purple-400"
        size="lg"
      >
        <form onSubmit={handleSaveIpo} className="space-y-4">
          <div>
            <Label htmlFor="admin-ipo-name">IPO Full Name</Label>
            <Input
              id="admin-ipo-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Swiggy Limited IPO"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <Label htmlFor="admin-ipo-short">Short Ticker</Label>
              <Input
                id="admin-ipo-short"
                type="text"
                required
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="e.g. Swiggy"
              />
            </div>

            <div>
              <Label htmlFor="admin-ipo-registrar">Registrar</Label>
              <Select
                id="admin-ipo-registrar"
                value={registrar}
                onChange={(e) => setRegistrar(e.target.value)}
              >
                <option value="kfintech">KFintech</option>
                <option value="linkintime">Link Intime</option>
                <option value="bigshare">Bigshare</option>
                <option value="cameo">Cameo</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <Label htmlFor="admin-ipo-status">Status</Label>
              <Select
                id="admin-ipo-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="upcoming">Upcoming</option>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
                <option value="allotting">Allotting</option>
                <option value="allotted">Allotted</option>
                <option value="listed">Listed</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="admin-ipo-code">
                Company Code{editingIpo ? ' (Leave blank to keep)' : ''}
              </Label>
              <Input
                id="admin-ipo-code"
                type="text"
                value={companyCode}
                onChange={(e) => setCompanyCode(e.target.value)}
                placeholder={editingIpo ? 'Unchanged' : 'e.g. SWIGGY_01'}
                className="font-mono"
              />
            </div>
          </div>

          <div className="hidden md:grid grid-cols-2 gap-3.5">
            <div>
              <Label htmlFor="admin-ipo-open">Open Date</Label>
              <Input
                id="admin-ipo-open"
                type="date"
                value={openDate}
                onChange={(e) => setOpenDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="admin-ipo-close">Close Date</Label>
              <Input
                id="admin-ipo-close"
                type="date"
                value={closeDate}
                onChange={(e) => setCloseDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <Label htmlFor="admin-ipo-date">Allotment Date</Label>
              <Input
                id="admin-ipo-date"
                type="date"
                value={allotmentDate}
                onChange={(e) => setAllotmentDate(e.target.value)}
              />
            </div>
            <div className="hidden md:block">
              <Label htmlFor="admin-ipo-listing">Listing Date</Label>
              <Input
                id="admin-ipo-listing"
                type="date"
                value={listingDate}
                onChange={(e) => setListingDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="admin-ipo-url">Allotment URL (Optional)</Label>
            <Input
              id="admin-ipo-url"
              type="url"
              inputMode="url"
              value={registrarUrl}
              onChange={(e) => setRegistrarUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 pt-2">
            <Button
              variant="subtle"
              size="lg"
              onClick={closeIpoModal}
              disabled={submitting}
              className="sm:h-10 sm:px-4 sm:text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="gradient"
              size="lg"
              loading={submitting}
              className="sm:h-10 sm:px-5 sm:text-xs"
            >
              {submitting ? 'Saving...' : editingIpo ? 'Save Changes' : 'Create IPO'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(ipoToDelete)}
        onClose={() => setIpoToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Deactivate master IPO?"
        description={
          ipoToDelete
            ? `This hides ${ipoToDelete.short_name} from the active IPO directory. Existing allotment history is preserved.`
            : ''
        }
        confirmLabel="Deactivate"
        loading={deleting}
      />
    </>
  );
};

export default Admin;
