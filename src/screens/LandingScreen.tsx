import React from 'react';
import { Shield, Check, Radar, ArrowRight, Monitor, Info, Cpu, BarChart3, Wallet, Activity } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';

interface FeatureItem {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}

const FEATURES: FeatureItem[] = [
  {
    icon: Radar,
    title: 'AI Market Scanner',
    description: 'Continuously scans 20+ futures pairs across multiple timeframes using model voting and technical indicators.',
  },
  {
    icon: Cpu,
    title: 'Signal Engine',
    description: 'Generates LONG / SHORT / NO_TRADE signals with entry zones, TP1–TP3 targets, stop-loss, and expiry.',
  },
  {
    icon: BarChart3,
    title: 'Performance Tracking',
    description: 'Logs every paper trade with win rate, realized PnL, and close reasons (TP1, TP2, TP3, SL, liquidation).',
  },
  {
    icon: Wallet,
    title: 'Paper Trading',
    description: 'Risk-free paper-trading environment with virtual USDT balance — no real money, no live execution.',
  },
  {
    icon: Shield,
    title: 'Capital Protection',
    description: 'Built-in stop-loss, break-even, and liquidation logic prioritize capital protection over speculative gains.',
  },
  {
    icon: Activity,
    title: 'Live Binance Feed',
    description: 'WebSocket ticker updates with automatic fallback to simulated data when the live feed is unavailable.',
  },
];

const STATS = [
  { label: 'Pairs scanned', value: '20+', sub: 'USDT futures pairs' },
  { label: 'Signal states', value: '6', sub: 'ACTIVE → CLOSED lifecycle' },
  { label: 'Take-profit tiers', value: '3', sub: 'TP1, TP2, TP3 partial exits' },
  { label: 'Execution mode', value: 'Paper only', sub: 'No real-money trading' },
];

