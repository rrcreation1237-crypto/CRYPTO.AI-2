import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  CandlestickChart,
  Compass,
  Cpu,
  Globe,
  LayoutDashboard,
  Mail,
  Menu,
  Radar,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { ScreenId } from '../types/trading';
import { formatPrice } from '../data/topPairs';

interface NavItem {
  id: ScreenId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'Core' | 'Intelligence' | 'Execution' | 'System' | 'Public';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home Dashboard', icon: LayoutDashboard, group: 'Core' },
  { id: 'signals', label: 'Live Signals', icon: ZapIconPlaceholder, group: 'Core' },
  { id: 'signal-details', label: 'Signal Details', icon: Compass, group: 'Core' },
  { id: 'charts', label: 'Advanced Charts', icon: CandlestickChart, group: 'Core' },
  { id: 'scanner', label: 'AI Market Scanner', icon: Radar, group: 'Intelligence' },
  { id: 'analysis', label: 'AI Analysis Centre', icon: Cpu, group: 'Intelligence' },
  { id: 'futures-overview', label: 'Futures Overview', icon: Activity, group: 'Intelligence' },
  { id: 'performance', label: 'Performance', icon: BarChart3, group: 'Intelligence' },
  { id: 'paper-trading', label: 'Paper Trading', icon: Wallet, group: 'Execution' },
  { id: 'research', label: 'Research Lab', icon: BookOpen, group: 'Execution' },
  { id: 'notifications', label: 'Notifications', icon: Bell, group: 'System' },
  { id: 'settings', label: 'Profile & Settings', icon: Settings, group: 'System' },
  { id: 'admin', label: 'Admin Dashboard', icon: ShieldCheck, group: 'System' },
  { id: 'landing', label: 'Landing Page', icon: Globe, group: 'Public' },
  { id: 'about', label: 'About', icon: Mail, group: 'Public' },
  { id: 'contact', label: 'Contact', icon: Shield, group: 'Public' },
];

