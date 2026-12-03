import React from 'react';
import { SignalDirection, SignalStatus } from '../types/trading';

export const DirectionBadge: React.FC<{ direction: SignalDirection; size?: 'sm' | 'md' }> = ({
  direction,
  size = 'sm',
}) => {
  const pad = size === 'md' ? 'px-3 py-1 text-xs' : 'px-2 py-0.5 text-[11px]';
  if (direction === 'LONG') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md font-semibold tracking-wide bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 ${pad}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        LONG
      </span>
    );
  }
  if (direction === 'SHORT') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md font-semibold tracking-wide bg-rose-500/15 text-rose-400 border border-rose-500/30 ${pad}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
        SHORT
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md font-semibold tracking-wide bg-amber-500/12 text-amber-300 border border-amber-500/30 ${pad}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
      NO TRADE
    </span>
  );
};

export const StatusBadge: React.FC<{ status: SignalStatus }> = ({ status }) => {
  const styles: Record<SignalStatus, string> = {
    ACTIVE: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    ENTRY_HIT: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    TP1_HIT: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    TP2_HIT: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    TP3_HIT: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    SL_HIT: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    EXPIRED: 'bg-slate-700/40 text-slate-300 border-slate-600/40',
    INVALIDATED: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    STALE: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    NO_TRADE: 'bg-slate-800 text-slate-400 border-slate-700',
  };

  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-[10px] font-semibold border ${styles[status]}`}
    >
      {status.replace('_', ' ')}
    </span>
  );
};

export const ScoreBadge: React.FC<{ score: number }> = ({ score }) => {
  const color =
    score >= 80
      ? 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10'
      : score >= 68
      ? 'text-sky-300 border-sky-500/40 bg-sky-500/10'
      : 'text-amber-300 border-amber-500/30 bg-amber-500/10';
  return (
    <span
      className={`font-mono-num inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${color}`}
    >
      {score}/100
    </span>
  );
};

export const Panel: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`rounded-xl border border-slate-800/80 bg-[#10141C] shadow-lg shadow-black/30 ${className}`}
  >
    {children}
  </div>
);
