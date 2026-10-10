import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { FileSpreadsheet, Users, Play, Loader2, Check, Calendar, X } from 'lucide-react';

export const Ipos = () => {
  const [ipos, setIpos] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIpo, setSelectedIpo] = useState(null);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [savingLink, setSavingLink] = useState(false);
  const [checkingIpoId, setCheckingIpoId] = useState(null);
  const { showToast } = useToast();

  const loadData = async () => {
    try {
      const [iposRes, membersRes] = await Promise.all([
        apiClient.get('/ipos'),
        apiClient.get('/members'),
      ]);
      setIpos(iposRes.data);
      setMembers(membersRes.data);
    } catch (err) {
      console.error('Error fetching data:', err);
      showToast('Could not load IPO directory', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openLinkModal = (ipo) => {
    setSelectedIpo(ipo);
    setSelectedMemberIds(ipo.user_linked_members || []);
  };

  const handleToggleMember = (memberId) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const handleSaveLinks = async () => {
    if (!selectedIpo) return;
    setSavingLink(true);
    try {
      await apiClient.post(`/ipos/${selectedIpo.id}/link`, {
        member_ids: selectedMemberIds,
      });
      showToast(`Updated applicants for ${selectedIpo.short_name}`, 'success');
      setSelectedIpo(null);
      await loadData();
    } catch (err) {
      showToast('Failed to update linked members.', 'error');
    } finally {
      setSavingLink(false);
    }
  };

  const handleTriggerCheck = async (ipoId, ipoName) => {
    setCheckingIpoId(ipoId);
    try {
      await apiClient.post(`/ipos/${ipoId}/check`);
      showToast(`Allotment check started for ${ipoName}! Check your Dashboard.`, 'success');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to trigger check', 'error');
    } finally {
      setCheckingIpoId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">IPO Directory</h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Select which family members applied for each IPO, then trigger allotment check with one click.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6">
        {ipos.map((ipo) => {
          const linkedCount = ipo.user_linked_members?.length || 0;

          return (
            <div key={ipo.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-6 flex flex-col justify-between gap-4 hover:shadow-md transition">
              <div>
                <div className="flex justify-between items-start gap-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 tracking-wider">
                    {ipo.registrar}
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                    ipo.status === 'allotting' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {ipo.status}
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-2.5 line-clamp-1">{ipo.short_name}</h3>
                <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{ipo.name}</p>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Allotment Date: <strong className="text-slate-800">{ipo.allotment_date || 'TBA'}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>Your Applicants: <strong className="text-blue-600 font-bold">{linkedCount} family</strong></span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
                <button
                  onClick={() => openLinkModal(ipo)}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] rounded-xl transition"
                >
                  <Users className="w-3.5 h-3.5" />
                  Select
                </button>

                <button
                  onClick={() => handleTriggerCheck(ipo.id, ipo.short_name)}
                  disabled={linkedCount === 0 || checkingIpoId === ipo.id}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.98] rounded-xl shadow-sm disabled:opacity-50 transition"
                >
                  {checkingIpoId === ipo.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )}
                  Check
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Select Members Modal */}
      {selectedIpo && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">Link Applicants</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select family members who applied for <strong>{selectedIpo.short_name}</strong>
                </p>
              </div>
              <button
                onClick={() => setSelectedIpo(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto divide-y divide-slate-100 border border-slate-200/80 rounded-xl flex-1 max-h-72">
              {members.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No family members found. Add members in the Family PANs tab first.
                </div>
              ) : (
                members.map((m) => {
                  const isChecked = selectedMemberIds.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      className="flex items-center justify-between p-3.5 cursor-pointer hover:bg-slate-50 active:bg-blue-50/50 text-sm select-none transition"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleMember(m.id)}
                          className="w-4 h-4 text-blue-600 rounded-md border-slate-300 focus:ring-blue-500"
                        />
                        <span className="font-bold text-slate-800 text-sm">{m.name}</span>
                      </div>
                      <span className="font-mono text-xs text-slate-500">{m.pan_masked}</span>
                    </label>
                  );
                })
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedIpo(null)}
                className="flex-1 sm:flex-none px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveLinks}
                disabled={savingLink}
                className="flex-1 sm:flex-none px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.98] rounded-xl transition disabled:opacity-50"
              >
                {savingLink ? 'Saving...' : 'Save Applications'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
