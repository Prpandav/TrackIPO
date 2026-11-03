import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { 
  Plus, Trash2, Eye, EyeOff, Copy, Check, Loader2, AlertCircle, 
  ShieldCheck, Search, X, Users
} from 'lucide-react';

export const Members = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState('');
  const [pan, setPan] = useState('');
  const [error, setError] = useState('');
  const [revealedPans, setRevealedPans] = useState({});
  const [copiedId, setCopiedId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const fetchMembers = async () => {
    try {
      const res = await apiClient.get('/members');
      setMembers(res.data);
    } catch (err) {
      console.error('Failed to load members', err);
      showToast('Could not load family members', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const handleAddMember = async (e) => {
    e.preventDefault();
    setError('');

    const formattedPan = pan.toUpperCase().trim();
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(formattedPan)) {
      setError('Invalid PAN format. Standard format is 5 letters, 4 numbers, 1 letter (e.g. ABCDE1234F)');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.post('/members', { name: name.trim(), pan: formattedPan });
      setName('');
      setPan('');
      setShowAddModal(false);
      showToast(`${name.trim()} added to encrypted vault!`, 'success');
      fetchMembers();
    } catch (err) {
      const msg = err.response?.data?.detail || 'Failed to save member PAN';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMember = async (id, memberName) => {
    if (!window.confirm(`Are you sure you want to remove ${memberName} and all associated records?`)) {
      return;
    }
    try {
      await apiClient.delete(`/members/${id}`);
      showToast(`Removed ${memberName} from directory`, 'info');
      fetchMembers();
    } catch (err) {
      showToast('Failed to delete member', 'error');
    }
  };

  const toggleReveal = async (id) => {
    if (revealedPans[id]) {
      setRevealedPans((prev) => ({ ...prev, [id]: null }));
    } else {
      try {
        const res = await apiClient.get(`/members/${id}/pan`);
        setRevealedPans((prev) => ({ ...prev, [id]: res.data.pan }));
      } catch (err) {
        showToast('Could not decrypt PAN.', 'error');
      }
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('PAN copied to clipboard', 'info');
    setTimeout(() => setCopiedId(null), 2500);
  };

  const filteredMembers = members.filter((m) =>
    m.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.pan_masked?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-28">
      {/* Top Header (Narada Screen 4) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              PANs
            </h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/40">
              {members.length} Saved
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Encrypted with AES-256 military-grade security
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-60">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search family member..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 dark:text-slate-200"
          />
        </div>
      </div>

      {/* Members List (Narada Screen 4 Style) */}
      <div className="bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
        {loading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-400" />
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <Users className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No family PANs found. Tap the '+' button below to add your first member.
            </p>
          </div>
        ) : (
          filteredMembers.map((m) => {
            const initial = m.name ? m.name.charAt(0).toUpperCase() : '?';
            const isRevealed = Boolean(revealedPans[m.id]);
            const currentPan = isRevealed ? revealedPans[m.id] : m.pan_masked;

            return (
              <div
                key={m.id}
                className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition"
              >
                {/* Left: Avatar Circle + Name & Masked PAN */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 font-bold flex items-center justify-center text-sm shrink-0">
                    {initial}
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm truncate">
                      {m.name}
                    </h3>
                    <span
                      className={`font-mono text-xs block mt-0.5 ${
                        isRevealed
                          ? 'text-blue-600 dark:text-blue-400 font-bold tracking-wider'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {currentPan}
                    </span>
                  </div>
                </div>

                {/* Right: Actions (Reveal, Copy, Delete) */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => toggleReveal(m.id)}
                    className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    title={isRevealed ? 'Hide PAN' : 'Reveal Full PAN'}
                  >
                    {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>

                  {isRevealed && (
                    <button
                      onClick={() => copyToClipboard(revealedPans[m.id], m.id)}
                      className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl transition"
                      title="Copy PAN"
                    >
                      {copiedId === m.id ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  )}

                  <button
                    onClick={() => handleDeleteMember(m.id, m.name)}
                    className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/20 transition"
                    title="Delete PAN"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Floating Action Button (+ FAB) (Narada Screen 4) */}
      <button
        onClick={() => setShowAddModal(true)}
        className="fixed bottom-20 right-5 sm:right-8 z-30 w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-xl shadow-blue-500/30 flex items-center justify-center active:scale-95 transition-all"
        title="Add Family PAN"
        aria-label="Add Family PAN"
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>

      {/* Add Member Modal / Bottom Sheet */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 border border-slate-200 dark:border-slate-800 animate-fadeIn">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Add Family Member
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  PAN is encrypted with AES-256 before saving
                </p>
              </div>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setError('');
                }}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl flex items-center gap-2 text-xs text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleAddMember} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Parita Pandav (Sister)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  PAN Number (10 Characters)
                </label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  placeholder="ABCDE1234F"
                  value={pan}
                  onChange={(e) => setPan(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-mono uppercase bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs font-semibold rounded-xl shadow-sm transition disabled:opacity-50"
                >
                  {submitting ? 'Encrypting & Saving...' : 'Save to Vault'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Members;
