import React from 'react';
import { Shield, ArrowRight, Check } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';

export const PrivacyScreen: React.FC = () => {
  const { setScreen } = useCryptoStore();

  return (
    <div className="min-h-screen bg-[#090B0E] text-[#F1F5F9] px-4 py-12 lg:px-6 lg:pt-20 lg:pb-24">
      <div className="max-w-3xl mx-auto">
        <nav className="mb-10 flex items-center gap-2 text-xs text-slate-500">
          <ArrowRight className="h-3 w-3 cursor-pointer hover:text-emerald-400 transition-colors" onClick={() => setScreen('landing')} />
          <span className="mx-1">/</span>
          <span className="text-slate-300">Privacy Policy</span>
        </nav>

        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Privacy Policy</h1>
            <div className="text-[10px] font-medium text-emerald-400 tracking-wide">Effective date: December 2026</div>
          </div>
        </div>

        <p className="text-lg text-slate-400 leading-relaxed mb-8 max-w-xl">
          This Privacy Policy describes how CRYPTO AI handles information. CRYPTO AI is a client-side,
          paper-trading-only application. It does not collect, store, or transmit personal data to any
          backend server.
        </p>

        <h2 className="text-xl font-bold text-white mt-12 mb-4">1. Information we do not collect</h2>
        <ul className="space-y-3 text-sm text-slate-400 leading-relaxed mb-10 max-w-xl">
          <li className="flex items-start gap-3">
            <Check className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>No names, email addresses, or phone numbers.</span>
          </li>
          <li className="flex items-start gap-3">
            <Check className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>No government IDs or financial account details.</span>
          </li>
          <li className="flex items-start gap-3">
            <Check className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>No exchange API keys or wallet credentials.</span>
          </li>
          <li className="flex items-start gap-3">
            <Check className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>No real-money transaction data.</span>
          </li>
        </ul>

        <h2 className="text-xl font-bold text-white mb-4">2. Local data storage</h2>
        <p className="text-sm text-slate-400 leading-relaxed mb-6 max-w-xl">
          Application state (paper balance, positions, signals, settings) is stored locally in your
          browser's localStorage under keys prefixed with <code className="font-mono text-xs text-emerald-300">crypto_ai_*</code>.
          This data never leaves your device unless you manually export or clear it.
        </p>

        <h2 className="text-xl font-bold text-white mb-4">3. Market data</h2>
        <p className="text-sm text-slate-400 leading-relaxed mb-6 max-w-xl">
          Public ticker prices are fetched from Binance's public WebSocket/REST endpoints for display only.
          No authenticated requests are made, and no account data is read from any exchange.
        </p>

        <h2 className="text-xl font-bold text-white mb-4">4. Cookies and tracking</h2>
        <p className="text-sm text-slate-400 leading-relaxed mb-6 max-w-xl">
          CRYPTO AI does not set cookies, does not run analytics, and does not use third-party tracking
          scripts.
        </p>

        <h2 className="text-xl font-bold text-white mb-4">5. Your rights</h2>
        <ul className="space-y-3 text-sm text-slate-400 leading-relaxed mb-10 max-w-xl">
          <li className="flex items-start gap-3">
            <Check className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>Inspect or delete your local data at any time via browser settings.</span>
          </li>
          <li className="flex items-start gap-3">
            <Check className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>Because no data is transmitted, there is nothing to export or erase on our side.</span>
          </li>
        </ul>

        <div className="rounded-xl border border-slate-800/60 bg-[#0B0E14]/60 p-6">
          <h3 className="font-semibold text-white mb-2">Questions</h3>
          <p className="text-sm text-slate-400">
            Contact us at <a href="mailto:hello@crypto-ai.example" className="text-emerald-400 hover:underline">
              hello@crypto-ai.example
            </a>
            with any privacy questions.
          </p>
        </div>
      </div>
    </div>
  );
};
