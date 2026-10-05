import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import { Shield, Plus, Play, Loader2, BarChart3, Calendar, CheckCircle2 } from 'lucide-react';

export const Admin = () => {
  const [stats, setStats] = useState(null);
  const [ipos, setIpos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [triggeringId, setTriggeringId] = useState(null);

  // New IPO Form state
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [registrar, setRegistrar] = useState('kfintech');
  const [allotmentDate, setAllotmentDate] = useState('');
  const [companyCode, setCompanyCode] = useState('');
  const [registrarUrl, setRegistrarUrl] = useState('');

  const loadAdminData = async () => {
    try {
      const [statsRes, iposRes] = await Promise.all([
        apiClient.get('/admin/stats'),
        apiClient.get('/ipos'),
      ]);
      setStats(statsRes.data);
      setIpos(iposRes.data);
    } catch (err) {
      console.error('Failed to load admin metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleCreateIpo = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiClient.post('/admin/ipos', {
        name: name.trim(),
        short_name: shortName.trim(),
        registrar,
        allotment_date: allotmentDate || null,
        registrar_company_code: companyCode.trim() || null,
        registrar_url: registrarUrl.trim() || null,
        status: 'allotting',
      });
      setShowAddModal(false);
      setName('');
      setShortName('');
      setCompanyCode('');
      setRegistrarUrl('');
      await loadAdminData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to create IPO');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGlobalSweep = async (ipoId, ipoName) => {
    if (!window.confirm(`Trigger allotment check sweep across ALL users for ${ipoName}?`)) return;
    setTriggeringId(ipoId);
    try {
      const res = await apiClient.post(`/admin/ipos/${ipoId}/trigger-check`);
      alert(res.data.message);
    } catch (err) {
      alert('Failed to trigger sweep.');
    } finally {
      setTriggeringId(null);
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
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-6 h-6 text-blue-600" />
            Admin Operations Panel
          </h1>
          <p className="text-sm text-slate-500">Manage master IPO directory and trigger global allotment sweeps</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <Plus className="w-4 h-4" /> Add Master IPO
        </button>
      </div>

      {/* Aggregate Stats */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 uppercase">Registered Users</span>
            <div className="mt-2 text-3xl font-extrabold text-slate-900">{stats.total_users}</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 uppercase">Encrypted PAN Records</span>
            <div className="mt-2 text-3xl font-extrabold text-blue-600">{stats.total_members}</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 uppercase">Tracked IPOs</span>
            <div className="mt-2 text-3xl font-extrabold text-indigo-600">{stats.total_ipos}</div>
          </div>
        </div>
      )}

      {/* Master IPOs Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">Manage IPO Listings</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase">
              <tr>
                <th className="px-6 py-3 text-left">Short Name</th>
                <th className="px-6 py-3 text-left">Full Name</th>
                <th className="px-6 py-3 text-left">Registrar</th>
                <th className="px-6 py-3 text-left">Allotment Date</th>
                <th className="px-6 py-3 text-left">Status</th>
                <th className="px-6 py-3 text-right">Global Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ipos.map((ipo) => (
                <tr key={ipo.id} className="hover:bg-slate-50/50">
                  <td className="px-6 py-3.5 font-bold text-slate-900">{ipo.short_name}</td>
                  <td className="px-6 py-3.5 text-slate-600 max-w-xs truncate">{ipo.name}</td>
                  <td className="px-6 py-3.5 font-mono text-xs uppercase">{ipo.registrar}</td>
                  <td className="px-6 py-3.5 text-slate-700">{ipo.allotment_date || 'TBA'}</td>
                  <td className="px-6 py-3.5">
                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 uppercase">
                      {ipo.status}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      onClick={() => handleGlobalSweep(ipo.id, ipo.short_name)}
                      disabled={triggeringId === ipo.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold transition disabled:opacity-50"
                    >
                      {triggeringId === ipo.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                      Global Check Sweep
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add IPO Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Add New Master IPO</h3>

            <form onSubmit={handleCreateIpo} className="space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="block uppercase mb-1">IPO Full Title</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Swiggy Limited IPO"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none font-normal"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase mb-1">Short Label</label>
                  <input
                    type="text"
                    required
                    value={shortName}
                    onChange={(e) => setShortName(e.target.value)}
                    placeholder="e.g. Swiggy"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none font-normal"
                  />
                </div>

                <div>
                  <label className="block uppercase mb-1">Registrar</label>
                  <select
                    value={registrar}
                    onChange={(e) => setRegistrar(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none font-normal"
                  >
                    <option value="kfintech">KFintech</option>
                    <option value="linkintime">Link Intime</option>
                    <option value="bigshare">Bigshare</option>
                    <option value="cameo">Cameo</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase mb-1">Allotment Date</label>
                  <input
                    type="date"
                    value={allotmentDate}
                    onChange={(e) => setAllotmentDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none font-normal"
                  />
                </div>

                <div>
                  <label className="block uppercase mb-1">Registrar Company Code</label>
                  <input
                    type="text"
                    value={companyCode}
                    onChange={(e) => setCompanyCode(e.target.value)}
                    placeholder="e.g. SWIGGY_01"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none font-normal"
                  />
                </div>
              </div>

              <div>
                <label className="block uppercase mb-1">Official Allotment URL</label>
                <input
                  type="url"
                  value={registrarUrl}
                  onChange={(e) => setRegistrarUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none font-normal"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create IPO'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
