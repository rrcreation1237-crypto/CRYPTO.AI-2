import React, { useState } from 'react';
import { KeyRound, Save, ShieldCheck, User } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { Panel } from '../components/Badges';

export const SettingsScreen: React.FC = () => {
  const {
    user,
    updateUserProfile,
    switchUserRole,
    riskSettings,
    setRiskSettings,
    notificationPrefs,
    setNotificationPrefs,
  } = useCryptoStore();

  const [savedNotice, setSavedNotice] = useState(false);

  const triggerSaved = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">User Profile & Risk Settings</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure JWT session profile, capital risk rules, default +20% TP / -10% SL targets, fees & smart alert channels.
          </p>
        </div>
        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs text-emerald-300">
            <Save className="h-3.5 w-3.5" />
            Settings Persisted
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Profile & Auth Card */}
        <Panel className="lg:col-span-5 p-4 space-y-4">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-white">Account & JWT Session</h2>
          </div>

          <div className="space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="text-slate-400">Trader Name</span>
              <input
                type="text"
                value={user.name}
                onChange={(e) => {
                  updateUserProfile({ name: e.target.value });
                  triggerSaved();
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-3 py-2 text-white"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-slate-400">Email</span>
              <input
                type="email"
                value={user.email}
                onChange={(e) => {
                  updateUserProfile({ email: e.target.value });
                  triggerSaved();
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-3 py-2 text-white"
              />
            </label>

            <div className="flex items-center justify-between pt-1">
              <span className="text-slate-400">Workspace Role</span>
              <div className="flex gap-2">
                {(['TRADER', 'ADMIN'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => switchUserRole(r)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold border ${
                      user.role === r
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-800 bg-[#0B0E14] text-slate-400'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#0B0E14] p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                <KeyRound className="h-3.5 w-3.5 text-amber-400" />
                Session Token (JWT Preview)
              </div>
              <p className="font-mono-num text-[10px] text-slate-500 break-all">
                {user.jwtToken}
              </p>
            </div>

            <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/8 p-3 flex items-start gap-2 text-[11px] text-emerald-200">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Compliance Lock Active: Real-money automated exchange execution is permanently disabled in this Paper-Trading MVP.
              </span>
            </div>
          </div>
        </Panel>

        {/* Risk Configuration */}
        <Panel className="lg:col-span-7 p-4 space-y-4">
          <h2 className="text-sm font-bold text-white">Risk & Execution Parameters</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400">Sizing Account Balance ($)</span>
              <input
                type="number"
                value={riskSettings.accountBalance}
                onChange={(e) => {
                  setRiskSettings((r) => ({ ...r, accountBalance: Number(e.target.value) }));
                  triggerSaved();
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-3 py-2 font-mono-num text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-slate-400">Risk Per Trade (%)</span>
              <input
                type="number"
                step="0.25"
                min={0.25}
                max={10}
                value={riskSettings.riskPerTradePct}
                onChange={(e) => {
                  setRiskSettings((r) => ({ ...r, riskPerTradePct: Number(e.target.value) }));
                  triggerSaved();
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-3 py-2 font-mono-num text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-slate-400">Default Leverage (x)</span>
              <input
                type="number"
                min={1}
                max={20}
                value={riskSettings.defaultLeverage}
                onChange={(e) => {
                  setRiskSettings((r) => ({ ...r, defaultLeverage: Number(e.target.value) }));
                  triggerSaved();
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-3 py-2 font-mono-num text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-slate-400">Max Concurrent Positions</span>
              <input
                type="number"
                min={1}
                max={15}
                value={riskSettings.maxConcurrentPositions}
                onChange={(e) => {
                  setRiskSettings((r) => ({
                    ...r,
                    maxConcurrentPositions: Number(e.target.value),
                  }));
                  triggerSaved();
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-3 py-2 font-mono-num text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-slate-400">Default Take Profit ROI (+%)</span>
              <input
                type="number"
                value={riskSettings.defaultTakeProfitRoiPct}
                onChange={(e) => {
                  setRiskSettings((r) => ({
                    ...r,
                    defaultTakeProfitRoiPct: Number(e.target.value),
                  }));
                  triggerSaved();
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-3 py-2 font-mono-num text-emerald-300"
              />
            </label>

            <label className="space-y-1">
              <span className="text-slate-400">Default Stop Loss ROI (-%)</span>
              <input
                type="number"
                value={riskSettings.defaultStopLossRoiPct}
                onChange={(e) => {
                  setRiskSettings((r) => ({
                    ...r,
                    defaultStopLossRoiPct: Number(e.target.value),
                  }));
                  triggerSaved();
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-3 py-2 font-mono-num text-rose-300"
              />
            </label>

            <label className="space-y-1">
              <span className="text-slate-400">Taker Fee (%)</span>
              <input
                type="number"
                step="0.01"
                value={riskSettings.takerFeePct}
                onChange={(e) => {
                  setRiskSettings((r) => ({ ...r, takerFeePct: Number(e.target.value) }));
                  triggerSaved();
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-3 py-2 font-mono-num text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-slate-400">Estimated Slippage (%)</span>
              <input
                type="number"
                step="0.01"
                value={riskSettings.slippagePct}
                onChange={(e) => {
                  setRiskSettings((r) => ({ ...r, slippagePct: Number(e.target.value) }));
                  triggerSaved();
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-3 py-2 font-mono-num text-white"
              />
            </label>
          </div>

          <label className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0B0E14] px-3 py-2.5 text-xs cursor-pointer">
            <span className="text-slate-200">
              Auto-move Stop-Loss to Break-Even after TP1 ({riskSettings.partialBooking.tp1Pct}% partial)
            </span>
            <input
              type="checkbox"
              checked={riskSettings.autoBreakEvenAfterTp1}
              onChange={(e) => {
                setRiskSettings((r) => ({
                  ...r,
                  autoBreakEvenAfterTp1: e.target.checked,
                }));
                triggerSaved();
              }}
              className="h-4 w-4 accent-emerald-500"
            />
          </label>
        </Panel>
      </div>

      {/* Notification Preferences */}
      <Panel className="p-4">
        <h2 className="text-sm font-bold text-white mb-3">Smart Alert Channels</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {(
            [
              ['newSignal', 'New Signal Confirmed'],
              ['entryReached', 'Entry Price Reached'],
              ['tpApproaching', 'TP Approaching'],
              ['targetAchieved', 'Target Achieved'],
              ['stopLossTriggered', 'Stop-Loss Triggered'],
              ['marketReversal', 'Market Reversal Detected'],
              ['signalInvalidated', 'Signal Invalidated'],
              ['highVolatility', 'High-Volatility Warning'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0B0E14] px-3 py-2.5 cursor-pointer"
            >
              <span className="text-slate-300">{label}</span>
              <input
                type="checkbox"
                checked={notificationPrefs[key]}
                onChange={(e) => {
                  setNotificationPrefs((p) => ({ ...p, [key]: e.target.checked }));
                  triggerSaved();
                }}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
          ))}
        </div>
      </Panel>
    </div>
  );
};
