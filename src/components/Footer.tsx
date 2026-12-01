/**
 * @file src/components/Footer.tsx
 * @description Compact, universal workspace and marketing footer calibrated to
 * CanvrLab's max-w-7xl editorial grid and warm charcoal/off-white palette.
 */

import React, { useState } from 'react';
import { FileText, X } from 'lucide-react';
import { Theme } from '../types/theme';
import { AppView } from './Header';

interface FooterProps {
  theme: Theme;
  onNavigate: (view: AppView) => void;
  onNewProject: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  theme,
  onNavigate,
  onNewProject,
}) => {
  const isDark = theme === 'dark';
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  const navLinks: Array<{ label: string; view: AppView }> = [
    { label: 'Workspace', view: 'dashboard' },
    { label: 'Portfolio', view: 'portfolio' },
    { label: 'Pricing', view: 'pricing' },
    { label: 'Docs', view: 'docs' },
    { label: 'Security', view: 'security' },
    { label: 'About', view: 'about' },
  ];

  return (
    <>
      <footer
        className={`relative z-20 border-t transition-colors select-none ${
          isDark
            ? 'bg-[#0a0705] border-stone-800/90 text-stone-400'
            : 'bg-[#faf9f6] border-stone-200 text-stone-600'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col lg:flex-row items-center justify-between gap-4">
          {/* Left: Brand Identity + Copyright */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('landing')}
              className="flex items-center font-heading font-extrabold text-sm tracking-tight cursor-pointer group"
              title="CanvrLab Overview"
            >
              <span className={`${isDark ? 'text-[#f5efe8]' : 'text-black'} group-hover:text-[#f97316] transition-colors`}>
                Canvr
              </span>
              <span className="text-[#f97316]">Lab</span>
            </button>
            <span className="opacity-30 text-xs">&bull;</span>
            <span className="text-[11px] font-mono">
              &copy; {new Date().getFullYear()} CanvrLab
            </span>
          </div>

          {/* Center: Universal Single-Row Navigation */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-heading font-semibold"
          >
            {navLinks.map((item) => (
              <button
                key={item.view}
                type="button"
                onClick={() => onNavigate(item.view)}
                className={`transition-colors cursor-pointer ${
                  isDark ? 'hover:text-[#f5efe8]' : 'hover:text-black'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setIsTermsOpen(true)}
              className={`transition-colors cursor-pointer ${
                isDark ? 'hover:text-[#f5efe8]' : 'hover:text-black'
              }`}
            >
              Terms
            </button>
          </nav>

          {/* Right: Live Operational Status & Quick Action */}
          <div className="flex items-center gap-4 text-[11px] font-mono shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('status')}
              className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isDark ? 'hover:text-[#f5efe8]' : 'hover:text-black'
              }`}
              title="Inspect system status"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Operational</span>
            </button>

            <span className="opacity-30">&bull;</span>

            <button
              type="button"
              onClick={onNewProject}
              className="font-heading font-bold text-[#f97316] hover:text-[#ea580c] transition-colors cursor-pointer"
            >
              + New Project
            </button>
          </div>
        </div>
      </footer>

      {/* General Terms Modal */}
      {isTermsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className={`w-full max-w-2xl max-h-[85vh] rounded-[3px] border shadow-2xl flex flex-col overflow-hidden ${
              isDark ? 'bg-[#140f0a] border-stone-800 text-stone-200' : 'bg-white border-stone-200 text-stone-800'
            }`}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[3px] bg-[#f97316]/15 text-[#f97316] flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-base">Reviewed General Terms</h3>
                  <p className="text-[11px] opacity-60">CanvrLab Digital Asset Proofing &amp; Milestone Escrow Protocol</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsTermsOpen(false)}
                className="p-2 rounded-[3px] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                aria-label="Close terms"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs leading-relaxed font-sans opacity-90">
              <section className="space-y-1.5">
                <h4 className="font-heading font-bold text-sm text-[#f97316]">1. Purpose and Acceptance of Platform</h4>
                <p>
                  By using CanvrLab Studio (&ldquo;Platform&rdquo;), whether as a designer, agency, or commercial reviewer, you agree to these Reviewed General Terms. The Platform facilitates coordinate-accurate spatial review of digital design assets and the conditional holding and release of milestone payments under escrow custody.
                </p>
              </section>

              <section className="space-y-1.5">
                <h4 className="font-heading font-bold text-sm text-[#f97316]">2. Asset Ingestion and Intellectual Property</h4>
                <p>
                  Creators retain all intellectual property rights to uploaded draft assets until final client approval and escrow disbursement. Draft files are watermarked automatically to prevent premature commercial appropriation. Upon completion of milestone approval and disbursement of funds, full commercial license rights transfer to the client according to the parties&rsquo; underlying scope agreement.
                </p>
              </section>

              <section className="space-y-1.5">
                <h4 className="font-heading font-bold text-sm text-[#f97316]">3. Coordinate Pushpin Review Protocol</h4>
                <p>
                  Clients and authorized reviewers provide feedback exclusively through the coordinate pushpin interface. Pinned items must accurately specify revision requests. Each pushpin resolution is recorded in the immutable project ledger, establishing a verifiable timeline of change requests and approvals.
                </p>
              </section>

              <section className="space-y-1.5">
                <h4 className="font-heading font-bold text-sm text-[#f97316]">4. Milestone Escrow Custody &amp; Disbursements</h4>
                <p>
                  Milestone funds deposited in Nigerian Naira (₦ NGN) are held in secure escrow custody until the client submits formal digital sign-off. Once the client enters their digital signature and confirms approval, the milestone is settled and disbursed directly to the creator&rsquo;s verified Nigerian commercial bank account (NUBAN routing). Released escrow transactions are irreversible once bank settlement completes.
                </p>
              </section>

              <section className="space-y-1.5">
                <h4 className="font-heading font-bold text-sm text-[#f97316]">5. Proof Certificates and Audit Records</h4>
                <p>
                  At any milestone stage, either party may generate a digital Proof Certificate summarizing the complete pushpin history, revision diffs, and timestamped digital signatures. These records serve as binding documentation of completed scope and acceptance.
                </p>
              </section>

              <section className="space-y-1.5">
                <h4 className="font-heading font-bold text-sm text-[#f97316]">6. Governing Law</h4>
                <p>
                  These terms are governed by the commercial laws and electronic transaction regulations of the Federal Republic of Nigeria, without prejudice to international intellectual property conventions.
                </p>
              </section>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-black/10 dark:border-white/10 flex items-center justify-between bg-black/5 dark:bg-white/5">
              <span className="text-[11px] opacity-60">Last reviewed: October 2026</span>
              <button
                type="button"
                onClick={() => setIsTermsOpen(false)}
                className="px-4 py-2 rounded-[3px] bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs transition-all shadow-xs cursor-pointer"
              >
                Close &amp; Accept
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
