import React from 'react';
import { Bot, Users, Shield, Mail, Globe, CheckCircle, ArrowRight } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';

export const AboutScreen: React.FC = () => {
  const { setScreen } = useCryptoStore();

  const team = [
    {
      role: 'Product & Strategy',
      bio: 'Leads product direction for futures intelligence and paper-trading experience.',
    },
    {
      role: 'AI & Signal Engineering',
      bio: 'Builds the signal engine, model voting, and TP/SL lifecycle logic.',
    },
    {
      role: 'Security & Compliance',
      bio: 'Owns risk disclosures, data handling, and the paper-trading-only guarantee.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#090B0E] text-[#F1F5F9] px-4 py-12 lg:px-6 lg:pt-20 lg:pb-24">
      <div className="max-w-4xl mx-auto">
        <nav className="mb-10 flex items-center gap-2 text-xs text-slate-500">
          <ArrowRight className="h-3 w-3 cursor-pointer hover:text-emerald-400 transition-colors" onClick={() => setScreen('landing')} />
          <span className="mx-1">/</span>
          <span className="text-slate-300">About</span>
        </nav>

        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">About CRYPTO AI</h1>
            <div className="text-[10px] font-medium text-emerald-400 tracking-wide">Futures Intelligence</div>
          </div>
        </div>

        <p className="text-lg text-slate-400 leading-relaxed mb-8 max-w-xl">
          CRYPTO AI is a futures intelligence and paper-trading platform built to help traders observe,
          learn, and test strategies in a risk-free environment. It combines automated signal generation
          with a simulated execution layer — no real money, no live orders, no guaranteed outcomes.
        </p>

        <h2 className="text-xl font-bold text-white mt-12 mb-4">What we built</h2>
        <ul className="space-y-4 text-sm text-slate-400 leading-relaxed mb-10 max-w-xl">
          <li className="flex items-start gap-3">
            <CheckCircle className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>A signal engine that evaluates 20+ USDT futures pairs across multiple timeframes.</span>
          </li>
          <li className="flex items-start gap-3">
            <CheckCircle className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>A paper-trading engine with virtual balance, TP1/TP2/TP3 partial exits, stop-loss, break-even, and liquidation logic.</span>
          </li>
          <li className="flex items-start gap-3">
            <CheckCircle className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>Full trade logging with close reasons so every outcome is explainable.</span>
          </li>
          <li className="flex items-start gap-3">
            <CheckCircle className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>A paper-trading-only guarantee — real-money execution is disabled by design.</span>
          </li>
        </ul>

        <h2 className="text-xl font-bold text-white mb-4">Team</h2>
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          {team.map((member) => (
            <div key={member.role} className="rounded-xl border border-slate-800/60 bg-[#0B0E14]/60 p-6">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800/60 text-slate-300 mb-4">
                <Users className="h-4 w-4" />
              </div>
              <div className="text-xs font-semibold text-white uppercase tracking-wider mb-1">
                {member.role}
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">{member.bio}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-slate-800/60 bg-[#0B0E14]/60 p-6">
          <h2 className="text-lg font-bold text-white mb-3">Our commitment</h2>
          <ul className="space-y-3 text-sm text-slate-400">
            <li className="flex items-start gap-2">
              <Shield className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
              <span>No real-money trading, ever.</span>
            </li>
            <li className="flex items-start gap-2">
              <Shield className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
              <span>No guaranteed profits or accuracy claims.</span>
            </li>
            <li className="flex items-start gap-2">
              <Shield className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
              <span>Transparent logging of every signal and trade outcome.</span>
            </li>
            <li className="flex items-start gap-2">
              <Shield className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" />
              <span>Educational and analytical intelligence only — not financial advice.</span>
            </li>
          </ul>
        </div>

        <div className="mt-12 flex items-center gap-3 text-xs text-slate-500 border-t border-slate-800/50 pt-6">
          <Globe className="h-3 w-3" />
          <span>crypto-ai.example</span>
          <span className="mx-1 text-slate-600">·</span>
          <Mail className="h-3 w-3" />
          <a href="mailto:hello@crypto-ai.example" className="hover:text-emerald-400 transition-colors">
            hello@crypto-ai.example
          </a>
        </div>
      </div>
    </div>
  );
};