function ZapIconPlaceholder({ className }: { className?: string }) {
  return <TrendingUp className={className} />;
}

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    screen,
    setScreen,
    tickers,
    selectedSymbol,
    setSelectedSymbol,
    feedMode,
    wsConnected,
    lastDataUpdate,
    unreadCount,
    user,
    switchUserRole,
    paperBalance,
    liveSignals,
  } = useCryptoStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeSignalsCount = liveSignals.filter((s) => s.direction !== 'NO_TRADE').length;
  const btc = tickers.find((t) => t.symbol === 'BTCUSDT') ?? tickers[0];
  const eth = tickers.find((t) => t.symbol === 'ETHUSDT') ?? tickers[1];

  const secondsSinceUpdate = Math.max(0, Math.floor((Date.now() - lastDataUpdate) / 1000));
  const isDataStale = secondsSinceUpdate > 10;
  const isFeedLive = feedMode === 'BINANCE_LIVE' && wsConnected && !isDataStale;

  const handleNav = (id: ScreenId) => {
    setScreen(id);
    setMobileMenuOpen(false);
  };

  const groups: NavItem['group'][] = ['Core', 'Intelligence', 'Execution', 'System', 'Public'];

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-[#0B0E14] border-r border-slate-800/80">
      <div>
        <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-wider text-white">CRYPTO AI</div>
              <div className="text-[10px] font-medium text-emerald-400 tracking-wide">
                FUTURES INTELLIGENCE
              </div>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="p-3 space-y-4 overflow-y-auto max-h-[calc(100vh-170px)]">
          {groups.map((grp) => (
            <div key={grp}>
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {grp}
              </div>
              <div className="space-y-0.5">
                {NAV_ITEMS.filter((n) => n.group === grp).map((item) => {
                  const Icon = item.icon;
                  const active = screen === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNav(item.id)}
                      className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-emerald-500/12 text-emerald-300 border border-emerald-500/25'
                          : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 ${
                            active ? 'text-emerald-400' : 'text-slate-500'
                          }`}
                        />
                        {item.label}
                      </span>
                      {item.id === 'signals' && activeSignalsCount > 0 && (
                        <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                          {activeSignalsCount}
                        </span>
                      )}
                      {item.id === 'notifications' && unreadCount > 0 && (
                        <span className="rounded-full bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-300">
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <div className="p-3 border-t border-slate-800/80 space-y-2">
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/8 p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            Paper-Trading MVP Lock
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
            Real-money execution disabled. Signals prioritize capital protection & transparent logging.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#090B0E] text-slate-100 overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0B0E14]/95 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 lg:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" />
              </button>

              {/* Live Market Strip */}
              <div className="hidden sm:flex items-center gap-4 text-xs">
                {[btc, eth].map((t) => (
                  <button
                    key={t.symbol}
                    onClick={() => {
                      setSelectedSymbol(t.symbol);
                      setScreen('charts');
                    }}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-1 transition-colors ${
                      selectedSymbol === t.symbol
                        ? 'border-slate-700 bg-slate-800/70'
                        : 'border-slate-800/80 bg-slate-900/50 hover:border-slate-700'
                    }`}
                  >
                    <span className="font-semibold text-slate-200">{t.baseAsset}/USDT</span>
                    <span className="font-mono-num font-semibold text-white">
                      ${formatPrice(t.price, t.symbol)}
                    </span>
                    <span
                      className={`font-mono-num text-[11px] font-semibold ${
                        t.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {t.change24h >= 0 ? '+' : ''}
                      {t.change24h.toFixed(2)}%
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Feed Status Badge */}
              <div
                className={`hidden md:flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  isFeedLive
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : isDataStale
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                    : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                }`}
                title={isFeedLive
                  ? `Binance Futures Live • updated ${secondsSinceUpdate}s ago`
                  : isDataStale
                  ? `Binance Futures STALE • last update ${secondsSinceUpdate}s ago`
                  : 'Simulated live feed with automatic fallback'}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full animate-pulse ${
                    isFeedLive
                      ? 'bg-emerald-400'
                      : isDataStale
                      ? 'bg-rose-400'
                      : 'bg-cyan-400'
                  }`}
                />
                {isFeedLive
                  ? `Binance Live • ${secondsSinceUpdate}s ago`
                  : isDataStale
                  ? `Binance STALE • ${secondsSinceUpdate}s ago`
                  : feedMode === 'BINANCE_LIVE'
                  ? 'Binance Reconnecting…'
                  : 'Simulated Feed'}
              </div>

              {/* Paper Balance Quick Pill */}
              <button
                onClick={() => setScreen('paper-trading')}
                className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-xs hover:border-slate-700"
              >
                <Wallet className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden sm:inline text-slate-400">Paper:</span>
                <span className="font-mono-num font-semibold text-white">
                  ${paperBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </button>

              {/* Notification Bell */}
              <button
                onClick={() => setScreen('notifications')}
                className="relative rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Role Switcher */}
              <button
                onClick={() => switchUserRole(user.role === 'TRADER' ? 'ADMIN' : 'TRADER')}
                className="hidden sm:flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:border-slate-700"
                title="Click to toggle Trader / Admin view"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {user.role}
              </button>
            </div>
          </div>
        </header>

        {/* Main View */}
        <main className="flex-1 p-4 lg:p-6 pb-20 lg:pb-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>

        {/* Footer Disclaimer */}
        <footer className="border-t border-slate-800/70 bg-[#0B0E14] px-4 py-3 text-[11px] text-slate-500 lg:px-6 mb-14 lg:mb-0">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span>
              CRYPTO AI v1.0 — Paper-Trading MVP. Educational & analytical intelligence only; no guaranteed profits.
            </span>
            <span className="text-slate-400">
              All historical wins & losses are permanently logged. Never trade without stop-loss protection.
            </span>
          </div>
        </footer>

        {/* Mobile Bottom Nav */}
        <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-slate-800 bg-[#0B0E14]/95 backdrop-blur-md py-2 lg:hidden">
          {[
            { id: 'home' as ScreenId, label: 'Home', icon: LayoutDashboard },
            { id: 'signals' as ScreenId, label: 'Signals', icon: TrendingUp },
            { id: 'charts' as ScreenId, label: 'Charts', icon: CandlestickChart },
            { id: 'scanner' as ScreenId, label: 'Scanner', icon: Radar },
            { id: 'paper-trading' as ScreenId, label: 'Paper', icon: Wallet },
          ].map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`flex flex-col items-center gap-0.5 px-2 py-0.5 text-[10px] font-medium ${
                  active ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
