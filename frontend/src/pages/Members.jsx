import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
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

  const fetchMembers = async () => {
    try {
      const res = await apiClient.get('/members');
      setMembers(res.data);
    } catch (err) {
      console.error('Failed to load members', err);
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
      fetchMembers();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save member PAN');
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
      fetchMembers();
    } catch (err) {
      alert('Failed to delete member');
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
        alert('Could not decrypt PAN.');
      }
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Family PAN Directory</h1>
        <p className="text-sm text-slate-500">
          Save your family PAN numbers once. All PANs are encrypted with AES-128 and never stored in plain text.
        </p>
      </div>

      {/* Add New Member Form */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-blue-600" />
          Add Family Member
        </h2>

        {error && (
          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md flex items-center gap-2 text-xs text-red-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleAddMember} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1 uppercase tracking-wider">
              Member Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Dad, Sister, Self"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1 uppercase tracking-wider">
              PAN Number (10 Characters)
            </label>
            <input
              type="text"
              required
              maxLength={10}
              value={pan}
              onChange={(e) => setPan(e.target.value.toUpperCase())}
              placeholder="ABCDE1234F"
              className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Save to Encrypted Vault
            </button>
          </div>
        </form>
      </div>

      {/* Members List Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center">
          <h2 className="text-base font-bold text-slate-900">Saved Family Members ({members.length})</h2>
          <span className="text-xs text-slate-500">Encrypted at rest</span>
        </div>

        {loading ? (
          <div className="p-8 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase">
                <tr>
                  <th className="px-6 py-3 text-left">Member Name</th>
                  <th className="px-6 py-3 text-left">Masked PAN</th>
                  <th className="px-6 py-3 text-left">Encryption Status</th>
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
                      <tr key={m.id} className="hover:bg-slate-50/50">
                        <td className="px-6 py-3.5 font-medium text-slate-900">{m.name}</td>
                        <td className="px-6 py-3.5 font-mono text-sm">
                          <span className={`inline-block ${isRevealed ? 'text-blue-700 font-bold' : 'text-slate-600'}`}>
                            {currentDisplayPan}
                          </span>
                        </td>
                        <td className="px-6 py-3.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <ShieldCheck className="w-3.5 h-3.5" /> Fernet AES-128
                          </span>
                        </td>
                        <td className="px-6 py-3.5 text-right space-x-2">
                          <button
                            onClick={() => toggleReveal(m.id)}
                            className="p-1.5 text-slate-500 hover:text-slate-800 rounded border border-slate-200 hover:bg-slate-100 transition"
                            title={isRevealed ? 'Hide PAN' : 'Reveal Full PAN'}
                          >
                            {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>

                          {isRevealed && (
                            <button
                              onClick={() => copyToClipboard(revealedPans[m.id], m.id)}
                              className="p-1.5 text-slate-500 hover:text-slate-800 rounded border border-slate-200 hover:bg-slate-100 transition"
                              title="Copy PAN"
                            >
                              {copiedId === m.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          )}

                          <button
                            onClick={() => handleDeleteMember(m.id, m.name)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 rounded border border-slate-200 hover:bg-rose-50 transition"
                            title="Delete Member"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
