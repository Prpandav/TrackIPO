import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap,
  Users,
  CheckCircle2,
  Lock,
  ArrowRight,
  Server,
  Download,
  Sparkles,
  Smartphone,
  Check,
  ChevronDown,
  RefreshCw,
  XCircle,
  Sun,
  Moon,
  Shield,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { GoogleLoginButton } from '../components/GoogleLoginButton';
import { BrandLogo, Card, Badge, Button, buttonClasses, ProgressBar, Avatar } from '../components/ui';
import { cn } from '../utils/format';

const SAMPLE_IPOS = [
  {
    id: 'swiggy',
    name: 'SWIGGY LIMITED',
    registrar: 'Link Intime',
    registrarTag: 'Link Intime',
    issueType: 'Mainboard',
    results: [
      { name: 'Rahul Sharma (Self)', maskedPan: 'ABCDE••••F', status: 'allotted', shares: '30 sh · 1 lot', bid: '₹11,700' },
      { name: 'Priya Sharma (Spouse)', maskedPan: 'BCDEF••••G', status: 'allotted', shares: '30 sh · 1 lot', bid: '₹11,700' },
      { name: 'Vikram Sharma (Brother)', maskedPan: 'CDEFG••••H', status: 'not_allotted', shares: '0 shares', bid: 'Refund' },
      { name: 'Anita Sharma (Mother)', maskedPan: 'DEFGH••••J', status: 'allotted', shares: '30 sh · 1 lot', bid: '₹11,700' },
    ],
  },
  {
    id: 'tatatech',
    name: 'TATA TECHNOLOGIES LTD',
    registrar: 'KFintech',
    registrarTag: 'KFintech',
    issueType: 'Mainboard',
    results: [
      { name: 'Rahul Sharma (Self)', maskedPan: 'ABCDE••••F', status: 'allotted', shares: '30 sh · 1 lot', bid: '₹15,000' },
      { name: 'Priya Sharma (Spouse)', maskedPan: 'BCDEF••••G', status: 'not_allotted', shares: '0 shares', bid: 'Refund' },
      { name: 'Vikram Sharma (Brother)', maskedPan: 'CDEFG••••H', status: 'allotted', shares: '30 sh · 1 lot', bid: '₹15,000' },
      { name: 'Anita Sharma (Mother)', maskedPan: 'DEFGH••••J', status: 'not_allotted', shares: '0 shares', bid: 'Refund' },
    ],
  },
  {
    id: 'vanselectro',
    name: 'VANS ELECTROENG. LTD',
    registrar: 'Bigshare',
    registrarTag: 'Bigshare',
    issueType: 'SME',
    results: [
      { name: 'Rahul Sharma (Self)', maskedPan: 'ABCDE••••F', status: 'not_allotted', shares: '0 shares', bid: 'Refund' },
      { name: 'Priya Sharma (Spouse)', maskedPan: 'BCDEF••••G', status: 'allotted', shares: '1,200 sh · 1 lot', bid: '₹1,26,000' },
      { name: 'Vikram Sharma (Brother)', maskedPan: 'CDEFG••••H', status: 'not_allotted', shares: '0 shares', bid: 'Refund' },
      { name: 'Anita Sharma (Mother)', maskedPan: 'DEFGH••••J', status: 'not_allotted', shares: '0 shares', bid: 'Refund' },
    ],
  },
];

const REGISTRARS = [
  {
    initial: 'K',
    name: 'KFin Technologies',
    tone: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
    description:
      'Direct AWS API Gateway integration. Covers major issues like Swiggy, LG Electronics, and SME boards with zero CAPTCHAs.',
    status: '16 Live Issues',
  },
  {
    initial: 'L',
    name: 'MUFG Link Intime',
    tone: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
    description:
      'Direct WebMethod AES-128 token flow. Handles heavy Mainboard issues like Tata Tech, Waaree Energies, and NTPC Green.',
    status: '6 Live Issues',
  },
  {
    initial: 'B',
    name: 'Bigshare Services',
    tone: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
    description:
      'Direct JSON endpoint (FetchIpodetails). Instant status checks across high-growth SME and industrial issues.',
    status: '9 Live Issues',
  },
];

