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
  Search
} from 'lucide-react';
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
    <div className="min-h-screen bg-slate-50/60 text-slate-900 selection:bg-blue-600 selection:text-white font-sans antialiased overflow-x-hidden">
      {/* Light Theme Background Mesh & Grid */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[1100px] h-[550px] bg-gradient-to-b from-blue-100/70 via-indigo-50/40 to-transparent blur-[120px] rounded-full" />
        <div className="absolute top-[30%] -left-48 w-96 h-96 bg-cyan-100/50 blur-[100px] rounded-full" />
        <div className="absolute top-[60%] -right-48 w-96 h-96 bg-indigo-100/40 blur-[120px] rounded-full" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f060_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f060_1px,transparent_1px)] bg-[size:32px_32px]" />
      </div>

      {/* Sticky Modern SaaS Navbar */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 p-[1px] shadow-sm shadow-blue-500/20">
              <div className="w-full h-full bg-white rounded-[11px] flex items-center justify-center">
                <Flame className="w-4 h-4 text-blue-600 group-hover:scale-110 transition-transform" />
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xl font-black tracking-tight text-slate-900">
                Track<span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">IPO</span>
              </span>
              <span className="text-[10px] font-mono font-bold bg-blue-50 border border-blue-200 text-blue-700 px-2 py-0.5 rounded-full uppercase tracking-wider">
                Live
              </span>
            </div>
          </Link>

          {/* Desktop Nav Items */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-semibold text-slate-600">
            <a href="#simulator" className="hover:text-blue-600 transition-colors">Interactive Demo</a>
            <a href="#comparison" className="hover:text-blue-600 transition-colors">Comparison</a>
            <a href="#registrars" className="hover:text-blue-600 transition-colors">Registrars</a>
            <a href="#features" className="hover:text-blue-600 transition-colors">Features</a>
            <a href="#faq" className="hover:text-blue-600 transition-colors">FAQ</a>
          </nav>

          {/* Nav Right CTA */}
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-xs font-semibold text-slate-700 hover:text-blue-600 px-3 py-2 transition"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="relative group inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm shadow-blue-500/20 transition-all transform active:scale-95"
            >
              Get Started Free
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-14 pb-16 sm:pt-20 sm:pb-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          {/* Live Gateway Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-medium shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-emerald-700 font-bold">Direct Gateway Active:</span>
            <span>Link Intime • KFintech • Bigshare</span>
          </div>

          {/* Core Headline */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-slate-900 tracking-tight leading-[1.12] max-w-4xl mx-auto">
            Check All Family IPO Allotments in{' '}
            <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 bg-clip-text text-transparent">
              One Single Click.
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-600 font-normal leading-relaxed">
            Eliminate distorted CAPTCHAs, multiple browser tabs, and midnight registrar crashes. Store family PANs once and check everyone simultaneously in 1.4 seconds.
          </p>

          {/* Quick CTA Box */}
          <div className="pt-2 max-w-md mx-auto space-y-3">
            <div className="p-1.5 rounded-2xl bg-white border border-slate-200 shadow-md">
              <GoogleLoginButton text="Sign in instantly with Google" />
            </div>
            <div className="flex items-center justify-center gap-4 text-xs text-slate-500 pt-1">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> 100% Free
              </span>
              <span className="flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-blue-600" /> AES-256 Vault
              </span>
              <span className="flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-amber-600" /> Zero CAPTCHAs
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Live Demo Simulator Section */}
        <div id="simulator" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
          <div className="relative rounded-3xl bg-white border border-slate-200/90 shadow-xl shadow-slate-200/60 overflow-hidden">
            {/* Top Bar with Window Controls & Tabs */}
            <div className="bg-slate-50/90 px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-rose-400" />
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-emerald-400" />
                </div>
                <span className="text-xs font-mono font-semibold text-slate-500">
                  Interactive Live Simulator
                </span>
              </div>

              {/* Registrar Selector Tabs */}
              <div className="flex items-center gap-1 bg-slate-200/60 p-1 rounded-xl">
                {SAMPLE_IPOS.map((ipo, idx) => (
                  <button
                    key={ipo.id}
                    onClick={() => {
                      setSelectedIpoIndex(idx);
                      handleSimulateCheck();
                    }}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all ${
                      selectedIpoIndex === idx
                        ? 'bg-white text-blue-600 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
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
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {activeIpo.issueType}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">Registrar: {activeIpo.registrar}</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                    {activeIpo.name}
                  </h3>
                </div>

                {/* Simulate Check Button */}
                <button
                  onClick={handleSimulateCheck}
                  disabled={isSimulating}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm shadow-blue-500/20 active:scale-95 transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin' : ''}`} />
                  {isSimulating ? 'Scanning Gateway...' : 'Simulate 1-Click Check'}
                </button>
              </div>

              {/* Animated Progress Bar */}
              {isSimulating && (
                <div className="space-y-1.5 animate-fadeIn">
                  <div className="flex justify-between text-[11px] font-mono text-slate-500">
                    <span>Querying official registrar gateway...</span>
                    <span>{simulatedProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 transition-all duration-300"
                      style={{ width: `${simulatedProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* 4 Mock Family Outcome Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {activeIpo.results.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-2xl border transition-all duration-300 ${
                      isSimulating
                        ? 'bg-slate-50/50 border-slate-200 opacity-60'
                        : item.status === 'allotted'
                        ? 'bg-emerald-50/70 border-emerald-200 hover:border-emerald-300 shadow-sm shadow-emerald-500/5'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-mono text-slate-500 font-medium">
                        {item.maskedPan}
                      </span>
                      {item.status === 'allotted' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-full border border-emerald-200">
                          <Check className="w-3 h-3" /> Allotted
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                          Not Allotted
                        </span>
                      )}
                    </div>

                    <h4 className="text-xs font-bold text-slate-900 truncate mb-1">
                      {item.name}
                    </h4>

                    <div className="text-xs mt-3 pt-3 border-t border-slate-100 space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">Allotment</span>
                        <span className={`font-semibold ${item.status === 'allotted' ? 'text-emerald-700' : 'text-slate-600'}`}>
                          {item.shares}
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-400">Amount</span>
                        <span className="font-mono text-slate-700 font-medium">{item.bid}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Status Footer */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
                <span className="flex items-center gap-1.5 font-mono text-[11px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Direct JSON payload parsed in 1.4s • Zero CAPTCHAs required
                </span>
                <span className="text-[11px] text-slate-400">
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
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
            Why We Built TrackIPO
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Stop Suffering through Registrar Portals
          </h2>
          <p className="text-sm text-slate-600">
            The traditional allotment checking experience is stuck in 2005. Here is how TrackIPO modernizes it.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Old Way */}
          <div className="p-6 sm:p-8 rounded-3xl bg-rose-50/50 border border-rose-200/80 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-100 border border-rose-200 flex items-center justify-center text-rose-600">
                <XCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-rose-950">The Old Registrar Way</h3>
                <p className="text-xs text-rose-700/80">Manual, stressful, and repetitive</p>
              </div>
            </div>

            <ul className="space-y-3.5 text-xs text-slate-700">
              <li className="flex items-start gap-2.5">
                <span className="text-rose-600 font-bold mt-0.5">✕</span>
                <span>Typing 10+ family PAN numbers one-by-one from WhatsApp chats or notes</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-rose-600 font-bold mt-0.5">✕</span>
                <span>Solving illegible, distorted image CAPTCHAs that fail repeatedly</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-rose-600 font-bold mt-0.5">✕</span>
                <span>Suffering through 504 Gateway Timeouts during peak midnight traffic</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="text-rose-600 font-bold mt-0.5">✕</span>
                <span>Zero history or audit log of past lot allocations and refunds</span>
              </li>
            </ul>
          </div>

          {/* TrackIPO Way */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white border-2 border-blue-600/30 shadow-lg shadow-blue-500/5 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">The TrackIPO Way</h3>
                <p className="text-xs text-blue-600 font-medium">Instant, automated, and encrypted</p>
              </div>
            </div>

            <ul className="space-y-3.5 text-xs text-slate-700">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Store your entire family portfolio once in an AES-256 encrypted vault</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Zero CAPTCHAs via direct reverse-engineered registrar API connections</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Parallel batch queries check up to 15 PANs simultaneously in &lt; 2 seconds</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>One-click CSV spreadsheet export for your taxes and portfolio records</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Registrars Coverage Section */}
      <section id="registrars" className="py-20 border-y border-slate-200/80 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-mono font-bold tracking-widest uppercase text-cyan-700 bg-cyan-50 px-3 py-1 rounded-full border border-cyan-200">
              Registrar Architecture
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Direct Gateway to Over 97% of IPOs
            </h2>
            <p className="text-sm text-slate-600">
              Reverse-engineered direct pipelines eliminate third-party delays and downtime.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-slate-50/60 border border-slate-200 space-y-4 hover:border-blue-300 hover:bg-white hover:shadow-md transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 border border-blue-200 flex items-center justify-center text-blue-700 font-black text-lg">
                K
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                KFin Technologies
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Direct AWS API Gateway connection. Effortlessly parses major issues like Swiggy, LG Electronics, and SME boards with zero CAPTCHA prompts.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-mono text-emerald-700 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> 16 Live Issues Synced
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-slate-50/60 border border-slate-200 space-y-4 hover:border-indigo-300 hover:bg-white hover:shadow-md transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 border border-indigo-200 flex items-center justify-center text-indigo-700 font-black text-lg">
                L
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                MUFG Link Intime
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Direct WebMethod AES-128 token authentication. Handles heavy-hitting Mainboard issues like Tata Tech, Waaree Energies, and NTPC Green.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-mono text-emerald-700 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> 6 Live Issues Synced
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-slate-50/60 border border-slate-200 space-y-4 hover:border-cyan-300 hover:bg-white hover:shadow-md transition-all group">
              <div className="w-12 h-12 rounded-2xl bg-cyan-100 border border-cyan-200 flex items-center justify-center text-cyan-700 font-black text-lg">
                B
              </div>
              <h3 className="text-base font-bold text-slate-900 group-hover:text-cyan-600 transition-colors">
                Bigshare Services
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Direct JSON endpoint integration (`FetchIpodetails`). Instant allotment queries across SME high-growth and industrial issues with 0 CAPTCHA.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-mono text-emerald-700 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> 9 Live Issues Synced
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modern Bento Feature Grid */}
      <section id="features" className="py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
            Engineered for Precision
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Everything Built for Serious Retail Investors
          </h2>
          <p className="text-sm text-slate-600">
            Built from scratch to optimize every phase of your IPO subscription workflow.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="p-7 rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition space-y-3">
            <Users className="w-8 h-8 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900">One-Click Multi-PAN Engine</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Store 1 to 15 family member PANs once. When allotment is finalized, verify every family demat simultaneously in under two seconds.
            </p>
          </div>

          {/* Card 2 */}
          <div className="p-7 rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition space-y-3">
            <Lock className="w-8 h-8 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">AES-256 Fernet Vault</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Every PAN is encrypted with military-grade AES-256 Fernet keys before touching storage. Your family tax IDs are never stored in plain text.
            </p>
          </div>

          {/* Card 3 */}
          <div className="p-7 rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition space-y-3">
            <Zap className="w-8 h-8 text-amber-500" />
            <h3 className="text-base font-bold text-slate-900">Zero CAPTCHA Friction</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Our direct backend gateways bypass traditional web CAPTCHA forms, allowing rapid automated checks without frustrating image grids.
            </p>
          </div>

          {/* Card 4 */}
          <div className="p-7 rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition space-y-3">
            <Server className="w-8 h-8 text-cyan-600" />
            <h3 className="text-base font-bold text-slate-900">Automated Registrar Sync</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Continuous background workers automatically scan registrar servers every 6 hours, detecting newly released allotment lists instantly.
            </p>
          </div>

          {/* Card 5 */}
          <div className="p-7 rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition space-y-3">
            <Download className="w-8 h-8 text-rose-500" />
            <h3 className="text-base font-bold text-slate-900">Permanent Audit History & CSV</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Keep a clean historical record of past applications, lots won, and refund statuses. Export to CSV for tax and portfolio tracking.
            </p>
          </div>

          {/* Card 6 */}
          <div className="p-7 rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition space-y-3">
            <Smartphone className="w-8 h-8 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">Mobile-Optimized PWA</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Optimized for smartphone screens with thumb-friendly bottom navigation, card views, and instant reactive status notifications.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive FAQ Accordion */}
      <section id="faq" className="py-20 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center space-y-3">
          <span className="text-xs font-mono font-bold tracking-widest uppercase text-slate-600 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
            Clear Answers
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden transition-all"
            >
              <button
                onClick={() => setOpenFaqIndex(openFaqIndex === idx ? -1 : idx)}
                className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition"
              >
                <span className="text-sm font-bold text-slate-900">{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                    openFaqIndex === idx ? 'rotate-180 text-blue-600' : ''
                  }`}
                />
              </button>
              {openFaqIndex === idx && (
                <div className="px-5 pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3 animate-fadeIn">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* High-Converting Bottom CTA Card */}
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
            <div className="bg-white p-1.5 rounded-2xl shadow-lg">
              <GoogleLoginButton text="Sign up with Google" />
            </div>
            <div className="text-[11px] text-blue-100">
              No credit card • No setup fees • Instant access
            </div>
          </div>
        </div>
      </section>

      {/* Modern Clean Footer */}
      <footer className="border-t border-slate-200 bg-white py-12 text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-xs">
              T
            </div>
            <span className="font-bold text-slate-900 text-sm">TrackIPO</span>
            <span className="text-slate-500">— Direct Multi-PAN Allotment Platform</span>
          </div>

          <div className="flex items-center gap-6 text-slate-600">
            <a href="#simulator" className="hover:text-blue-600 transition">Simulator</a>
            <a href="#registrars" className="hover:text-blue-600 transition">Registrars</a>
            <a href="#features" className="hover:text-blue-600 transition">Features</a>
            <Link to="/login" className="hover:text-blue-600 transition">Sign In</Link>
          </div>

          <div className="text-[11px] text-slate-400">
            Powered by FastAPI • Neon PostgreSQL • React
          </div>
        </div>
      </footer>
    </div>
  );
};
