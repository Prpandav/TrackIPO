import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Zap,
  Users,
  CheckCircle2,
  Lock,
  ArrowRight,
  TrendingUp,
  Server,
  Download,
  Sparkles,
  Smartphone,
  Check,
  ChevronDown,
  RefreshCw,
  Clock,
  ExternalLink,
  Layers,
  Flame,
  XCircle,
  BarChart3,
  Search,
  Sun,
  Moon,
  Shield
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { GoogleLoginButton } from '../components/GoogleLoginButton';

const SAMPLE_IPOS = [
  {
    id: 'swiggy',
    name: 'SWIGGY LIMITED',
    registrar: 'MUFG Link Intime',
    registrarTag: 'LINKINTIME',
    issueType: 'Mainboard Issue',
    results: [
      { name: 'Rahul Sharma (Self)', maskedPan: 'ABCDE••••F', status: 'allotted', shares: '30 Shares (1 Lot)', bid: '₹11,700' },
      { name: 'Priya Sharma (Spouse)', maskedPan: 'BCDEF••••G', status: 'allotted', shares: '30 Shares (1 Lot)', bid: '₹11,700' },
      { name: 'Vikram Sharma (Brother)', maskedPan: 'CDEFG••••H', status: 'not_allotted', shares: '0 Shares', bid: 'Refund Initiated' },
      { name: 'Anita Sharma (Mother)', maskedPan: 'DEFGH••••J', status: 'allotted', shares: '30 Shares (1 Lot)', bid: '₹11,700' },
    ]
  },
  {
    id: 'tatatech',
    name: 'TATA TECHNOLOGIES LIMITED',
    registrar: 'KFin Technologies',
    registrarTag: 'KFINTECH',
    issueType: 'Mainboard Issue',
    results: [
      { name: 'Rahul Sharma (Self)', maskedPan: 'ABCDE••••F', status: 'allotted', shares: '30 Shares (1 Lot)', bid: '₹15,000' },
      { name: 'Priya Sharma (Spouse)', maskedPan: 'BCDEF••••G', status: 'not_allotted', shares: '0 Shares', bid: 'Refund Initiated' },
      { name: 'Vikram Sharma (Brother)', maskedPan: 'CDEFG••••H', status: 'allotted', shares: '30 Shares (1 Lot)', bid: '₹15,000' },
      { name: 'Anita Sharma (Mother)', maskedPan: 'DEFGH••••J', status: 'not_allotted', shares: '0 Shares', bid: 'Refund Initiated' },
    ]
  },
  {
    id: 'vanselectro',
    name: 'VANS ELECTROENGINEERING LIMITED',
    registrar: 'Bigshare Services',
    registrarTag: 'BIGSHARE',
    issueType: 'SME Platform',
    results: [
      { name: 'Rahul Sharma (Self)', maskedPan: 'ABCDE••••F', status: 'not_allotted', shares: '0 Shares', bid: 'Refund Initiated' },
      { name: 'Priya Sharma (Spouse)', maskedPan: 'BCDEF••••G', status: 'allotted', shares: '1,200 Shares (1 Lot)', bid: '₹1,26,000' },
      { name: 'Vikram Sharma (Brother)', maskedPan: 'CDEFG••••H', status: 'not_allotted', shares: '0 Shares', bid: 'Refund Initiated' },
      { name: 'Anita Sharma (Mother)', maskedPan: 'DEFGH••••J', status: 'not_allotted', shares: '0 Shares', bid: 'Refund Initiated' },
    ]
  }
];