const FEATURES = [
  {
    icon: Users,
    iconTone: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
    title: 'Multi-PAN Engine',
    description: 'Save 15+ family PANs once and check everyone in under 2 seconds.',
  },
  {
    icon: Lock,
    iconTone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    title: 'Fernet Vault',
    description: 'Encrypted with Fernet keys before storage. Never plain text.',
  },
  {
    icon: Zap,
    iconTone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    title: 'Zero CAPTCHAs',
    description: 'Direct registrar APIs skip distorted image grids completely.',
  },
  {
    icon: Server,
    iconTone: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400',
    title: 'Auto Registrar Sync',
    description: 'Background jobs refresh IPO lists every 6 hours automatically.',
  },
  {
    icon: Download,
    iconTone: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
    title: 'History & CSV Export',
    description: 'Permanent audit trail of lots won and refunds, exportable anytime.',
  },
  {
    icon: Smartphone,
    iconTone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
    title: 'Mobile-First PWA',
    description: 'Thumb-friendly navigation built for fast checks on your phone.',
  },
];

const FAQS = [
  {
    q: 'Is TrackIPO really 100% free?',
    a: 'Yes, completely free forever with no paywalls, subscriptions, or ads for retail investors and family portfolios.',
  },
  {
    q: 'How does it work without CAPTCHAs?',
    a: 'TrackIPO talks directly to the official public API endpoints that registrars expose for mobile and partner apps, delivering fast responses with zero image grids.',
  },
  {
    q: 'Is storing family PAN cards safe?',
    a: 'Every PAN is encrypted using Fernet authenticated encryption (AES-128-CBC + HMAC-SHA256) before hitting PostgreSQL. PANs are never logged in plain text or shared with third parties.',
  },
  {
    q: 'Which registrars are supported?',
    a: 'KFin Technologies, MUFG Link Intime, and Bigshare Services — covering over 97% of Mainboard and SME IPOs in India.',
  },
];

