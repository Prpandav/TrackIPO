import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  Check,
  AlertCircle,
  ShieldCheck,
  Lock,
  Search,
  X,
  Users,
} from 'lucide-react';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import {
  PageHeader,
  Card,
  Avatar,
  Button,
  Input,
  Label,
  Modal,
  ConfirmDialog,
  EmptyState,
  Skeleton,
} from '../components/ui';
import { isValidPan, cn } from '../utils/format';

export const Members = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [name, setName] = useState('');
  const [pan, setPan] = useState('');
  const [error, setError] = useState('');
  const [revealedPans, setRevealedPans] = useState({});
  const [copiedId, setCopiedId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const fetchMembers = useCallback(async () => {
    try {
      const res = await apiClient.get('/members');
      setMembers(res.data);
    } catch (err) {
      console.error('Failed to load members', err);
      showToast('Could not load family members', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const closeAddModal = () => {
    setShowAddModal(false);
    setError('');
    setName('');
    setPan('');
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setError('');

    const formattedPan = pan.toUpperCase().trim();
    if (!isValidPan(formattedPan)) {
      setError('Invalid PAN format. Expected 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F).');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/members', { name: name.trim(), pan: formattedPan });
      showToast(`${name.trim()} added to encrypted vault`, 'success');
      closeAddModal();
      fetchMembers();
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to save member PAN';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (member) => {
    setEditingMember(member);
    setEditName(member.name || '');
    setEditError('');
  };

  const closeEditModal = () => {
    setEditingMember(null);
    setEditName('');
    setEditError('');
  };

  const handleUpdateMember = async (e) => {
    e.preventDefault();
    if (!editingMember) return;
    setEditError('');

    const trimmed = editName.trim();
    if (!trimmed) {
      setEditError('Name cannot be empty.');
      return;
    }

    setSavingEdit(true);
    try {
      await apiClient.patch(`/members/${editingMember.id}`, { name: trimmed });
      showToast(`Updated name to ${trimmed}`, 'success');
      closeEditModal();
      fetchMembers();
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to update member name';
      setEditError(msg);
      showToast(msg, 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!memberToDelete) return;
    setDeleting(true);
    try {
      await apiClient.delete(`/members/${memberToDelete.id}`);
      showToast(`Removed ${memberToDelete.name} from vault`, 'info');
      setMemberToDelete(null);
      fetchMembers();
    } catch (err) {
      showToast('Failed to delete member', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const toggleReveal = async (id) => {
    if (revealedPans[id]) {
      setRevealedPans((prev) => ({ ...prev, [id]: null }));
      return;
    }
    try {
      const res = await apiClient.get(`/members/${id}/pan`);
      setRevealedPans((prev) => ({ ...prev, [id]: res.data.pan }));
    } catch (err) {
      showToast('Could not decrypt PAN', 'error');
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('PAN copied to clipboard', 'info');
    setTimeout(() => setCopiedId(null), 2200);
  };

  const query = searchQuery.trim().toLowerCase();
  const filteredMembers = members.filter(
    (m) =>
      !query ||
      m.name?.toLowerCase().includes(query) ||
      m.pan_masked?.toLowerCase().includes(query)
  );

  const panFormatted = pan.toUpperCase().trim();
  const panValid = panFormatted.length === 10 && isValidPan(panFormatted);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 sm:py-8 space-y-4">
      <PageHeader
        title="PAN Vault"
        subtitle={`${members.length} family ${members.length === 1 ? 'member' : 'members'} saved`}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                if (showSearch && searchQuery) setSearchQuery('');
                setShowSearch((prev) => !prev);
              }}
              className={cn(
                'h-10 w-10 inline-flex items-center justify-center rounded-full sm:rounded-xl border shadow-sm active:scale-95 transition-all',
                showSearch || searchQuery
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-surface-dark text-slate-600 dark:text-slate-300'
              )}
              aria-label="Toggle search"
            >
              {showSearch ? <X className="w-[18px] h-[18px]" /> : <Search className="w-[17px] h-[17px]" />}
            </button>
            <Button
              variant="gradient"
              size="sm"
              onClick={() => setShowAddModal(true)}
              className="hidden sm:inline-flex"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add PAN</span>
            </Button>
          </>
        }
      />

      {/* Compact Encryption Status Pill */}
      <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 text-xs text-emerald-800 dark:text-emerald-300">
        <span className="w-6 h-6 rounded-lg bg-emerald-500/15 flex items-center justify-center shrink-0">
          <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
        </span>
        <span className="font-medium leading-snug">
          Every PAN is protected with <strong>Fernet AES-128</strong> encryption
        </span>
      </div>

      {showSearch && (
        <div className="animate-fade-in">
          <Input
            autoFocus
            type="text"
            inputMode="search"
            icon={Search}
            placeholder="Search by name or masked PAN..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            rightElement={
              searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-full"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )
            }
          />
        </div>
      )}

      <Card padding="none" className="overflow-hidden rounded-[22px]">
        {loading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : filteredMembers.length === 0 ? (
          <EmptyState
            icon={Users}
            title={searchQuery ? 'No matching members' : 'Your PAN vault is empty'}
            description={
              searchQuery
                ? `No family member matched "${searchQuery}".`
                : 'Add family member PANs once to check every IPO allotment in one tap.'
            }
            action={
              searchQuery ? (
                <Button variant="secondary" size="sm" onClick={() => setSearchQuery('')}>
                  Clear search
                </Button>
              ) : (
                <Button variant="gradient" size="md" onClick={() => setShowAddModal(true)}>
                  <Plus className="w-4 h-4" />
                  <span>Add First Member</span>
                </Button>
              )
            }
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filteredMembers.map((m, idx) => {
              const isRevealed = Boolean(revealedPans[m.id]);
              const currentPan = isRevealed ? revealedPans[m.id] : m.pan_masked;
              const isCopied = copiedId === m.id;

              return (
                <div
                  key={m.id}
                  style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                  className="animate-fade-in-up px-4 py-3.5 min-h-[72px] flex items-center justify-between gap-2.5 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={m.name} maxLength={1} size="lg" />
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 dark:text-white text-[15px] truncate leading-snug">
                        {m.name}
                      </h3>
                      <span
                        className={cn(
                          'font-mono text-xs block mt-0.5 tabular-nums',
                          isRevealed
                            ? 'text-blue-600 dark:text-blue-400 font-bold tracking-wider'
                            : 'text-slate-500 dark:text-slate-400'
                        )}
                      >
                        {currentPan}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleReveal(m.id)}
                      className={cn(
                        'h-9 w-9 sm:h-10 sm:w-10 inline-flex items-center justify-center rounded-full transition-all active:scale-90',
                        isRevealed
                          ? 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
                          : 'text-slate-500 bg-slate-100/80 dark:bg-surface-subtle-dark dark:text-slate-400'
                      )}
                      title={isRevealed ? 'Hide PAN' : 'Reveal PAN'}
                      aria-label={isRevealed ? `Hide PAN for ${m.name}` : `Reveal PAN for ${m.name}`}
                    >
                      {isRevealed ? <EyeOff className="w-4 h-4 sm:w-[17px] sm:h-[17px]" /> : <Eye className="w-4 h-4 sm:w-[17px] sm:h-[17px]" />}
                    </button>

                    {isRevealed && (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(revealedPans[m.id], m.id)}
                        className={cn(
                          'h-9 w-9 sm:h-10 sm:w-10 inline-flex items-center justify-center rounded-full transition-all active:scale-90',
                          isCopied
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                            : 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
                        )}
                        title="Copy PAN"
                        aria-label={`Copy PAN for ${m.name}`}
                      >
                        {isCopied ? <Check className="w-4 h-4 sm:w-[17px] sm:h-[17px] animate-pop-in" /> : <Copy className="w-4 h-4 sm:w-[17px] sm:h-[17px]" />}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditModal(m)}
                      className="h-9 w-9 sm:h-10 sm:w-10 inline-flex items-center justify-center rounded-full text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/15 active:scale-90 transition-all"
                      title="Edit name"
                      aria-label={`Edit name for ${m.name}`}
                    >
                      <Pencil className="w-4 h-4 sm:w-[17px] sm:h-[17px]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setMemberToDelete(m)}
                      className="h-9 w-9 sm:h-10 sm:w-10 inline-flex items-center justify-center rounded-full text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 active:scale-90 transition-all"
                      title="Delete member"
                      aria-label={`Delete ${m.name}`}
                    >
                      <Trash2 className="w-4 h-4 sm:w-[17px] sm:h-[17px]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Mobile Floating Pill FAB (above floating BottomNav) */}
      <button
        type="button"
        onClick={() => setShowAddModal(true)}
        className="sm:hidden fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 h-[52px] px-5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold text-sm shadow-[0_10px_28px_rgba(37,99,235,0.4)] inline-flex items-center gap-2 active:scale-95 transition-transform"
        aria-label="Add Family PAN"
      >
        <Plus className="w-5 h-5 stroke-[2.5]" />
        <span>Add PAN</span>
      </button>

      {/* Add Member Bottom Sheet / Modal */}
      <Modal
        open={showAddModal}
        onClose={closeAddModal}
        title="Add Family Member"
        description="Encrypted with Fernet AES-128 before saving."
        icon={ShieldCheck}
      >
        {error && (
          <div
            role="alert"
            className="p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-2xl flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300 font-medium"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleAddMember} className="space-y-4">
          <div>
            <Label htmlFor="member-name">Full Name</Label>
            <Input
              id="member-name"
              type="text"
              required
              autoFocus
              maxLength={100}
              placeholder="e.g. Priya Sharma (Spouse)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label htmlFor="member-pan" className="mb-0">
                PAN Number
              </Label>
              <span
                className={cn(
                  'text-[11px] font-mono font-semibold tabular-nums',
                  panValid
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-400 dark:text-slate-500'
                )}
              >
                {panFormatted.length}/10{panValid ? ' ✓' : ''}
              </span>
            </div>
            <Input
              id="member-pan"
              type="text"
              required
              maxLength={10}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              placeholder="ABCDE1234F"
              value={pan}
              onChange={(e) => setPan(e.target.value.toUpperCase())}
              className="font-mono uppercase tracking-widest"
            />
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
              Format: 5 letters · 4 digits · 1 letter
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 pt-2">
            <Button
              variant="subtle"
              size="lg"
              onClick={closeAddModal}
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
              {submitting ? 'Encrypting...' : 'Save to Vault'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Member Name Bottom Sheet / Modal */}
      <Modal
        open={Boolean(editingMember)}
        onClose={closeEditModal}
        title="Edit Member Name"
        description={
          editingMember
            ? `Update the display name for ${editingMember.pan_masked}. PAN cannot be changed.`
            : ''
        }
        icon={Pencil}
      >
        {editError && (
          <div
            role="alert"
            className="p-3 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-2xl flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300 font-medium"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{editError}</span>
          </div>
        )}

        <form onSubmit={handleUpdateMember} className="space-y-4">
          <div>
            <Label htmlFor="edit-member-name">Full Name</Label>
            <Input
              id="edit-member-name"
              type="text"
              required
              autoFocus
              maxLength={100}
              placeholder="e.g. Priya Sharma (Spouse)"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 pt-2">
            <Button
              variant="subtle"
              size="lg"
              onClick={closeEditModal}
              disabled={savingEdit}
              className="sm:h-10 sm:px-4 sm:text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="gradient"
              size="lg"
              loading={savingEdit}
              className="sm:h-10 sm:px-5 sm:text-xs"
            >
              {savingEdit ? 'Saving...' : 'Save Name'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(memberToDelete)}
        onClose={() => setMemberToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Remove member?"
        description={
          memberToDelete
            ? `This removes ${memberToDelete.name} from your active PAN vault. Past allotment history is preserved.`
            : ''
        }
        confirmLabel="Remove"
        loading={deleting}
      />
    </div>
  );
};

export default Members;
