import React, { useState } from 'react';
import { Menu, X, Bot, ArrowRight, Mail, Lock, Globe } from 'lucide-react';
import { useCryptoStore } from '../store/useCryptoStore';

interface MarketingLayoutProps {
  children: React.ReactNode;
}

const MARKETING_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#paper-trading', label: 'Paper Trading' },
  { href: '#risk', label: 'Risk Disclosure' },
  { href: 'about', label: 'About' },
  { href: 'contact', label: 'Contact' },
];

export const MarketingLayout: React.FC<MarketingLayoutProps> = ({ children }) => {
  const { setScreen } = useCryptoStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleExternal = (id: string) => {
    setScreen(id as any);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#090B0E] text-[#F1F5F9] antialiased flex flex-col">
      {/* Top Marketing Nav */}
      <header className="sticky top-0 z-40 border-b border-slate-800/60 bg-[#090B0E]/80 backdrop-blur-md">
        <div className="flex items-center justify-between gap-4 px-4 py-3 lg:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-wider text-white">CRYPTO AI</div>
              <div className="text-[10px] font-medium text-emerald-400 tracking-wide">
                Futures Intelligence
              </div>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-slate-400">
            {MARKETING_LINKS.map((link) => (
              <button
                key={link.href}
                onClick={() => {
                  if (link.href.startsWith('#')) return;
                  handleExternal(link.href);
                }}
                className="hover:text-emerald-400 transition-colors"
                aria-label={link.label}
              >
                {link.label}
              </button>
            ))}
            <button
              onClick={() => setScreen('home')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
            >
              <ArrowRight className="h-3 w-3" /> Open App
            </button>
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full bg-[#0B0E14] border-l border-slate-800/80 flex flex-col">
            <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 text-slate-950 font-bold">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="text-sm font-bold tracking-wider text-white">CRYPTO AI</div>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-800"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="p-4 space-y-2 overflow-y-auto max-h-[calc(100vh-100px)]">
              {MARKETING_LINKS.map((link) => (
                <button
                  key={link.href}
                  onClick={() => {
                    if (link.href.startsWith('#')) {
                      setMobileMenuOpen(false);
                      return;
                    }
                    handleExternal(link.href);
                  }}
                  className="w-full flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors text-slate-300 hover:bg-slate-800/60 hover:text-emerald-400"
                >
                  {link.label}
                  {link.href.startsWith('#') && <ArrowRight className="h-3 w-3 text-slate-500" />}
                </button>
              ))}
              <button
                onClick={() => {
                  setScreen('home');
                  setMobileMenuOpen(false);
                }}
                className="w-full inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
              >
                <ArrowRight className="h-3 w-3" /> Open App
              </button>
            </nav>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-slate-800/60 bg-[#0B0E14] mt-auto">
        <div className="px-4 py-8 lg:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 text-slate-950 font-bold">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="text-sm font-bold tracking-wider text-white">CRYPTO AI</div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Futures intelligence and paper-trading platform. Educational and analytical
                intelligence only.
              </p>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Platform
              </div>
              <ul className="space-y-2 text-xs text-slate-400">
                <li>
                  <button onClick={() => setScreen('home')} className="hover:text-emerald-400 transition-colors">
                    Live Signals
                  </button>
                </li>
                <li>
                  <button onClick={() => setScreen('home')} className="hover:text-emerald-400 transition-colors">
                    Paper Trading
                  </button>
                </li>
                <li>
                  <button onClick={() => setScreen('home')} className="hover:text-emerald-400 transition-colors">
                    Performance
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Legal
              </div>
              <ul className="space-y-2 text-xs text-slate-400">
                <li>
                  <button onClick={() => handleExternal('about')} className="hover:text-emerald-400 transition-colors">
                    About
                  </button>
                </li>
                <li>
                  <button onClick={() => handleExternal('contact')} className="hover:text-emerald-400 transition-colors">
                    Contact
                  </button>
                </li>
                <li>
                  <button onClick={() => handleExternal('privacy')} className="hover:text-emerald-400 transition-colors">
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button onClick={() => handleExternal('terms')} className="hover:text-emerald-400 transition-colors">
                    Terms of Service
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
                Connect
              </div>
              <ul className="space-y-2 text-xs text-slate-400">
                <li className="flex items-center gap-2">
                  <Globe className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="hover:text-emerald-400 transition-colors">crypto-ai.example</span>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="hover:text-emerald-400 transition-colors">hello@crypto-ai.example</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-800/40 pt-6 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <p className="text-[10px] text-slate-500">
              CRYPTO AI v1.0 — Paper-trading MVP. No real-money execution. No guaranteed profits.
            </p>
            <p className="text-[10px] text-slate-500">
              <Lock className="h-3 w-3 inline" /> Not a licensed financial adviser.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
