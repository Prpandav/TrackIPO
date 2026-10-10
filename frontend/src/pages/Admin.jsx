import React, { useState, useEffect } from 'react';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { Shield, Plus, Play, Loader2, BarChart3, Calendar, CheckCircle2, Globe, Building2 } from 'lucide-react';

export const Admin = () => {
  const { showToast } = useToast();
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
      showToast('Failed to load admin metrics', 'error');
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
      showToast(`Master IPO "${shortName.trim()}" created successfully`, 'success');
      setShowAddModal(false);
      setName('');
      setShortName('');
      setCompanyCode('');
      setRegistrarUrl('');
      await loadAdminData();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to create IPO', 'error');
    } finally {
      setSubmitting(false);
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
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 pb-24 md:pb-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-6 h-6 text-blue-600" />
            Admin Operations Panel
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">Manage master IPO directory and trigger global allotment sweeps</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <Plus className="w-4 h-4" /> Add Master IPO
        </button>
      </div>

      {/* Aggregate Stats */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Registered Users</span>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900">{stats.total_users}</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Encrypted PAN Records</span>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-blue-600">{stats.total_members}</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tracked IPOs</span>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-indigo-600">{stats.total_ipos}</div>
          </div>
        </div>
      )}

      {/* Master IPOs Container */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex justify-between items-center">
          <h2 className="text-base font-bold text-slate-900">Manage IPO Listings ({ipos.length})</h2>
        </div>

        {/* Mobile View (< md) */}
        <div className="block md:hidden divide-y divide-slate-100">
          {ipos.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-sm">No IPOs found.</div>
          ) : (
            ipos.map((ipo) => (
              <div key={ipo.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{ipo.short_name}</h3>
                    <p className="text-xs text-slate-500 line-clamp-1">{ipo.name}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 uppercase shrink-0">
                    {ipo.status}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50/70 p-2.5 rounded-lg">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono uppercase font-medium">{ipo.registrar}</span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-500">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{ipo.allotment_date || 'TBA'}</span>
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    onClick={() => handleGlobalSweep(ipo.id, ipo.short_name)}
                    disabled={triggeringId === ipo.id}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold transition disabled:opacity-50"
                  >
                    {triggeringId === ipo.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                    Global Check Sweep
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View (>= md) */}
        <div className="hidden md:block overflow-x-auto">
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
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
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
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none font-normal focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase mb-1">Short Label</label>
                  <input
                    type="text"
                    required
                    value={shortName}
                    onChange={(e) => setShortName(e.target.value)}
                    placeholder="e.g. Swiggy"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none font-normal focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block uppercase mb-1">Registrar</label>
                  <select
                    value={registrar}
                    onChange={(e) => setRegistrar(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none font-normal focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    <option value="kfintech">KFintech</option>
                    <option value="linkintime">Link Intime</option>
                    <option value="bigshare">Bigshare</option>
                    <option value="cameo">Cameo</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block uppercase mb-1">Allotment Date</label>
                  <input
                    type="date"
                    value={allotmentDate}
                    onChange={(e) => setAllotmentDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none font-normal focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block uppercase mb-1">Registrar Company Code</label>
                  <input
                    type="text"
                    value={companyCode}
                    onChange={(e) => setCompanyCode(e.target.value)}
                    placeholder="e.g. SWIGGY_01"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none font-normal focus:ring-2 focus:ring-blue-500"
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
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none font-normal focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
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