export const LandingPage = () => {
  const { isDark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const [selectedIpoIndex, setSelectedIpoIndex] = useState(0);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulatedProgress, setSimulatedProgress] = useState(100);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const timersRef = useRef([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  const activeIpo = SAMPLE_IPOS[selectedIpoIndex];

  const handleSimulateCheck = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
    setIsSimulating(true);
    setSimulatedProgress(22);

    timersRef.current.push(
      setTimeout(() => setSimulatedProgress(62), 260),
      setTimeout(() => setSimulatedProgress(92), 580),
      setTimeout(() => {
        setSimulatedProgress(100);
        setIsSimulating(false);
      }, 900)
    );
  };

  return (
    <div className="min-h-[100dvh] bg-canvas-light dark:bg-canvas-dark text-slate-900 dark:text-slate-100 selection:bg-blue-600 selection:text-white overflow-x-hidden transition-colors">
      {/* Ambient Background */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[440px] bg-gradient-to-b from-blue-200/60 via-indigo-100/35 to-transparent dark:from-blue-900/20 dark:via-indigo-950/15 blur-[110px] rounded-full" />
        <div className="absolute inset-0 bg-dot-grid opacity-65" />
      </div>

      {/* Compact Mobile-First Sticky Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/85 dark:bg-canvas-dark/85 border-b border-slate-200/70 dark:border-slate-800/80 pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          <Link to="/" className="shrink-0">
            <BrandLogo showBadge size="sm" className="sm:hidden" />
            <BrandLogo showBadge size="md" className="hidden sm:inline-flex" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <a href="#simulator" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Demo</a>
            <a href="#registrars" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Registrars</a>
            <a href="#features" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Features</a>
            <a href="#faq" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="h-9 w-9 inline-flex items-center justify-center rounded-full border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-surface-dark text-slate-600 dark:text-slate-300 active:scale-95 transition"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <Link
                to="/ipos"
                className={buttonClasses({ variant: 'gradient', size: 'sm', className: 'rounded-full sm:rounded-xl' })}
              >
                {user.is_admin && <Shield className="w-3.5 h-3.5 hidden sm:inline" />}
                <span>Open App</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <Link
                to="/login"
                className={buttonClasses({ variant: 'gradient', size: 'sm', className: 'rounded-full sm:rounded-xl' })}
              >
                <span>Sign In</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Above-the-Fold Mobile Hero */}
      <section className="pt-8 pb-10 sm:pt-16 sm:pb-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-surface-dark border border-slate-200/90 dark:border-slate-800 shadow-card dark:shadow-none text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-emerald-700 dark:text-emerald-400">Live Gateways</span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span>KFintech • Link Intime • Bigshare</span>
          </div>

          <h1 className="text-[32px] sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight leading-[1.08]">
            Check Every Family IPO in{' '}
            <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 dark:from-blue-400 dark:via-indigo-400 dark:to-cyan-400 bg-clip-text text-transparent">
              One Tap.
            </span>
          </h1>

          <p className="max-w-xl mx-auto text-[14px] sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            No CAPTCHAs, no juggling 10 browser tabs. Save family PANs once in an encrypted vault and check allotments in 1.4 seconds.
          </p>

          <div className="pt-1 max-w-sm mx-auto space-y-2.5">
            {user ? (
              <Link
                to="/ipos"
                className={buttonClasses({
                  variant: 'gradient',
                  size: 'lg',
                  fullWidth: true,
                  className: 'h-[52px] rounded-2xl text-[15px]',
                })}
              >
                <span>Open IPO Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <div className="p-1.5 rounded-2xl bg-white dark:bg-surface-dark border border-slate-200/80 dark:border-slate-800 shadow-card-hover dark:shadow-none">
                  <GoogleLoginButton text="Continue with Google" />
                </div>
                <Link
                  to="/register"
                  className={buttonClasses({
                    variant: 'secondary',
                    size: 'lg',
                    fullWidth: true,
                    className: 'rounded-2xl',
                  })}
                >
                  <span>Create Free Account</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}

            <div className="flex items-center justify-center gap-4 text-[11px] font-medium text-slate-500 dark:text-slate-400 pt-1.5">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Free
              </span>
              <span className="inline-flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-blue-500" /> Fernet Encrypted
              </span>
              <span className="inline-flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-amber-500" /> No CAPTCHA
              </span>
            </div>
          </div>
        </div>

        {/* Live Simulator Preview (sleek phone-list look on mobile) */}
        <div id="simulator" className="max-w-4xl mx-auto px-4 sm:px-6 mt-9 sm:mt-14 scroll-mt-20">
          <Card padding="none" className="rounded-[26px] overflow-hidden shadow-elevated dark:shadow-none">
            <div className="px-4 py-3 bg-slate-50 dark:bg-canvas-dark/70 border-b border-slate-200/75 dark:border-slate-800 space-y-2.5 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-mono font-bold text-slate-600 dark:text-slate-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Live Demo Preview
                </span>
                <Badge tone="brand" size="xs" mono uppercase className="sm:hidden">
                  {activeIpo.issueType}
                </Badge>
              </div>

              <div
                role="tablist"
                aria-label="Registrar format preview"
                className="grid grid-cols-3 gap-1 bg-slate-200/70 dark:bg-surface-subtle-dark p-1 rounded-xl"
              >
                {SAMPLE_IPOS.map((ipo, idx) => (
                  <button
                    key={ipo.id}
                    type="button"
                    role="tab"
                    aria-selected={selectedIpoIndex === idx}
                    onClick={() => {
                      setSelectedIpoIndex(idx);
                      handleSimulateCheck();
                    }}
                    className={cn(
                      'px-2 py-1.5 text-[11px] font-bold rounded-lg transition-all truncate',
                      selectedIpoIndex === idx
                        ? 'bg-white dark:bg-surface-dark text-blue-600 dark:text-blue-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    )}
                  >
                    {ipo.registrarTag}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="hidden sm:flex items-center gap-2 mb-1">
                    <Badge tone="brand" size="xs" mono uppercase>{activeIpo.issueType}</Badge>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{activeIpo.registrar}</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {activeIpo.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 sm:hidden mt-0.5">
                    Registrar: {activeIpo.registrar}
                  </p>
                </div>

                <Button
                  variant="gradient"
                  size="md"
                  onClick={handleSimulateCheck}
                  disabled={isSimulating}
                  className="w-full sm:w-auto rounded-xl"
                >
                  <RefreshCw className={cn('w-3.5 h-3.5', isSimulating && 'animate-spin')} />
                  <span>{isSimulating ? 'Scanning...' : 'Simulate 1-Tap Check'}</span>
                </Button>
              </div>

              {isSimulating && (
                <div className="space-y-1.5 animate-fade-in">
                  <div className="flex justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>Querying {activeIpo.registrar}...</span>
                    <span>{simulatedProgress}%</span>
                  </div>
                  <ProgressBar value={simulatedProgress} size="sm" />
                </div>
              )}

              {/* Compact Native Rows on Mobile, Grid on Desktop */}
              <div className="rounded-2xl border border-slate-200/75 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/80 sm:border-0 sm:divide-y-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-3 overflow-hidden">
                {activeIpo.results.map((item) => {
                  const isAllotted = item.status === 'allotted';
                  return (
                    <div
                      key={item.name}
                      className={cn(
                        'px-3.5 py-3 flex items-center justify-between gap-2 sm:flex-col sm:items-stretch sm:p-4 sm:rounded-2xl sm:border transition-all',
                        isSimulating ? 'opacity-50' : 'opacity-100',
                        isAllotted
                          ? 'bg-emerald-50/55 dark:bg-emerald-500/10 sm:border-emerald-200/80 sm:dark:border-emerald-500/25'
                          : 'bg-white dark:bg-canvas-dark/60 sm:bg-slate-50/80 sm:border-slate-200/80 sm:dark:border-slate-800/80'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          name={item.name}
                          maxLength={1}
                          size="sm"
                          tone={isAllotted ? 'success' : 'neutral'}
                          className="sm:hidden"
                        />
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.name}
                          </h3>
                          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 block">
                            {item.maskedPan}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0 sm:text-left sm:mt-3 sm:pt-2.5 sm:border-t sm:border-slate-200/60 sm:dark:border-slate-800/70 sm:flex sm:items-center sm:justify-between">
                        {isAllotted ? (
                          <Badge tone="success" size="xs" uppercase>
                            <Check className="w-3 h-3" /> Allotted
                          </Badge>
                        ) : (
                          <Badge tone="neutral" size="xs" uppercase>
                            Missed
                          </Badge>
                        )}
                        <span
                          className={cn(
                            'block text-[10px] font-mono font-semibold mt-0.5 sm:mt-0 tabular-nums',
                            isAllotted ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-400'
                          )}
                        >
                          {isAllotted ? item.shares : item.bid}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Old vs TrackIPO Compact Comparison */}
      <section className="py-10 sm:py-16 max-w-5xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-5">
          <Card padding="md" className="rounded-[22px] bg-rose-50/55 dark:bg-rose-500/5 border-rose-200/70 dark:border-rose-500/20 space-y-3">
            <div className="flex items-center gap-2.5">
              <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
              <h2 className="text-sm sm:text-base font-extrabold text-rose-950 dark:text-rose-200">
                Old Registrar Portals
              </h2>
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <li>• Typing family PANs one by one from WhatsApp</li>
              <li>• Broken image CAPTCHAs and 504 timeouts at midnight</li>
              <li>• Zero history of past allotments or refunds</li>
            </ul>
          </Card>

          <Card padding="md" className="rounded-[22px] border-blue-200/90 dark:border-blue-500/30 space-y-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                The TrackIPO Way
              </h2>
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>Store family PANs once in an encrypted vault</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>Parallel batch checks in under 2 seconds, zero CAPTCHAs</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>Permanent history ledger & one-tap CSV export</span>
              </li>
            </ul>
          </Card>
        </div>
      </section>

      {/* Registrars — Swipe Carousel on Mobile, 3-col Grid on Desktop */}
      <section id="registrars" className="py-10 sm:py-16 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="space-y-1.5 sm:text-center">
            <Badge tone="cyan" mono uppercase>97%+ IPO Coverage</Badge>
            <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Direct Registrar Gateways
            </h2>
          </div>

          <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3 -mx-4 px-4 pb-2 md:mx-0 md:px-0 md:grid md:grid-cols-3 md:gap-5">
            {REGISTRARS.map((reg) => (
              <Card
                key={reg.name}
                padding="md"
                className="min-w-[82%] sm:min-w-[46%] md:min-w-0 snap-start rounded-[22px] space-y-3 shrink-0 md:shrink"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center font-black text-base', reg.tone)}>
                    {reg.initial}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    {reg.status}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">{reg.name}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {reg.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Compact 2-Column Mobile Feature Grid */}
      <section id="features" className="py-10 sm:py-16 max-w-6xl mx-auto px-4 sm:px-6 space-y-5 scroll-mt-16">
        <div className="space-y-1.5 sm:text-center">
          <Badge tone="purple" mono uppercase>Built for Speed</Badge>
          <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Everything in Your Pocket
          </h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Card key={feat.title} padding="sm" className="sm:p-6 rounded-[20px] space-y-2.5">
                <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', feat.iconTone)}>
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <h3 className="text-[13px] sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                  {feat.title}
                </h3>
                <p className="text-[11px] sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  {feat.description}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-10 sm:py-16 max-w-3xl mx-auto px-4 sm:px-6 space-y-5 scroll-mt-16">
        <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight sm:text-center">
          FAQ
        </h2>

        <Card padding="none" className="rounded-[22px] divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
          {FAQS.map((faq, idx) => {
            const open = openFaqIndex === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaqIndex(open ? -1 : idx)}
                  className="w-full px-4 py-4 text-left flex items-center justify-between gap-3 active:bg-slate-50 dark:active:bg-slate-800/40 transition-colors"
                >
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{faq.q}</span>
                  <ChevronDown
                    className={cn(
                      'w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200',
                      open && 'rotate-180 text-blue-600 dark:text-blue-400'
                    )}
                  />
                </button>
                {open && (
                  <div className="px-4 pb-4 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed animate-fade-in">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </Card>
      </section>

      {/* Bottom CTA */}
      <section className="py-10 sm:py-16 max-w-4xl mx-auto px-4 sm:px-6">
        <div className="rounded-[28px] p-7 sm:p-12 bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-700 text-white shadow-elevated text-center space-y-5">
          <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
            Check All Family PANs in One Tap
          </h2>
          <p className="text-xs sm:text-sm text-blue-100 max-w-md mx-auto">
            Free forever. Zero setup fees. Instant access from your phone.
          </p>
          <div className="max-w-xs mx-auto space-y-2.5">
            {user ? (
              <Link
                to="/ipos"
                className={buttonClasses({
                  variant: 'secondary',
                  size: 'lg',
                  fullWidth: true,
                  className: 'rounded-2xl bg-white text-blue-900 hover:bg-blue-50 border-0 shadow-lg dark:bg-white dark:text-blue-900 font-bold',
                })}
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                to="/register"
                className={buttonClasses({
                  variant: 'secondary',
                  size: 'lg',
                  fullWidth: true,
                  className: 'rounded-2xl bg-white text-blue-900 hover:bg-blue-50 border-0 shadow-lg dark:bg-white dark:text-blue-900 font-bold',
                })}
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-slate-200/70 dark:border-slate-800/80 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-5 font-medium">
            <a href="#simulator" className="hover:text-blue-600 dark:hover:text-blue-400">Demo</a>
            <a href="#registrars" className="hover:text-blue-600 dark:hover:text-blue-400">Registrars</a>
            <a href="#faq" className="hover:text-blue-600 dark:hover:text-blue-400">FAQ</a>
            <Link to={user ? '/ipos' : '/login'} className="hover:text-blue-600 dark:hover:text-blue-400">
              {user ? 'App' : 'Sign In'}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
