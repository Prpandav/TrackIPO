import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import { FileSpreadsheet, Users, Play, Loader2, Check, ExternalLink, Calendar } from 'lucide-react';

export const Ipos = () => {
  const [ipos, setIpos] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIpo, setSelectedIpo] = useState(null);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [savingLink, setSavingLink] = useState(false);
  const [checkingIpoId, setCheckingIpoId] = useState(null);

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
      setSelectedIpo(null);
      await loadData();
    } catch (err) {
      alert('Failed to update linked members.');
    } finally {
      setSavingLink(false);
    }
  };

  const handleTriggerCheck = async (ipoId) => {
    setCheckingIpoId(ipoId);
    try {
      await apiClient.post(`/ipos/${ipoId}/check`);
      alert('Allotment check has been initiated. View live progress on your Dashboard!');
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to trigger check');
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">IPO Directory</h1>
        <p className="text-sm text-slate-500">
          Link which family members applied for each IPO, then trigger allotment check with one click.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {ipos.map((ipo) => {
          const linkedCount = ipo.user_linked_members?.length || 0;

          return (
            <div key={ipo.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start">
                  <span className="text-xs font-semibold uppercase px-2.5 py-0.5 rounded bg-slate-100 text-slate-700">
                    {ipo.registrar}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded font-medium ${
                    ipo.status === 'allotting' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {ipo.status}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 mt-2">{ipo.short_name}</h3>
                <p className="text-xs text-slate-500 line-clamp-1">{ipo.name}</p>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Allotment Date: <strong>{ipo.allotment_date || 'TBA'}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>Your Linked Members: <strong className="text-blue-600">{linkedCount}</strong></span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => openLinkModal(ipo)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
                >
                  <Users className="w-3.5 h-3.5" />
                  Select Members
                </button>

                <button
                  onClick={() => handleTriggerCheck(ipo.id)}
                  disabled={linkedCount === 0 || checkingIpoId === ipo.id}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm disabled:opacity-50 transition"
                >
                  {checkingIpoId === ipo.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )}
                  Check Allotment
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Select Members Modal */}
      {selectedIpo && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Link Applicants</h3>
              <p className="text-xs text-slate-500">
                Select which family members submitted applications for <strong>{selectedIpo.short_name}</strong>
              </p>
            </div>

            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {members.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500">
                  No members found. Add family members in the Family PANs tab first.
                </div>
              ) : (
                members.map((m) => {
                  const isChecked = selectedMemberIds.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      className="flex items-center justify-between p-3 cursor-pointer hover:bg-slate-50 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleMember(m.id)}
                          className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                        />
                        <span className="font-medium text-slate-800">{m.name}</span>
                      </div>
                      <span className="font-mono text-xs text-slate-500">{m.pan_masked}</span>
                    </label>
                  );
                })
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setSelectedIpo(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveLinks}
                disabled={savingLink}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition disabled:opacity-50"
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
