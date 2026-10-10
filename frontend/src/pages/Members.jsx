import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { Plus, Trash2, Eye, EyeOff, Copy, Check, Loader2, AlertCircle, ShieldCheck } from 'lucide-react';

export const Members = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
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

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Family PAN Vault</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Save your family PAN numbers once. All PANs are encrypted with AES-128 and never stored in plain text.
        </p>
      </div>

      {/* Add New Member Form */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-blue-600" />
          Add Family Member
        </h2>

        {error && (
          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleAddMember} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
          <div>
            <label className="block text-[11px] sm:text-xs font-semibold text-slate-600 mb-1 uppercase tracking-wider">
              Member Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Dad, Sister, Self"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] sm:text-xs font-semibold text-slate-600 mb-1 uppercase tracking-wider">
              PAN Number (10 Characters)
            </label>
            <input
              type="text"
              required
              maxLength={10}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck="false"
              inputMode="text"
              value={pan}
              onChange={(e) => setPan(e.target.value.toUpperCase())}
              placeholder="ABCDE1234F"
              className="w-full px-3.5 py-2.5 text-sm font-mono uppercase tracking-wider border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="flex items-end pt-1 sm:pt-0">
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold rounded-xl shadow-sm transition disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Save to Encrypted Vault
            </button>
          </div>
        </form>
      </div>

      {/* Members List Section */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">Saved Family Members ({members.length})</h2>
            <span className="text-[11px] text-slate-400">Encrypted at rest with AES-128</span>
          </div>
        </div>

        {loading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100 text-sm">
                <thead className="bg-slate-50/70 text-slate-600 text-[11px] font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3 text-left">Member Name</th>
                    <th className="px-6 py-3 text-left">Masked PAN</th>
                    <th className="px-6 py-3 text-left">Security</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {members.length === 0 ? (
                    <tr>
                      <td colSpan="4" className="px-6 py-8 text-center text-slate-500 text-sm">
                        No family members registered yet. Add your first member above!
                      </td>
                    </tr>
                  ) : (
                    members.map((m) => {
                      const isRevealed = Boolean(revealedPans[m.id]);
                      const currentDisplayPan = isRevealed ? revealedPans[m.id] : m.pan_masked;

                      return (
                        <tr key={m.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-3.5 font-bold text-slate-900">{m.name}</td>
                          <td className="px-6 py-3.5 font-mono text-sm">
                            <span className={`inline-block ${isRevealed ? 'text-blue-700 font-bold tracking-wider' : 'text-slate-600'}`}>
                              {currentDisplayPan}
                            </span>
                          </td>
                          <td className="px-6 py-3.5">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <ShieldCheck className="w-3.5 h-3.5" /> Fernet AES-128
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-right space-x-2">
                            <button
                              onClick={() => toggleReveal(m.id)}
                              className="p-2 text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200 hover:bg-slate-100 transition"
                              title={isRevealed ? 'Hide PAN' : 'Reveal Full PAN'}
                            >
                              {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>

                            {isRevealed && (
                              <button
                                onClick={() => copyToClipboard(revealedPans[m.id], m.id)}
                                className="p-2 text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200 hover:bg-slate-100 transition"
                                title="Copy PAN"
                              >
                                {copiedId === m.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                              </button>
                            )}

                            <button
                              onClick={() => handleDeleteMember(m.id, m.name)}
                              className="p-2 text-rose-500 hover:text-rose-700 rounded-lg border border-slate-200 hover:bg-rose-50 transition"
                              title="Delete Member"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View */}
            <div className="md:hidden divide-y divide-slate-100">
              {members.length === 0 ? (
                <div className="p-6 text-center text-slate-500 text-xs">
                  No family members registered yet. Add your first member above!
                </div>
              ) : (
                members.map((m) => {
                  const isRevealed = Boolean(revealedPans[m.id]);
                  const currentDisplayPan = isRevealed ? revealedPans[m.id] : m.pan_masked;

                  return (
                    <div key={m.id} className="p-4 space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="font-bold text-slate-900 text-base">{m.name}</span>
                          <div className="mt-1 flex items-center gap-2">
                            <span className={`font-mono text-sm ${isRevealed ? 'text-blue-600 font-bold tracking-wider' : 'text-slate-600 font-medium'}`}>
                              {currentDisplayPan}
                            </span>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <ShieldCheck className="w-3 h-3" /> Encrypted
                        </span>
                      </div>

                      <div className="flex items-center gap-2 pt-1 border-t border-slate-50">
                        <button
                          onClick={() => toggleReveal(m.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition"
                        >
                          {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          {isRevealed ? 'Hide PAN' : 'Reveal PAN'}
                        </button>

                        {isRevealed && (
                          <button
                            onClick={() => copyToClipboard(revealedPans[m.id], m.id)}
                            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-xl border border-blue-200 bg-blue-50 text-blue-700 transition"
                          >
                            {copiedId === m.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            Copy
                          </button>
                        )}

                        <button
                          onClick={() => handleDeleteMember(m.id, m.name)}
                          className="p-2 text-rose-500 hover:text-rose-700 rounded-xl border border-slate-200 hover:bg-rose-50 transition"
                          title="Delete Member"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
