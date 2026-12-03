import React, { useState } from 'react';
import { Mail, ArrowRight, Send, Clock, HelpCircle, CheckCircle, Globe } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';

export const ContactScreen: React.FC = () => {
  const { setScreen } = useCryptoStore();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    // Simulated submission — no backend, no data stored
    setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-[#090B0E] text-[#F1F5F9] px-4 py-12 lg:px-6 lg:pt-20 lg:pb-24">
      <div className="max-w-4xl mx-auto">
        <nav className="mb-10 flex items-center gap-2 text-xs text-slate-500">
          <ArrowRight className="h-3 w-3 cursor-pointer hover:text-emerald-400 transition-colors" onClick={() => setScreen('landing')} />
          <span className="mx-1">/</span>
          <span className="text-slate-300">Contact</span>
        </nav>

        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20">
            <HelpCircle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">Contact Us</h1>
            <div className="text-[10px] font-medium text-emerald-400 tracking-wide">Questions & Feedback</div>
          </div>
        </div>

        <p className="text-lg text-slate-400 leading-relaxed mb-10 max-w-xl">
          Have questions about the platform, the paper-trading guarantee, or how the signal engine works?
          Reach out. We do not offer investment advice or account support for live trading.
        </p>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="space-y-5 max-w-xl">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Name
              </label>
              <input
                type="text"
                className="w-full rounded-lg border border-slate-700 bg-[#090B0E]/60 px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-colors"
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Email
              </label>
              <input
                type="email"
                className="w-full rounded-lg border border-slate-700 bg-[#090B0E]/60 px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-colors"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Subject
              </label>
              <select
                className="w-full rounded-lg border border-slate-700 bg-[#090B0E]/60 px-4 py-3 text-sm text-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-colors"
              >
                <option>General question</option>
                <option>Paper trading / how it works</option>
                <option>Signal engine</option>
                <option>Risk disclosures</option>
                <option>Partnerships</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                Message
              </label>
              <textarea
                rows={5}
                className="w-full rounded-lg border border-slate-700 bg-[#090B0E]/60 px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-colors"
                placeholder="What would you like to ask?"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <Clock className="h-4 w-4 animate-spin" /> Sending…
                </span>
              ) : (
                <span>
                  <Send className="h-4 w-4" /> Send Message
                </span>
              )}
            </button>
            <p className="text-[10px] text-slate-500 text-center">
              This is a demo contact form. No data is stored or transmitted to a backend.
            </p>
          </form>
        ) : (
          <div className="max-w-xl text-center py-10">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 mx-auto mb-4">
              <CheckCircle className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-white">Message Sent</h2>
            <p className="mt-2 text-sm text-slate-400">
              Thank you for reaching out. This is a simulated form — no data was transmitted.
            </p>
            <button
              onClick={() => {
                setSubmitted(false);
              }}
              className="mt-6 inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-5 py-2.5 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
            >
              <ArrowRight className="h-4 w-4" /> Send another
            </button>
          </div>
        )}

        <div className="mt-16 border-t border-slate-800/50 pt-10 grid md:grid-cols-3 gap-10">
          {[['hello@crypto-ai.example', 'Email', 'Mail'], ['crypto-ai.example', 'Website', 'Globe'], ['Available Mon–Fri', 'Response time', 'Clock']].map((row) => (
            <div key={row[0]} className="text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800/60 text-slate-300 mx-auto mb-3">
                {row[2] === 'Mail' ? <Mail className="h-4 w-4" /> : row[2] === 'Globe' ? <Globe className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
              </div>
              <div className="text-xs font-semibold text-white uppercase tracking-wider mb-1">{row[1]}</div>
              <div className="text-sm text-slate-400">{row[0]}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
