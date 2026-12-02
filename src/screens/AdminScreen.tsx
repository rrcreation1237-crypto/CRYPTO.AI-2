import React from 'react';
import { Activity, Lock, ShieldAlert, ShieldCheck, Sliders } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { Panel } from '../components/Badges';

export const AdminScreen: React.FC = () => {
  const {
    governance,
    setGovernance,
    strategies,
    toggleStrategyStatus,
    auditLog,
    addAuditEntry,
    feedMode,
    wsConnected,
    tickers,
    liveSignals,
    user,
  } = useCryptoStore();

  const updateGov = <K extends keyof typeof governance>(
    key: K,
    value: (typeof governance)[K]
  ) => {
    setGovernance((prev) => ({ ...prev, [key]: value }));
    addAuditEntry({
      actor: user.name,
      action: `GOV_UPDATE_${String(key).toUpperCase()}`,
      target: 'SignalEngineGate',
      details: `Updated ${String(key)} to ${String(value)}`,
      severity: 'info',
    });
  };

  const noTradePct =
    liveSignals.length > 0
      ? Math.round(
          (liveSignals.filter((s) => s.direction === 'NO_TRADE').length /
            liveSignals.length) *
            100
        )
      : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Admin & AI Reliability Dashboard</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Model governance, automatic strategy suspension, confirmation gate calibration & immutable audit logs.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300">
          <Lock className="h-3.5 w-3.5" />
          Real-Money Execution Locked OFF
        </div>
      </div>

      {/* Platform Health Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Panel className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Market Data Feed</span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-1.5 text-sm font-bold text-white">
            {feedMode === 'BINANCE_LIVE' ? 'Binance Futures REST/WS' : 'Local Simulated Feed'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            WS Status: {wsConnected ? 'Connected' : 'Fallback Active'} • {tickers.length} pairs
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-slate-400">NO_TRADE Gate Rejection Rate</div>
          <div className="mt-1.5 font-mono-num text-2xl font-bold text-amber-300">
            {noTradePct}%
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Prevents weak/conflicting signals
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-slate-400">Suspended Strategies</div>
          <div className="mt-1.5 font-mono-num text-2xl font-bold text-rose-400">
            {strategies.filter((s) => s.status === 'SUSPENDED').length} / {strategies.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Auto-suspended if OOS PF &lt; {governance.autoSuspendProfitFactorBelow}
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs text-slate-400">Compliance Mode</div>
          <div className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            Paper MVP Verified
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            Zero deletion of losing records
          </div>
        </Panel>
      </div>

      {/* Signal Gate Controls + Strategy Management */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Panel className="lg:col-span-5 p-4 space-y-4">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-white">AI Signal Gate Calibration</h2>
          </div>

          <div className="space-y-3.5 text-xs">
            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span>Minimum Ensemble Score</span>
                <span className="font-mono-num font-bold">{governance.minSignalScore}/100</span>
              </div>
              <input
                type="range"
                min={50}
                max={90}
                value={governance.minSignalScore}
                onChange={(e) => updateGov('minSignalScore', Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span>Minimum Net Risk/Reward Floor</span>
                <span className="font-mono-num font-bold">{governance.minRiskReward}x</span>
              </div>
              <input
                type="range"
                min={1.0}
                max={3.0}
                step={0.1}
                value={governance.minRiskReward}
                onChange={(e) => updateGov('minRiskReward', Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span>Max ATR% Volatility Circuit Breaker</span>
                <span className="font-mono-num font-bold">{governance.maxVolatilityAtrPct}%</span>
              </div>
              <input
                type="range"
                min={1.5}
                max={6.0}
                step={0.2}
                value={governance.maxVolatilityAtrPct}
                onChange={(e) => updateGov('maxVolatilityAtrPct', Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>

            <label className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0B0E14] px-3 py-2.5 cursor-pointer">
              <span className="text-slate-200">Enforce NO_TRADE on Model Conflict</span>
              <input
                type="checkbox"
                checked={governance.enforceNoTradeOnModelConflict}
                onChange={(e) =>
                  updateGov('enforceNoTradeOnModelConflict', e.target.checked)
                }
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
          </div>
        </Panel>

        <Panel className="lg:col-span-7 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white">Strategy Governance & Auto-Suspension</h2>
          </div>

          <div className="space-y-2.5">
            {strategies.map((s) => (
              <div
                key={s.id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B0E14] p-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-white">{s.name}</div>
                  <div className="text-[11px] text-slate-400 font-mono-num">
                    OOS Win {s.outOfSampleWinRate}% • PF {s.profitFactor} • Max DD {s.maxDrawdownPct}%
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      s.status === 'ACTIVE'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : s.status === 'SUSPENDED'
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    {s.status}
                  </span>
                  {s.status !== 'SUSPENDED' ? (
                    <button
                      onClick={() =>
                        toggleStrategyStatus(
                          s.id,
                          'SUSPENDED',
                          'Manually suspended by Admin Governance'
                        )
                      }
                      className="rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-300 hover:bg-rose-500/20"
                    >
                      Suspend
                    </button>
                  ) : (
                    <button
                      onClick={() =>
                        toggleStrategyStatus(
                          s.id,
                          'MONITORING',
                          'Re-enabled under shadow monitoring'
                        )
                      }
                      className="rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] text-amber-300 hover:bg-amber-500/20"
                    >
                      Shadow Monitor
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* Immutable Audit Log */}
      <Panel className="p-4">
        <h2 className="text-sm font-bold text-white mb-3">System Reliability & Governance Audit Log</h2>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {auditLog.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 rounded-lg border border-slate-800/80 bg-[#0B0E14] px-3 py-2 text-xs"
            >
              <div>
                <span className="font-mono-num text-[11px] font-bold text-cyan-300">
                  {entry.action}
                </span>{' '}
                <span className="text-slate-400">({entry.target})</span> —{' '}
                <span className="text-slate-200">{entry.details}</span>
              </div>
              <div className="text-[10px] text-slate-500 shrink-0">
                {entry.actor} • {new Date(entry.timestamp).toLocaleTimeString()}
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
};
