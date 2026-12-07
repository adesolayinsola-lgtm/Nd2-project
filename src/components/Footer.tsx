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

  const footerColumns: Array<{
    heading: string;
    items: Array<{ label: string; onClick: () => void }>;
  }> = [
    {
      heading: 'Workspace',
      items: [
        { label: 'Dashboard', onClick: () => navigateAndScroll('dashboard') },
        { label: 'Portfolio', onClick: () => navigateAndScroll('portfolio') },
        { label: 'Product Tour', onClick: () => navigateAndScroll('landing') },
        { label: 'About Project', onClick: () => navigateAndScroll('about') },
      ],
    },
    {
      heading: 'Resources',
      items: [
        { label: 'Guide & Docs', onClick: () => navigateAndScroll('docs') },
        { label: 'Security', onClick: () => navigateAndScroll('security') },
        { label: 'Pricing', onClick: () => navigateAndScroll('pricing') },
        { label: 'Statistics', onClick: () => navigateAndScroll('statistics') },
      ],
    },
    {
      heading: 'Platform & Account',
      items: [
        { label: 'System Status', onClick: () => navigateAndScroll('status') },
        { label: 'Sign In / Register', onClick: () => navigateAndScroll('login') },
        { label: 'Reviewed Terms', onClick: () => setIsTermsOpen(true) },
        { label: 'New Project', onClick: onNewProject },
      ],
    },
  ];

  function navigateAndScroll(view: AppView) {
    onNavigate(view);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <>
      <footer
        className={`relative z-20 border-t transition-colors select-none ${
          isDark
            ? 'bg-[#110c08] border-[#2e241b] text-[#c7b5a3]'
            : 'bg-[#f4efe8] border-[#dfd5c7] text-[#4f4033]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Brand & Studio Summary */}
            <div className="lg:col-span-4 space-y-4">
              <button
                type="button"
                onClick={() => navigateAndScroll('landing')}
                className="flex items-center font-heading font-extrabold text-xl tracking-tight cursor-pointer group"
                title="CanvrLab Product Tour"
              >
                <span className={`${isDark ? 'text-[#f5efe8]' : 'text-[#1c1611]'} group-hover:text-[#f97316] transition-colors`}>
                  Canvr
                </span>
                <span className="text-[#f97316]">Lab</span>
              </button>

              <p className={`text-sm leading-relaxed max-w-sm ${
                isDark ? 'text-[#b7a390]' : 'text-[#5c4a3b]'
              }`}>
                Precision artwork proofing, sub-pixel coordinate pushpins, version diffing, and verified milestone escrow custody for creative teams.
              </p>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={onNewProject}
                  className="px-4 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs transition-colors shadow-xs cursor-pointer whitespace-nowrap"
                >
                  + Create New Project
                </button>
              </div>
            </div>

            {/* Vertical Page Directory Columns */}
            <nav
              aria-label="Footer navigation"
              className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-8 sm:gap-10"
            >
              {footerColumns.map((column) => (
                <div key={column.heading} className="space-y-3.5">
                  <h3 className={`text-xs font-mono font-bold uppercase tracking-wider ${
                    isDark ? 'text-[#b08968]' : 'text-[#3d2d22]'
                  }`}>
                    {column.heading}
                  </h3>
                  <ul className="flex flex-col space-y-2.5">
                    {column.items.map((item) => (
                      <li key={item.label}>
                        <button
                          type="button"
                          onClick={item.onClick}
                          className={`text-sm font-medium text-left transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:underline ${
                            isDark
                              ? 'text-[#ded3c7] hover:text-[#f97316]'
                              : 'text-[#3a2d22] hover:text-[#f97316]'
                          }`}
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>

          {/* Bottom Legal & Copyright Row */}
          <div className={`mt-12 pt-6 border-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono ${
            isDark ? 'border-[#2e241b] text-[#9e8b79]' : 'border-[#dfd5c7] text-[#6d5b4b]'
          }`}>
            <span>&copy; {new Date().getFullYear()} CanvrLab Studio. All rights reserved.</span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsTermsOpen(true)}
                className="hover:text-[#f97316] transition-colors cursor-pointer"
              >
                Terms of Service
              </button>
              <span aria-hidden="true">&middot;</span>
              <button
                type="button"
                onClick={() => navigateAndScroll('security')}
                className="hover:text-[#f97316] transition-colors cursor-pointer"
              >
                NDPR &amp; Security
              </button>
              <span aria-hidden="true">&middot;</span>
              <button
                type="button"
                onClick={() => navigateAndScroll('status')}
                className="hover:text-[#f97316] transition-colors cursor-pointer"
              >
                System Status
              </button>
            </div>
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
