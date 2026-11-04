import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useToast } from '../context/ToastContext';
import { 
  Shield, Plus, Play, Loader2, Calendar, Building2, 
  X, ArrowLeft, Users, FileText, CheckCircle2, ChevronRight, Hash
} from 'lucide-react';

const REGISTRAR_COLORS = {
  kfintech: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300',
  linkintime: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300',
  bigshare: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
  cameo: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
};

export const Admin = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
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
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 space-y-4 pb-28">
      {/* App Bar / Header */}
      <div className="flex items-center justify-between pt-1 pb-1">
        <div className="flex items-center gap-2">
          <Link
            to="/settings"
            className="p-2 -ml-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition"
            aria-label="Back to User Settings"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600 dark:text-purple-400 shrink-0" />
              <span>Admin Operations</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Master catalog & multi-PAN sweeps
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-sm transition active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Add IPO</span>
        </button>
      </div>

      {/* Aggregate Stats (3-Column Borderless Cards) */}
      {stats && (
        <div className="grid grid-cols-3 gap-2.5 text-xs">
          <div className="bg-white dark:bg-[#151C28] p-3.5 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 text-center">
            <span className="block text-[10px] sm:text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight">
              Users
            </span>
            <div className="mt-1 text-lg sm:text-2xl font-black text-slate-900 dark:text-white font-mono">
              {stats.total_users}
            </div>
          </div>

          <div className="bg-white dark:bg-[#151C28] p-3.5 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 text-center">
            <span className="block text-[10px] sm:text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight">
              PAN Records
            </span>
            <div className="mt-1 text-lg sm:text-2xl font-black text-blue-600 dark:text-blue-400 font-mono">
              {stats.total_members}
            </div>
          </div>

          <div className="bg-white dark:bg-[#151C28] p-3.5 rounded-2xl shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 text-center">
            <span className="block text-[10px] sm:text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-tight">
              Tracked IPOs
            </span>
            <div className="mt-1 text-lg sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
              {stats.total_ipos}
            </div>
          </div>
        </div>
      )}

      {/* Master IPOs Header */}
      <div className="flex items-center justify-between pt-1">
        <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
          Master IPO Listings ({ipos.length})
        </h2>
        <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
          Auto-synchronized
        </span>
      </div>

      {/* Mobile View: Borderless Surface-Contrast Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {ipos.length === 0 ? (
          <div className="bg-white dark:bg-[#151C28] rounded-2xl p-8 text-center text-slate-500 dark:text-slate-400 text-xs sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60">
            No master IPOs registered. Click Add IPO above.
          </div>
        ) : (
          ipos.map((ipo) => {
            const initials = (ipo.short_name || 'IP')
              .replace(/[^A-Za-z0-9]/g, '')
              .slice(0, 2)
              .toUpperCase();
            const regColor =
              REGISTRAR_COLORS[ipo.registrar?.toLowerCase()] ||
              'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
            const isTriggering = triggeringId === ipo.id;

            return (
              <div
                key={ipo.id}
                className="bg-white dark:bg-[#151C28] rounded-2xl p-4 shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none space-y-3"
              >
                {/* Top Row: Avatar + Ticker + Registrar + Status */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 font-black text-xs flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-extrabold text-slate-900 dark:text-white text-sm tracking-tight truncate">
                          {ipo.short_name}
                        </h3>
                        <span className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full ${regColor}`}>
                          {ipo.registrar}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 font-medium">
                        {ipo.name}
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 shrink-0">
                    {ipo.status}
                  </span>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-2 gap-2 text-xs py-2 border-t border-slate-100 dark:border-slate-800/50">
                  <div>
                    <span className="block text-[10px] text-slate-400 dark:text-slate-500 uppercase font-semibold">
                      Allotment Date
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {ipo.allotment_date || 'TBA'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 dark:text-slate-500 uppercase font-semibold">
                      Company Code
                    </span>
                    <span className="font-mono text-xs text-slate-800 dark:text-slate-200 truncate block">
                      {ipo.registrar_company_code || 'Auto-matched'}
                    </span>
                  </div>
                </div>

                {/* Sweep Action Button (Borderless Pill) */}
                <button
                  onClick={() => handleGlobalSweep(ipo.id, ipo.short_name)}
                  disabled={isTriggering}
                  className="w-full py-2.5 px-4 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50"
                >
                  {isTriggering ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                      <span>Running Multi-PAN Sweep...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Trigger Global Sweep</span>
                    </>
                  )}
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop View: Clean Table (>= md) */}
      <div className="hidden md:block bg-white dark:bg-[#151C28] rounded-2xl shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:shadow-none overflow-hidden sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60">
        <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
          <thead className="bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase">
            <tr>
              <th className="px-6 py-3.5 text-left">Short Name</th>
              <th className="px-6 py-3.5 text-left">Full Name</th>
              <th className="px-6 py-3.5 text-left">Registrar</th>
              <th className="px-6 py-3.5 text-left">Allotment Date</th>
              <th className="px-6 py-3.5 text-left">Status</th>
              <th className="px-6 py-3.5 text-right">Global Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
            {ipos.map((ipo) => {
              const isTriggering = triggeringId === ipo.id;
              const regColor =
                REGISTRAR_COLORS[ipo.registrar?.toLowerCase()] ||
                'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

              return (
                <tr key={ipo.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">
                    {ipo.short_name}
                  </td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-400 max-w-xs truncate">
                    {ipo.name}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full ${regColor}`}>
                      {ipo.registrar}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-700 dark:text-slate-300 font-medium">
                    {ipo.allotment_date || 'TBA'}
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase">
                      {ipo.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleGlobalSweep(ipo.id, ipo.short_name)}
                      disabled={isTriggering}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-bold transition disabled:opacity-50"
                    >
                      {isTriggering ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current" />
                      )}
                      <span>Sweep</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add IPO Modal / Bottom Sheet */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white dark:bg-[#151C28] rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto border-0 sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 animate-slide-up sm:animate-pop-in">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Shield className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  Add Master IPO
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Registers company into global allotment sync engine
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateIpo} className="space-y-3.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  IPO Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Swiggy Limited IPO"
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-100 dark:bg-[#0E131C] rounded-xl outline-none font-normal focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder:text-slate-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Short Ticker
                  </label>
                  <input
                    type="text"
                    required
                    value={shortName}
                    onChange={(e) => setShortName(e.target.value)}
                    placeholder="e.g. Swiggy"
                    className="w-full px-3.5 py-2.5 text-xs bg-slate-100 dark:bg-[#0E131C] rounded-xl outline-none font-normal focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Registrar
                  </label>
                  <select
                    value={registrar}
                    onChange={(e) => setRegistrar(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-slate-100 dark:bg-[#0E131C] rounded-xl outline-none font-normal focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white dark:[color-scheme:dark]"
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
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Allotment Date
                  </label>
                  <input
                    type="date"
                    value={allotmentDate}
                    onChange={(e) => setAllotmentDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-slate-100 dark:bg-[#0E131C] rounded-xl outline-none font-normal focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white dark:[color-scheme:dark]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Registrar Company Code
                  </label>
                  <input
                    type="text"
                    value={companyCode}
                    onChange={(e) => setCompanyCode(e.target.value)}
                    placeholder="e.g. SWIGGY_01"
                    className="w-full px-3.5 py-2.5 text-xs bg-slate-100 dark:bg-[#0E131C] rounded-xl outline-none font-normal focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Official Allotment URL (Optional)
                </label>
                <input
                  type="url"
                  value={registrarUrl}
                  onChange={(e) => setRegistrarUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-100 dark:bg-[#0E131C] rounded-xl outline-none font-normal focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder:text-slate-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/50">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-xl shadow-md shadow-blue-500/25 transition active:scale-95 disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create Master IPO'}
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