export const LandingPage = () => {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [selectedIpoIndex, setSelectedIpoIndex] = useState(0);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulatedProgress, setSimulatedProgress] = useState(100);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const activeIpo = SAMPLE_IPOS[selectedIpoIndex];

  const handleSimulateCheck = () => {
    if (isSimulating) return;
    setIsSimulating(true);
    setSimulatedProgress(20);

    setTimeout(() => setSimulatedProgress(60), 300);
    setTimeout(() => setSimulatedProgress(90), 650);
    setTimeout(() => {
      setSimulatedProgress(100);
      setIsSimulating(false);
    }, 1000);
  };

  const faqs = [
    {
      q: 'Is TrackIPO really 100% free with zero paid tiers?',
      a: 'Yes, completely free. TrackIPO was built as an open, community-first tool for retail IPO investors and family portfolios. There are no paywalls, subscriptions, or credit card requirements.'
    },
    {
      q: 'How does TrackIPO bypass registrar CAPTCHAs legally?',
      a: 'We do not crack or bypass security systems. Our engine communicates directly with the official public AWS and WebMethod API endpoints that registrars build for their mobile and partner applications, delivering instant zero-delay responses.'
    },
    {
      q: 'Is storing my family PAN cards safe?',
      a: 'Absolutely. Every PAN is encrypted using military-grade Fernet AES-256 encryption before it ever touches our PostgreSQL database. PANs are never logged in plain text, and your data is never sold or shared with any third party.'
    },
    {
      q: 'Which IPO registrars are currently supported?',
      a: 'We cover the top 3 Indian registrars: KFin Technologies, MUFG Link Intime, and Bigshare Services. Together, they manage allotment for over 97% of all Mainboard and SME initial public offerings in India.'
    },
    {
      q: 'Do I need to remember a password?',
      a: 'No! You can sign in with your Google account with a single click. We verify your identity via Google Identity Services, so there are no forgotten passwords or email confirmation delays.'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-[#0E131C] text-slate-900 dark:text-slate-100 selection:bg-blue-600 selection:text-white font-sans antialiased overflow-x-hidden transition-colors">
      {/* Light/Dark Background Mesh & Subtle Grid */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] bg-gradient-to-b from-blue-100/70 via-indigo-50/40 to-transparent dark:from-blue-900/15 dark:via-indigo-950/10 blur-[120px] rounded-full" />
        <div className="absolute top-[30%] -left-48 w-96 h-96 bg-cyan-100/50 dark:bg-cyan-900/10 blur-[100px] rounded-full" />
        <div className="absolute top-[60%] -right-48 w-96 h-96 bg-indigo-100/40 dark:bg-indigo-950/15 blur-[120px] rounded-full" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f050_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f050_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#1e293b25_1px,transparent_1px),linear-gradient(to_bottom,#1e293b25_1px,transparent_1px)] bg-[size:32px_32px]" />
      </div>

      {/* Sticky Modern SaaS Navbar */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/85 dark:bg-[#0E131C]/90 border-b border-slate-100/80 dark:border-slate-800/40 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 p-[1px] shadow-sm shadow-blue-500/20">
              <div className="w-full h-full bg-white dark:bg-[#151C28] rounded-[10px] flex items-center justify-center">
                <Flame className="w-4 h-4 text-blue-600 group-hover:scale-110 transition-transform" />
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white">
                Track<span className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent">IPO</span>
              </span>
              <span className="text-[9px] sm:text-[10px] font-mono font-bold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded-full uppercase tracking-wider">
                Live
              </span>
            </div>
          </Link>

          {/* Desktop Nav Items */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <a href="#simulator" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Interactive Demo</a>
            <a href="#comparison" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Comparison</a>
            <a href="#registrars" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Registrars</a>
            <a href="#features" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Features</a>
            <a href="#faq" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">FAQ</a>
          </nav>

          {/* Nav Right CTA */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Quick Dark/Light Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                {user.is_admin && (
                  <Link
                    to="/admin"
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-bold hover:bg-purple-500/20 transition"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    Admin
                  </Link>
                )}
                <Link
                  to="/ipos"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 transition active:scale-95"
                >
                  <span>Open App</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  to="/login"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 px-2.5 py-1.5 sm:px-3 sm:py-2 transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="relative group inline-flex items-center gap-1 sm:gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-sm shadow-blue-500/20 transition-all transform active:scale-95 whitespace-nowrap"
                >
                  <span>Get Started</span>
                  <span className="hidden sm:inline">Free</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-10 pb-12 sm:pt-20 sm:pb-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5 sm:space-y-6">
          {/* Live Gateway Pill (Borderless on mobile) */}
          <div className="inline-flex flex-wrap sm:flex-nowrap items-center justify-center gap-1.5 sm:gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#151C28] text-slate-700 dark:text-slate-300 text-[11px] sm:text-xs font-medium shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 max-w-full">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
            <span className="text-emerald-700 dark:text-emerald-400 font-bold">Direct Gateway Active:</span>
            <span className="truncate">Link Intime • KFintech • Bigshare</span>
          </div>

          {/* Core Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-7xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.15] max-w-4xl mx-auto">
            Check All Family IPO Allotments in{' '}
            <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 dark:from-blue-400 dark:via-indigo-400 dark:to-cyan-400 bg-clip-text text-transparent">
              One Single Click.
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-lg text-slate-600 dark:text-slate-400 font-normal leading-relaxed">
            Eliminate distorted CAPTCHAs, multiple browser tabs, and midnight registrar crashes. Store family PANs once and check everyone simultaneously in 1.4 seconds.
          </p>

          {/* Quick CTA Box */}
          {user ? (
            <div className="pt-2 max-w-md mx-auto space-y-3">
              <Link
                to="/ipos"
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 active:scale-95"
              >
                <span>Open IPO Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Logged in as {user.email}
                </span>
              </div>
            </div>
          ) : (
            <div className="pt-2 max-w-md mx-auto space-y-3">
              <div className="p-1.5 rounded-2xl bg-white dark:bg-[#151C28] shadow-md dark:shadow-none sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60">
                <GoogleLoginButton text="Sign in instantly with Google" />
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> 100% Free
                </span>
                <span className="flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" /> AES-256 Vault
                </span>
                <span className="flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Zero CAPTCHAs
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Live Demo Simulator Section (Borderless on Mobile) */}
        <div id="simulator" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 sm:mt-16">
          <div className="relative rounded-3xl bg-white dark:bg-[#151C28] shadow-xl shadow-blue-500/5 dark:shadow-none sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 overflow-hidden">
            {/* Top Bar with Window Controls & Tabs */}
            <div className="bg-slate-50/80 dark:bg-[#0E131C]/60 px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-100 dark:border-slate-800/50 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-rose-400" />
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-emerald-400" />
                </div>
                <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                  Interactive Live Simulator
                </span>
              </div>

              {/* Registrar Selector Tabs */}
              <div className="flex items-center gap-1 bg-slate-200/60 dark:bg-[#0E131C] p-1 rounded-xl">
                {SAMPLE_IPOS.map((ipo, idx) => (
                  <button
                    key={ipo.id}
                    onClick={() => {
                      setSelectedIpoIndex(idx);
                      handleSimulateCheck();
                    }}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all ${
                      selectedIpoIndex === idx
                        ? 'bg-white dark:bg-[#151C28] text-blue-600 dark:text-blue-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {ipo.registrarTag}
                  </button>
                ))}
              </div>
            </div>

            {/* Simulator Interactive Body */}
            <div className="p-5 sm:p-7 space-y-6">
              {/* Header Info */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/50">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded">
                      {activeIpo.issueType}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Registrar: {activeIpo.registrar}</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {activeIpo.name}
                  </h3>
                </div>

                {/* Simulate Check Button */}
                <button
                  onClick={handleSimulateCheck}
                  disabled={isSimulating}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold shadow-sm shadow-blue-500/20 transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin' : ''}`} />
                  {isSimulating ? 'Scanning Gateway...' : 'Simulate 1-Click Check'}
                </button>
              </div>

              {/* Animated Progress Bar */}
              {isSimulating && (
                <div className="space-y-1.5 animate-fadeIn">
                  <div className="flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <span>Querying official registrar gateway...</span>
                    <span>{simulatedProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 transition-all duration-300"
                      style={{ width: `${simulatedProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* 4 Mock Family Outcome Cards (Borderless on mobile) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {activeIpo.results.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-2xl transition-all duration-300 sm:border ${
                      isSimulating
                        ? 'bg-slate-50/50 dark:bg-[#0E131C]/40 sm:border-slate-200 sm:dark:border-slate-800 opacity-60'
                        : item.status === 'allotted'
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 sm:border-emerald-200/80 sm:dark:border-emerald-800/40 shadow-sm'
                        : 'bg-slate-50/80 dark:bg-[#0E131C] sm:border-slate-200/60 sm:dark:border-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 font-medium">
                        {item.maskedPan}
                      </span>
                      {item.status === 'allotted' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
                          <Check className="w-3 h-3" /> Allotted
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                          Not Allotted
                        </span>
                      )}
                    </div>

                    <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate mb-1">
                      {item.name}
                    </h4>

                    <div className="text-xs mt-3 pt-3 border-t border-slate-200/60 dark:border-slate-800/50 space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400 dark:text-slate-500">Allotment</span>
                        <span className={`font-semibold ${item.status === 'allotted' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>
                          {item.shares}
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400 dark:text-slate-500">Amount</span>
                        <span className="font-mono text-slate-700 dark:text-slate-300 font-medium">{item.bid}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Status Footer */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-2">
                <span className="flex items-center gap-1.5 font-mono text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Direct JSON payload parsed in 1.4s • Zero CAPTCHAs required
                </span>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  Switch tabs above to preview KFintech, Link Intime & Bigshare formats
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Comparison: The Old Registrar Nightmare vs TrackIPO */}
      <section id="comparison" className="py-20 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full">
            Why We Built TrackIPO
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Stop Suffering through Registrar Portals
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            The traditional allotment checking experience is stuck in 2005. Here is how TrackIPO modernizes it.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Old Way (Borderless on mobile) */}
          <div className="p-6 sm:p-8 rounded-3xl bg-rose-50/50 dark:bg-rose-950/20 sm:border sm:border-rose-200/60 sm:dark:border-rose-900/40 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-900/40 flex items-center justify-center text-rose-600 dark:text-rose-400">
                <XCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-rose-950 dark:text-rose-200">The Old Registrar Way</h3>
                <p className="text-xs text-rose-700/80 dark:text-rose-400">Manual, stressful, and repetitive</p>
              </div>
            </div>

            <ul className="space-y-3.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <span className="text-rose-600 dark:text-rose-400 font-bold mt-0.5">✕</span>
                <span>Typing 10+ family PAN numbers one-by-one from WhatsApp chats or notes</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-rose-600 dark:text-rose-400 font-bold mt-0.5">✕</span>
                <span>Solving illegible, distorted image CAPTCHAs that fail repeatedly</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-rose-600 dark:text-rose-400 font-bold mt-0.5">✕</span>
                <span>Suffering through 504 Gateway Timeouts during peak midnight traffic</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-rose-600 dark:text-rose-400 font-bold mt-0.5">✕</span>
                <span>Zero history or audit log of past lot allocations and refunds</span>
              </li>
            </ul>
          </div>

          {/* TrackIPO Way (Borderless on mobile) */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#151C28] sm:border sm:border-blue-500/30 shadow-lg shadow-blue-500/5 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">The TrackIPO Way</h3>
                <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">Instant, automated, and encrypted</p>
              </div>
            </div>

            <ul className="space-y-3.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>Store your entire family portfolio once in an AES-256 encrypted vault</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>Zero CAPTCHAs via direct reverse-engineered registrar API connections</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>Parallel batch queries check up to 15 PANs simultaneously in &lt; 2 seconds</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>One-click CSV spreadsheet export for your taxes and portfolio records</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Registrars Coverage Section */}
      <section id="registrars" className="py-20 bg-white dark:bg-[#0E131C] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-mono font-bold tracking-widest uppercase text-cyan-700 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/40 px-3 py-1 rounded-full">
              Registrar Architecture
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              Direct Gateway to Over 97% of IPOs
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Reverse-engineered direct pipelines eliminate third-party delays and downtime.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-slate-50/60 dark:bg-[#151C28] sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 space-y-4 hover:shadow-md transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-950/60 flex items-center justify-center text-blue-700 dark:text-blue-300 font-black text-lg">
                K
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                KFin Technologies
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Direct AWS API Gateway connection. Effortlessly parses major issues like Swiggy, LG Electronics, and SME boards with zero CAPTCHA prompts.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> 16 Live Issues Synced
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-slate-50/60 dark:bg-[#151C28] sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 space-y-4 hover:shadow-md transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-black text-lg">
                L
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                MUFG Link Intime
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Direct WebMethod AES-128 token authentication. Handles heavy-hitting Mainboard issues like Tata Tech, Waaree Energies, and NTPC Green.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> 6 Live Issues Synced
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-slate-50/60 dark:bg-[#151C28] sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 space-y-4 hover:shadow-md transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-cyan-100 dark:bg-cyan-950/60 flex items-center justify-center text-cyan-700 dark:text-cyan-300 font-black text-lg">
                B
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                Bigshare Services
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Direct JSON endpoint integration (`FetchIpodetails`). Instant allotment queries across SME high-growth and industrial issues with 0 CAPTCHA.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> 9 Live Issues Synced
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modern Feature Grid (Borderless on mobile) */}
      <section id="features" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 px-3 py-1 rounded-full">
            Engineered for Precision
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Everything Built for Serious Retail Investors
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Built from scratch to optimize every phase of your IPO subscription workflow.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-7 rounded-3xl bg-white dark:bg-[#151C28] shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:shadow-none sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 space-y-3">
            <Users className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">One-Click Multi-PAN Engine</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Store 1 to 15 family member PANs once. When allotment is finalized, verify every family demat simultaneously in under two seconds.
            </p>
          </div>

          <div className="p-7 rounded-3xl bg-white dark:bg-[#151C28] shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:shadow-none sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 space-y-3">
            <Lock className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">AES-256 Fernet Vault</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Every PAN is encrypted with military-grade AES-256 Fernet keys before touching storage. Your family tax IDs are never stored in plain text.
            </p>
          </div>

          <div className="p-7 rounded-3xl bg-white dark:bg-[#151C28] shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:shadow-none sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 space-y-3">
            <Zap className="w-8 h-8 text-amber-500 dark:text-amber-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Zero CAPTCHA Friction</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Our direct backend gateways bypass traditional web CAPTCHA forms, allowing rapid automated checks without frustrating image grids.
            </p>
          </div>

          <div className="p-7 rounded-3xl bg-white dark:bg-[#151C28] shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:shadow-none sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 space-y-3">
            <Server className="w-8 h-8 text-cyan-600 dark:text-cyan-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Automated Registrar Sync</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Continuous background workers automatically scan registrar servers every 6 hours, detecting newly released allotment lists instantly.
            </p>
          </div>

          <div className="p-7 rounded-3xl bg-white dark:bg-[#151C28] shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:shadow-none sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 space-y-3">
            <Download className="w-8 h-8 text-rose-500 dark:text-rose-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Permanent Audit History & CSV</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Keep a clean historical record of past applications, lots won, and refund statuses. Export to CSV for tax and portfolio tracking.
            </p>
          </div>

          <div className="p-7 rounded-3xl bg-white dark:bg-[#151C28] shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:shadow-none sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 space-y-3">
            <Smartphone className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Mobile-Optimized PWA</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Optimized for smartphone screens with thumb-friendly bottom navigation, card views, and instant reactive status notifications.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive FAQ Accordion (Borderless on mobile) */}
      <section id="faq" className="py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center space-y-3">
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
            Clear Answers
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-white dark:bg-[#151C28] shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-none sm:border sm:border-slate-200/80 sm:dark:border-slate-800/60 overflow-hidden transition-all"
            >
              <button
                onClick={() => setOpenFaqIndex(openFaqIndex === idx ? -1 : idx)}
                className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
              >
                <span className="text-sm font-bold text-slate-900 dark:text-white">{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                    openFaqIndex === idx ? 'rotate-180 text-blue-600 dark:text-blue-400' : ''
                  }`}
                />
              </button>
              {openFaqIndex === idx && (
                <div className="px-5 pb-5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800/50 pt-3 animate-fadeIn">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA Card */}
      <section className="py-20 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl p-8 sm:p-14 bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-700 text-white shadow-xl shadow-blue-500/20 text-center space-y-6 overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.15),transparent_70%)]" />

          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight max-w-2xl mx-auto">
            Ready to Check All Family PANs in 1 Click?
          </h2>

          <p className="max-w-xl mx-auto text-xs sm:text-sm text-blue-100">
            Join hundreds of Indian retail investors who save time every IPO season. 100% free forever.
          </p>

          <div className="pt-2 max-w-sm mx-auto space-y-3">
            {user ? (
              <Link
                to="/ipos"
                className="w-full py-3.5 px-6 rounded-2xl bg-white text-blue-900 hover:bg-blue-50 font-black text-sm shadow-lg transition flex items-center justify-center gap-2 active:scale-95"
              >
                <span>Launch TrackIPO Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <div className="space-y-2.5">
                <div className="bg-white dark:bg-[#151C28] p-1.5 rounded-2xl shadow-xl">
                  <GoogleLoginButton text="Sign up with Google" />
                </div>
                <div>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-1.5 text-xs text-white/90 hover:text-white font-semibold underline underline-offset-4 transition"
                  >
                    <span>Or register with email</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}
            <div className="text-[11px] text-blue-100">
              No credit card • No setup fees • Instant access
            </div>
          </div>
        </div>
      </section>

      {/* Modern Clean Footer */}
      <footer className="border-t border-slate-200/60 dark:border-slate-800/40 bg-white dark:bg-[#0E131C] py-12 text-slate-500 dark:text-slate-400 text-xs transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-xs">
              T
            </div>
            <span className="font-bold text-slate-900 dark:text-white text-sm">TrackIPO</span>
            <span className="text-slate-400 dark:text-slate-500">— Direct Multi-PAN Allotment Platform</span>
          </div>

          <div className="flex items-center gap-6 text-slate-600 dark:text-slate-400">
            <a href="#simulator" className="hover:text-blue-600 dark:hover:text-blue-400 transition">Simulator</a>
            <a href="#registrars" className="hover:text-blue-600 dark:hover:text-blue-400 transition">Registrars</a>
            <a href="#features" className="hover:text-blue-600 dark:hover:text-blue-400 transition">Features</a>
            {user ? (
              <Link to="/ipos" className="hover:text-blue-600 dark:hover:text-blue-400 transition">App</Link>
            ) : (
              <Link to="/login" className="hover:text-blue-600 dark:hover:text-blue-400 transition">Sign In</Link>
            )}
          </div>

          <div className="text-[11px] text-slate-400 dark:text-slate-500">
            Powered by FastAPI • Neon PostgreSQL • React
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
