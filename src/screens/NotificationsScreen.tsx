import React, { useMemo, useState } from 'react';
import { Bell, CheckCheck, ShieldAlert } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';
import { Panel } from '../components/Badges';
import { NotificationType } from '../types/trading';

const ALERT_LABELS: Record<NotificationType, string> = {
  NEW_SIGNAL: 'New Signal Confirmed',
  ENTRY_REACHED: 'Entry Price Reached',
  TP_APPROACHING: 'TP Approaching',
  TARGET_ACHIEVED: 'Target Achieved',
  STOP_LOSS_TRIGGERED: 'Stop-Loss Triggered',
  MARKET_REVERSAL: 'Market Reversal Detected',
  SIGNAL_INVALIDATED: 'Signal Invalidated',
  HIGH_VOLATILITY: 'High-Volatility Warning',
};

export const NotificationsScreen: React.FC = () => {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    pushNotification,
    notificationPrefs,
    setNotificationPrefs,
  } = useCryptoStore();

  const [typeFilter, setTypeFilter] = useState<'ALL' | NotificationType>('ALL');

  const filtered = useMemo(
    () =>
      notifications.filter((n) =>
        typeFilter === 'ALL' ? true : n.type === typeFilter
      ),
    [notifications, typeFilter]
  );

  const requestPush = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotificationPrefs((p) => ({
      ...p,
      browserPushEnabled: perm === 'granted',
    }));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Smart Notifications Center</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time alerts across all 8 signal lifecycle, target, reversal & volatility events ({unreadCount} unread).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={requestPush}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
          >
            {notificationPrefs.browserPushEnabled ? 'Browser Push Active' : 'Enable Browser Push'}
          </button>
          <button
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark All Read
          </button>
        </div>
      </div>

      {/* Category Filter + Test Trigger */}
      <Panel className="p-3.5 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setTypeFilter('ALL')}
            className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
              typeFilter === 'ALL'
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-800 bg-[#0B0E14] text-slate-400'
            }`}
          >
            All ({notifications.length})
          </button>
          {(Object.keys(ALERT_LABELS) as NotificationType[]).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
                typeFilter === t
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-800 bg-[#0B0E14] text-slate-400 hover:text-white'
              }`}
            >
              {ALERT_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/70 text-[11px] text-slate-400">
          <span>Simulate real-time smart alert trigger:</span>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() =>
                pushNotification({
                  type: 'HIGH_VOLATILITY',
                  title: 'High-Volatility Warning: BTCUSDT',
                  message: '5m ATR spiked above threshold. Position size cap advised.',
                  symbol: 'BTCUSDT',
                  timeframe: '5m',
                  severity: 'warning',
                })
              }
              className="rounded border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-300 hover:bg-amber-500/20"
            >
              + Volatility Warning
            </button>
            <button
              onClick={() =>
                pushNotification({
                  type: 'MARKET_REVERSAL',
                  title: 'Market Reversal Detected: ETHUSDT',
                  message: '15m structure broke lower with bearish MACD divergence.',
                  symbol: 'ETHUSDT',
                  timeframe: '15m',
                  severity: 'danger',
                })
              }
              className="rounded border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-rose-300 hover:bg-rose-500/20"
            >
              + Reversal Alert
            </button>
          </div>
        </div>
      </Panel>

      {/* Alerts List */}
      <div className="space-y-2.5">
        {filtered.map((n) => {
          const border =
            n.severity === 'success'
              ? 'border-emerald-500/30'
              : n.severity === 'danger'
              ? 'border-rose-500/30'
              : n.severity === 'warning'
              ? 'border-amber-500/30'
              : 'border-cyan-500/30';

          return (
            <Panel
              key={n.id}
              className={`p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${border} ${
                !n.read ? 'bg-[#131924]' : 'opacity-80'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-slate-900 p-2 border border-slate-800">
                  {n.severity === 'warning' || n.severity === 'danger' ? (
                    <ShieldAlert
                      className={`h-4 w-4 ${
                        n.severity === 'danger' ? 'text-rose-400' : 'text-amber-400'
                      }`}
                    />
                  ) : (
                    <Bell className="h-4 w-4 text-emerald-400" />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white">{n.title}</span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                      {ALERT_LABELS[n.type]}
                    </span>
                    {!n.read && (
                      <span className="h-2 w-2 rounded-full bg-emerald-400" title="Unread" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{n.message}</p>
                  <div className="mt-1.5 text-[10px] text-slate-500">
                    {n.symbol} {n.timeframe ? `• ${n.timeframe}` : ''} •{' '}
                    {new Date(n.timestamp).toLocaleString()}
                  </div>
                </div>
              </div>

              {!n.read && (
                <button
                  onClick={() => markNotificationRead(n.id)}
                  className="self-start sm:self-center rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                >
                  Mark Read
                </button>
              )}
            </Panel>
          );
        })}
      </div>
    </div>
  );
};