export const LandingScreen: React.FC = () => {
  const { setScreen } = useCryptoStore();

  return (
    <div className="min-h-screen bg-[#090B0E] text-[#F1F5F9]">
      {/* Hero */}
      <section className="relative px-4 py-12 lg:px-6 lg:pt-20 lg:pb-24 overflow-hidden">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-center gap-8">
            <div className="lg:w-1/2 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Paper-Trading MVP — No Real Money
              </div>
              <h1 className="text-4xl lg:text-6xl font-bold tracking-tight text-white leading-tight">
                Futures Intelligence,<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
                  Zero Real Risk
                </span>
              </h1>
              <p className="text-lg lg:text-xl text-slate-400 leading-relaxed max-w-lg">
                AI-powered futures signal intelligence with a paper-trading-only execution layer. Scan markets,
                review signals, and manage virtual positions — no real capital at stake, no guaranteed profits.
              </p>
              <div className="flex flex-wrap gap-4">
                <button
                  onClick={() => setScreen('home')}
                  className="flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
                >
                  <ArrowRight className="h-4 w-4" /> Open the App
                </button>
                <button
                  onClick={() => setScreen('about')}
                  className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-5 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:border-slate-600 transition-colors"
                >
                  <Info className="h-4 w-4" /> About
                </button>
              </div>
            </div>
            <div className="lg:w-1/2 flex justify-center">
              <div className="relative w-full max-w-xs">
                <div className="absolute inset-0 bg-emerald-500/10 rounded-2xl blur-[40px]" />
                <div className="relative z-10 rounded-2xl border border-slate-700/60 bg-[#0B0E14]/60 backdrop-blur-md p-6 shadow-2xl overflow-hidden">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-emerald-400" />
                      <span className="text-[10px] font-semibold text-emerald-300">LIVE FEED</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">BTCUSDT • 15m</span>
                  </div>
                  <div className="space-y-3">
                    {[['BTCUSDT', '64,210.50', '+1.24%'], ['ETHUSDT', '3,412.80', '-0.42%'], ['SOLUSDT', '142.30', '+3.10%']].map((row) => (
                      <div key={row[0]} className="flex justify-between text-xs">
                        <span className="text-slate-400">{row[0]}</span>
                        <div className="flex items-end gap-1">
                          <span className="font-mono font-semibold text-white">{row[1]}</span>
                          <span className={row[2].startsWith('-') ? 'text-rose-400' : 'text-emerald-400'}>
                            {row[2]}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-4 border-t border-slate-800/50">
                    <div className="flex items-center justify-between text-[10px] text-slate-500 mb-2">
                      <span>Paper Balance</span>
                      <span className="font-mono font-semibold text-white">10,000.00 USDT</span>
                    </div>
                    <div className="w-full bg-slate-800/50 rounded-full h-1.5 overflow-hidden">
                      <div className="bg-gradient-to-r from-emerald-500 to-cyan-500 h-full w-3/4" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="border-y border-slate-800/50 bg-[#0B0E14]/40 px-4 py-8 lg:px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          {STATS.map((s) => (
            <div key={s.label} className="rounded-lg border border-slate-800 p-5 bg-[#090B0E]/50">
              <div className="text-2xl font-bold text-white">{s.value}</div>
              <div className="text-xs text-slate-400">{s.label}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">{s.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="px-4 py-16 lg:px-6 lg:py-24">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-white tracking-tight">Core Capabilities</h2>
            <p className="mt-4 text-slate-400 max-w-2xl mx-auto">
              Built for transparency and capital protection. Every signal is logged, every trade is paper-only,
              and every outcome is explainable.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-xl border border-slate-800/60 bg-[#0B0E14]/60 p-6 hover:border-emerald-500/40 transition-colors">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">{f.title}</h3>
                  <p className="mt-3 text-sm text-slate-400 leading-relaxed">{f.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dashboard Screenshots */}
      <section className="border-y border-slate-800/50 bg-[#0B0E14]/30 px-4 py-16 lg:px-6 lg:py-24">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl lg:text-4xl font-bold text-white tracking-tight">Dashboard Preview</h2>
            <p className="mt-4 text-slate-400 max-w-2xl mx-auto">
              Actual interface of the CRYPTO AI app. All views below are paper-trading only — no live orders,
              no real-money execution.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="rounded-2xl border border-slate-700/60 bg-[#090B0E] shadow-xl overflow-hidden">
              <div className="border-b border-slate-800/60 bg-[#0B0E14]/80 px-4 py-3 flex items-center justify-between">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Home Dashboard</span>
                <div className="flex gap-1.5">
                  {[1,2,3].map((i) => (
                    <div key={i} className="h-1.5 w-1.5 rounded-full bg-slate-700" />
                  ))}
                </div>
              </div>
              <div className="p-4 grid grid-cols-2 gap-3">
                {[['Paper Balance', '10,000.00 USDT', 'text-emerald-400'], ['Open Positions', '2', 'text-slate-300'], ['Win Rate', '0.0%', 'text-slate-400'], ['Realized PnL', '$0.00', 'text-slate-400']].map((row) => (
                  <div key={row[0]} className="bg-[#090B0E]/40 rounded-lg border border-slate-800 p-3">
                    <div className="text-[10px] text-slate-500 uppercase tracking-wider">{row[0]}</div>
                    <div className="mt-1 font-mono font-semibold text-white">{row[1]}</div>
                  </div>
                ))}
              </div>
              <div className="p-4">
                <div className="text-[10px] font-semibold text-slate-400 mb-2 uppercase tracking-wider">Live Signals</div>
                <div className="space-y-2">
                  {[['BTCUSDT', 'LONG', '64,210'], ['ETHUSDT', 'SHORT', '3,412'], ['SOLUSDT', 'NO TRADE', '142']].map((row) => (
                    <div key={row[0]} className="flex justify-between items-center px-2 py-2 rounded-lg border border-slate-800 bg-[#090B0E]/30">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-white">{row[0]}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">{row[1]}</span>
                      </div>
                      <span className="font-mono text-xs text-slate-300">{row[2]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-700/60 bg-[#090B0E] shadow-xl overflow-hidden">
              <div className="border-b border-slate-800/60 bg-[#0B0E14]/80 px-4 py-3 flex items-center justify-between">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Paper Trading</span>
                <div className="flex gap-1.5">
                  {[1,2,3].map((i) => (
                    <div key={i} className="h-1.5 w-1.5 rounded-full bg-slate-700" />
                  ))}
                </div>
              </div>
              <div className="p-4">
                <div className="text-[10px] font-semibold text-slate-400 mb-2 uppercase tracking-wider">Virtual Balance</div>
                <div className="font-mono text-2xl font-bold text-white mb-4">10,000.00 USDT</div>
                <div className="space-y-3">
                  {[
                    ['BTCUSDT LONG', '64,210.50', 'Open', 'text-emerald-300'],
                    ['ETHUSDT SHORT', '3,412.80', 'TP1 Hit', 'text-emerald-400'],
                    ['SOLUSDT LONG', '142.30', 'Closed — SL', 'text-rose-400'],
                  ].map((row) => (
                    <div key={row[0]} className="flex justify-between items-center px-3 py-2.5 rounded-lg border border-slate-800 bg-[#090B0E]/40">
                      <div>
                        <div className="font-mono text-xs text-white">{row[0]}</div>
                        <div className="text-[10px] text-slate-500">{row[1]}</div>
                      </div>
                      <span className={`text-[10px] font-semibold ${row[3]}`}>{row[2]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="mt-10 text-center">
            <button
              onClick={() => setScreen('home')}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-5 py-2.5 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-500/40 transition-colors"
            >
              <Monitor className="h-4 w-4" /> Launch Paper-Trading App
            </button>
          </div>
        </div>
      </section>

      {/* Paper Trading Explanation */}
      <section id="paper-trading" className="px-4 py-16 lg:px-6 lg:py-24">
        <div className="max-w-3xl mx-auto">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 p-6 mb-10">
            <div className="flex items-start gap-3 mb-3">
              <Shield className="h-5 w-5 shrink-0 text-amber-400 mt-0.5" />
              <h2 className="text-xl font-bold text-white">Paper Trading Only — No Real Money</h2>
            </div>
            <p className="text-sm text-amber-200 leading-relaxed">
              CRYPTO AI is a <strong>paper-trading (simulated) platform</strong>. All balances, positions, and
              trades are virtual. No real funds are deposited, no real orders are sent to any exchange, and
              <strong>real-money execution is disabled by design</strong>. You cannot lose or earn real money
              using this application.
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0">
                <Check className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Virtual capital</h3>
                <p className="text-sm text-slate-400">
                  Trade with a simulated USDT balance. Results illustrate strategy behavior, not actual returns.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0">
                <Check className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-white">No live exchange connection</h3>
                <p className="text-sm text-slate-400">
                  Binance data is used for market prices only (public ticker feed). No API keys, no wallet
                  access, no order placement on any exchange.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0">
                <Check className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Transparent logging</h3>
                <p className="text-sm text-slate-400">
                  Every signal, entry, take-profit, stop-loss, and close reason is permanently logged for
                  review. Nothing is hidden or backfilled.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Risk Disclosures */}
      <section id="risk" className="border-y border-slate-800/50 bg-[#0B0E14]/40 px-4 py-16 lg:px-6 lg:py-24">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold text-white tracking-tight">Important Risk Disclosures</h2>
            <p className="mt-4 text-slate-400 max-w-xl mx-auto">
              Read carefully before using the platform. Cryptocurrency futures trading involves substantial
              risk of loss.
            </p>
          </div>

          <div className="space-y-6 text-sm text-slate-400 leading-relaxed">
            <div className="rounded-lg border border-slate-800/60 bg-[#090B0E]/60 p-6">
              <h3 className="font-semibold text-white mb-2">Not financial advice</h3>
              <p>
                CRYPTO AI does not provide financial, investment, or trading advice. Signals are generated by
                automated models and heuristics for educational and analytical purposes only. You are solely
                responsible for your own decisions.
              </p>
            </div>
            <div className="rounded-lg border border-slate-800/60 bg-[#090B0E]/60 p-6">
              <h3 className="font-semibold text-white mb-2">No guaranteed profits or accuracy</h3>
              <p>
                We do not guarantee profits, win rates, signal accuracy, or any specific outcome. Past
                performance (including paper-trading results) is not indicative of future results. All
                trading involves risk, and you can lose your entire capital in live futures trading.
              </p>
            </div>
            <div className="rounded-lg border border-slate-800/60 bg-[#090B0E]/60 p-6">
              <h3 className="font-semibold text-white mb-2">Paper trading is not live trading</h3>
              <p>
                Paper-trading results are simulated and do not reflect real-market execution, slippage,
                liquidity, fees, or emotional factors. Success in paper trading does not imply success with
                real money.
              </p>
            </div>
            <div className="rounded-lg border border-slate-800/60 bg-[#090B0E]/60 p-6">
              <h3 className="font-semibold text-white mb-2">Futures trading risk</h3>
              <p>
                Cryptocurrency futures are highly volatile and often traded with leverage, which magnifies
                both gains and losses. Leveraged positions can be liquidated rapidly. Never trade capital
                you cannot afford to lose.
              </p>
            </div>
            <div className="rounded-lg border border-slate-800/60 bg-[#090B0E]/60 p-6">
              <h3 className="font-semibold text-white mb-2">No real-money execution</h3>
              <p>
                Real-money trading is disabled in this application. CRYPTO AI does not connect to your
                exchange account, does not hold funds, and does not place live orders.
              </p>
            </div>
          </div>

          <div className="mt-12 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-6">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" />
              <div>
                <h3 className="font-semibold text-white">Bottom line</h3>
                <p className="text-sm text-emerald-200 leading-relaxed">
                  CRYPTO AI is a learning and analysis tool for futures intelligence. It is not a broker,
                  exchange, or investment adviser. Use it to learn, test, and observe — never as a basis for
                  real-money commitments without independent research and professional advice.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
