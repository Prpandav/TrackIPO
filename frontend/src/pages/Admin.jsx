import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { Shield, Plus, Play, Loader2, BarChart3, Calendar, CheckCircle2, Globe, Building2, X, ArrowLeft } from 'lucide-react';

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
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8 pb-28 md:pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Link
              to="/settings"
              className="md:hidden p-1.5 -ml-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
              aria-label="Back to Settings"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Admin Operations</span>
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage master IPO directory and trigger global allotment sweeps
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition"
        >
          <Plus className="w-4 h-4" /> Add Master IPO
        </button>
      </div>

      {/* Aggregate Stats */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <div className="bg-white dark:bg-slate-900/90 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Registered Users
            </span>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {stats.total_users}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900/90 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Encrypted PAN Records
            </span>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-blue-600 dark:text-blue-400">
              {stats.total_members}
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900/90 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Tracked IPOs
            </span>
            <div className="mt-2 text-2xl sm:text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {stats.total_ipos}
            </div>
          </div>
        </div>
      )}

      {/* Master IPOs Container */}
      <div className="bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Manage IPO Listings ({ipos.length})
          </h2>
        </div>

        {/* Mobile View (< md) */}
        <div className="block md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {ipos.length === 0 ? (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-sm">
              No IPOs found.
            </div>
          ) : (
            ipos.map((ipo) => (
              <div key={ipo.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm">{ipo.short_name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{ipo.name}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase shrink-0 border border-slate-200 dark:border-slate-700">
                    {ipo.status}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 bg-slate-50/80 dark:bg-slate-800/60 p-2.5 rounded-xl">
                  <div className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono uppercase font-medium">{ipo.registrar}</span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{ipo.allotment_date || 'TBA'}</span>
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    onClick={() => handleGlobalSweep(ipo.id, ipo.short_name)}
                    disabled={triggeringId === ipo.id}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/50 rounded-xl text-xs font-semibold transition disabled:opacity-50"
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
          <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 text-xs font-semibold uppercase">
              <tr>
                <th className="px-6 py-3 text-left">Short Name</th>
                <th className="px-6 py-3 text-left">Full Name</th>
                <th className="px-6 py-3 text-left">Registrar</th>
                <th className="px-6 py-3 text-left">Allotment Date</th>
                <th className="px-6 py-3 text-left">Status</th>
                <th className="px-6 py-3 text-right">Global Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {ipos.map((ipo) => (
                <tr key={ipo.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td className="px-6 py-3.5 font-bold text-slate-900 dark:text-white">{ipo.short_name}</td>
                  <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400 max-w-xs truncate">{ipo.name}</td>
                  <td className="px-6 py-3.5 font-mono text-xs uppercase text-slate-700 dark:text-slate-300">{ipo.registrar}</td>
                  <td className="px-6 py-3.5 text-slate-700 dark:text-slate-300">{ipo.allotment_date || 'TBA'}</td>
                  <td className="px-6 py-3.5">
                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase border border-slate-200 dark:border-slate-700">
                      {ipo.status}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      onClick={() => handleGlobalSweep(ipo.id, ipo.short_name)}
                      disabled={triggeringId === ipo.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/50 rounded-xl text-xs font-semibold transition disabled:opacity-50"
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
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Add New Master IPO</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateIpo} className="space-y-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <div>
                <label className="block uppercase mb-1">IPO Full Title</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Swiggy Limited IPO"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-normal focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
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
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-normal focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block uppercase mb-1">Registrar</label>
                  <select
                    value={registrar}
                    onChange={(e) => setRegistrar(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-normal focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white dark:[color-scheme:dark]"
                  >
                    <option value="kfintech" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100">KFintech</option>
                    <option value="linkintime" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100">Link Intime</option>
                    <option value="bigshare" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100">Bigshare</option>
                    <option value="cameo" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100">Cameo</option>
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
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-normal focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white dark:[color-scheme:dark]"
                  />
                </div>

                <div>
                  <label className="block uppercase mb-1">Registrar Company Code</label>
                  <input
                    type="text"
                    value={companyCode}
                    onChange={(e) => setCompanyCode(e.target.value)}
                    placeholder="e.g. SWIGGY_01"
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-normal focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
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
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl outline-none font-normal focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition disabled:opacity-50"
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

export default Admin;
