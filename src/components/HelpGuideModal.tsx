import React, { useState } from 'react';
import { X, Grid, XCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Theme } from '../types/theme';

interface HelpGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: Theme;
}

export const HelpGuideModal: React.FC<HelpGuideModalProps> = ({
  isOpen,
  onClose,
  theme
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  if (!isOpen) return null;
  const isDark = theme === 'dark';

  const slides = [
    {
      title: 'Sub-Pixel Spatial Pushpins',
      description: '0.01% normalized coordinate red needle markers anchored directly on canvas.',
      image: '/Screenshot_20261011-102328.png'
    },
    {
      title: 'Organized Feedback Channel',
      description: 'Categorized revision threads with priority flags and resolution status.',
      image: '/revision_screenshot.png'
    },
    {
      title: 'Zero-Login Client Review Portal',
      description: 'Tokenized guest access link for instant client review on any device.',
      image: '/IMG_20261006_213921.png'
    },
    {
      title: 'Milestone Escrow Custody (₦ NGN)',
      description: 'Multi-sig pre-funded escrow vault with automatic bank payout release.',
      image: '/IMG_20261006_214016.png'
    },
    {
      title: 'Digital Sign-Off & Escrow Release',
      description: 'Timestamped client approval with watermark removal and bank transfer.',
      image: '/IMG_20261006_214030.png'
    }
  ];

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in"
      onClick={onClose}
    >
      <div 
        className={`w-full max-w-2xl border rounded-3xl shadow-2xl overflow-hidden transition-colors max-h-[90vh] flex flex-col ${
          isDark ? 'bg-[#140f0a] border-stone-800 text-[#f7f2eb]' : 'bg-[#ffffff] border-stone-200 text-[#1c1611]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Gray-Brown background */}
        <div className="p-5 bg-[#3e3832] text-[#f7f5f2] border-b border-[#2d2722] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div>
              <h2 className="text-base font-heading font-black tracking-tight text-white">
                CanvrLab Studio Guide &amp; Shortcuts
              </h2>
              <p className="text-xs text-[#d6cec5]">
                Master the precision spatial proofing canvas &amp; milestone escrow workflow.
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[#5d544b] text-stone-300 hover:text-white transition-colors cursor-pointer"
            title="Close"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">
          
          {/* Section 1: Canvas Annotation Tools */}
          <div>
            <h3 className="font-heading font-black text-sm text-[#f97316] uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <span>Tools &amp; Canvas Shortcuts</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className={`p-3 rounded-2xl border ${isDark ? 'bg-[#1b150f] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5 font-heading font-bold text-sm">
                    <span>Pushpin Note</span>
                  </div>
                  <kbd className="px-2 py-0.5 rounded bg-black/20 dark:bg-white/10 font-mono text-[10px] font-bold">P</kbd>
                </div>
                <p className="text-stone-500 dark:text-stone-400">Click anywhere on the artwork to pin a revision note at exact coordinates.</p>
              </div>

              <div className={`p-3 rounded-2xl border ${isDark ? 'bg-[#1b150f] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5 font-heading font-bold text-sm">
                    <span>Move / Pan Canvas</span>
                  </div>
                  <kbd className="px-2 py-0.5 rounded bg-black/20 dark:bg-white/10 font-mono text-[10px] font-bold">H or Space+Drag</kbd>
                </div>
                <p className="text-stone-500 dark:text-stone-400">Click and drag artwork freely around the viewport or use mouse wheel to zoom.</p>
              </div>

              <div className={`p-3 rounded-2xl border ${isDark ? 'bg-[#1b150f] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5 font-heading font-bold text-sm">
                    <span>Movable Revision Box</span>
                  </div>
                  <kbd className="px-2 py-0.5 rounded bg-black/20 dark:bg-white/10 font-mono text-[10px] font-bold">Drag Header</kbd>
                </div>
                <p className="text-stone-500 dark:text-stone-400">Grab the card header to reposition the revision popover anywhere without moving the needle point.</p>
              </div>

              <div className={`p-3 rounded-2xl border ${isDark ? 'bg-[#1b150f] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5 font-heading font-bold text-sm">
                    <span>Box &amp; Freehand</span>
                  </div>
                  <kbd className="px-2 py-0.5 rounded bg-black/20 dark:bg-white/10 font-mono text-[10px] font-bold">R / F</kbd>
                </div>
                <p className="text-stone-500 dark:text-stone-400">Draw highlight rectangles or draw freehand strokes over specific design elements.</p>
              </div>

              <div className={`p-3 rounded-2xl border ${isDark ? 'bg-[#1b150f] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5 font-heading font-bold text-sm">
                    <span>Metric Sizing Rulers</span>
                  </div>
                  <kbd className="px-2 py-0.5 rounded bg-black/20 dark:bg-white/10 font-mono text-[10px] font-bold">Grid / Ruler</kbd>
                </div>
                <p className="text-stone-500 dark:text-stone-400">Toggle pixel metric rulers and sizing grid overlays to check clearspace and alignments.</p>
              </div>

              <div className={`p-3 rounded-2xl border ${isDark ? 'bg-[#1b150f] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5 font-heading font-bold text-sm">
                    <span>Cancel Pin</span>
                  </div>
                  <kbd className="px-2 py-0.5 rounded bg-black/20 dark:bg-white/10 font-mono text-[10px] font-bold">Esc</kbd>
                </div>
                <p className="text-stone-500 dark:text-stone-400">Cancel the active pushpin creation box instantly by pressing Escape.</p>
              </div>
            </div>
          </div>

          {/* Section 2: Core Platform Feature Guides */}
          <div className="space-y-3">
            <h3 className="font-heading font-black text-sm text-[#f97316] uppercase tracking-wider flex items-center gap-1.5">
              <span>Security, Escrow &amp; Compliance Guide</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* 1. Watermark Protection */}
              <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-[#1b150f] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="font-heading font-bold text-xs text-[#f97316] mb-1 flex items-center gap-1.5">
                  <span>🛡️ Watermark Protection</span>
                </div>
                <p className="text-[11px] text-stone-400 dark:text-stone-300 leading-relaxed">
                  Draft canvases render encrypted repeating watermarks with custom opacity and client branding to prevent asset theft prior to final payment settlement.
                </p>
              </div>

              {/* 2. Precision Rulers & Zoom */}
              <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-[#1b150f] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="font-heading font-bold text-xs text-amber-500 mb-1 flex items-center gap-1.5">
                  <span>📐 Precision Rulers &amp; Zoom</span>
                </div>
                <p className="text-[11px] text-stone-400 dark:text-stone-300 leading-relaxed">
                  Toggle millimeter and pixel metric rulers (R key) and scale artwork from 10% to 500% smooth zoom with mouse wheel or pinch gestures.
                </p>
              </div>

              {/* 3. Escrow & Settlements */}
              <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-[#1b150f] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="font-heading font-bold text-xs text-emerald-400 mb-1 flex items-center gap-1.5">
                  <span>🔐 Escrow &amp; Settlements</span>
                </div>
                <p className="text-[11px] text-stone-400 dark:text-stone-300 leading-relaxed">
                  Client funds are deposited securely into multi-sig escrow custody before work begins, protecting both freelancer effort and client capital.
                </p>
              </div>

              {/* 4. Milestone Escrow Lifecycle */}
              <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-[#1b150f] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="font-heading font-bold text-xs text-blue-400 mb-1 flex items-center gap-1.5">
                  <span>🔄 Milestone Escrow Lifecycle</span>
                </div>
                <p className="text-[11px] text-stone-400 dark:text-stone-300 leading-relaxed">
                  Projects progress through Funded ➔ Proof Under Review ➔ Client Sign-off ➔ Automatic Watermark Removal ➔ Released Funds.
                </p>
              </div>

              {/* 5. Sign-off & Digital Signatures */}
              <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-[#1b150f] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="font-heading font-bold text-xs text-purple-400 mb-1 flex items-center gap-1.5">
                  <span>✍️ Sign-off &amp; Digital Signatures</span>
                </div>
                <p className="text-[11px] text-stone-400 dark:text-stone-300 leading-relaxed">
                  Clients execute legally binding approvals using HMAC-SHA256 signatures, capturing timestamp, IP address, and approved revision version.
                </p>
              </div>

              {/* 6. Nigerian Bank Disbursements */}
              <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-[#1b150f] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="font-heading font-bold text-xs text-emerald-500 mb-1 flex items-center gap-1.5">
                  <span>🇳🇬 Nigerian Bank Disbursements</span>
                </div>
                <p className="text-[11px] text-stone-400 dark:text-stone-300 leading-relaxed">
                  Released escrow funds disburse directly to verified commercial accounts in Nigerian Naira (₦ NGN) via automated clearing house banking networks.
                </p>
              </div>

              {/* 7. Audit Trail & Certificates */}
              <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-[#1b150f] border-stone-800' : 'bg-stone-50 border-stone-200'} sm:col-span-2`}>
                <div className="font-heading font-bold text-xs text-amber-400 mb-1 flex items-center gap-1.5">
                  <span>📜 Audit Trail &amp; Proof Certificates</span>
                </div>
                <p className="text-[11px] text-stone-400 dark:text-stone-300 leading-relaxed">
                  Every coordinate pin, comment thread, revision upload, and approval action is stored in an immutable cryptographic audit ledger downloadable as a PDF certificate.
                </p>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-[#3e3832] text-[#f7f5f2] border-t border-[#2d2722] flex items-center justify-between shrink-0">
          <span className="text-[11px] text-[#d6cec5] font-mono">
            CanvrLab Studio &bull; Precision Proofing System
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl font-heading font-bold text-xs text-white bg-[#f97316] hover:bg-[#ea580c] transition-all active:scale-95 shadow-xs"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
