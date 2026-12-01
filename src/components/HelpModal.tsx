import React, { useState } from 'react';
import { X, MapPin, Hand, Keyboard, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Theme } from '../types/theme';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: Theme;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose, theme }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  if (!isOpen) return null;
  const isDark = theme === 'dark';

  const slides = [
    {
      title: 'Sub-Pixel Coordinate Pushpins',
      description: 'Exact spatial vector markers for pinpoint feedback on artwork canvas.',
      image: '/Screenshot_20261011-102328.png'
    },
    {
      title: 'Organized Feedback Channel',
      description: 'Categorized revision threads with priority levels and instant replies.',
      image: '/revision_screenshot.png'
    },
    {
      title: 'Zero-Login Client Portal',
      description: 'Passwordless HMAC signed link for direct client approval on mobile and desktop.',
      image: '/IMG_20261006_213921.png'
    },
    {
      title: 'Milestone Escrow Custody (₦ NGN)',
      description: 'Pre-funded escrow vault with automatic bank payout disbursements.',
      image: '/IMG_20261006_214016.png'
    }
  ];

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 select-none"
      onClick={onClose}
    >
      <div 
        className={`w-full max-w-2xl border rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col transition-colors ${
          isDark ? 'bg-[#140f0a] border-stone-800 text-[#f7f2eb]' : 'bg-[#ffffff] border-stone-200 text-[#1c1611]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gray-Brown Header */}
        <div className="p-5 bg-[#3e3832] text-[#f7f5f2] border-b border-[#2d2722] flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div>
              <span className="text-[10px] font-mono font-black uppercase tracking-wider text-amber-300">
                CanvrLab Studio &bull; Guide
              </span>
              <h2 className="text-base font-heading font-black tracking-tight text-white">
                Help &amp; Canvas Navigation Guide
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[#5d544b] text-stone-300 hover:text-white transition-colors cursor-pointer"
            title="Close Help"
            aria-label="Close Help"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs leading-relaxed">
          
          {/* Section 1: Spatial Pushpins & Moveable Revision Cards */}
          <div className={`p-4 rounded-2xl border space-y-2.5 ${
            isDark ? 'liquid-glass-card-dark border-white/10' : 'liquid-glass-card border-stone-200/80'
          }`}>
            <div className="flex items-center gap-2 text-amber-500 font-heading font-bold text-sm">
              <MapPin className="w-4 h-4 text-[#f97316]" />
              <span>Attaching Pushpins &amp; Revision Markers</span>
            </div>
            <p className="text-stone-300 dark:text-stone-300 font-medium">
              Click anywhere on the artwork when the <strong>Pushpin (P)</strong> tool is active to drop an exact-coordinate needle.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-[11px]">
              <div className="p-2.5 rounded-xl bg-black/20 border border-stone-700/40 flex items-start gap-2">
                <div>
                  <strong className="block text-white">Revision Card:</strong>
                  <span>Type feedback, select category and priority to attach your revision note directly to the pushpin.</span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-black/20 border border-stone-700/40 flex items-start gap-2">
                <div>
                  <strong className="block text-white">Cancel Pushpin:</strong>
                  <span>Click the Cancel button or press <kbd className="font-mono bg-black/40 px-1 rounded">Esc</kbd> to discard an uncommitted pushpin.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Moving Artwork & Canvas Navigation */}
          <div className={`p-4 rounded-2xl border space-y-2.5 ${
            isDark ? 'liquid-glass-card-dark border-white/10' : 'liquid-glass-card border-stone-200/80'
          }`}>
            <div className="flex items-center gap-2 text-amber-500 font-heading font-bold text-sm">
              <Hand className="w-4 h-4 text-amber-500" />
              <span>Moving &amp; Panning Uploaded Artworks</span>
            </div>
            <p className="text-stone-300 dark:text-stone-300 font-medium">
              You can freely drag and reposition any uploaded vector or raster graphic across the infinite studio canvas:
            </p>
            <ul className="space-y-1.5 list-disc list-inside text-[11px] text-stone-300">
              <li>Select the <strong>Hand Tool (H)</strong> and click-drag anywhere on the stage.</li>
              <li>Hold <kbd className="font-mono bg-black/40 px-1.5 py-0.5 rounded border border-stone-700 text-amber-300">Spacebar</kbd> and drag with your mouse in any tool mode.</li>
              <li>Use the <strong>Fit to Screen</strong> button in the zoom bar to instantly re-center the graphic.</li>
            </ul>
          </div>

          {/* Section 3: Keyboard Shortcuts */}
          <div className={`p-4 rounded-2xl border space-y-3 ${
            isDark ? 'liquid-glass-card-dark border-white/10' : 'liquid-glass-card border-stone-200/80'
          }`}>
            <div className="flex items-center gap-2 text-amber-500 font-heading font-bold text-sm">
              <Keyboard className="w-4 h-4 text-amber-500" />
              <span>Keyboard Shortcuts Reference</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[11px]">
              <div className="p-2 rounded-xl bg-black/25 border border-stone-700/50 flex items-center justify-between">
                <span>Pushpin Tool</span>
                <kbd className="px-1.5 py-0.5 rounded bg-[#f97316] text-white font-bold">P</kbd>
              </div>
              <div className="p-2 rounded-xl bg-black/25 border border-stone-700/50 flex items-center justify-between">
                <span>Box Selection</span>
                <kbd className="px-1.5 py-0.5 rounded bg-stone-700 text-white font-bold">R</kbd>
              </div>
              <div className="p-2 rounded-xl bg-black/25 border border-stone-700/50 flex items-center justify-between">
                <span>Freehand Pencil</span>
                <kbd className="px-1.5 py-0.5 rounded bg-stone-700 text-white font-bold">F</kbd>
              </div>
              <div className="p-2 rounded-xl bg-black/25 border border-stone-700/50 flex items-center justify-between">
                <span>Pan / Move</span>
                <kbd className="px-1.5 py-0.5 rounded bg-[#f97316] text-white font-bold">H</kbd>
              </div>
              <div className="p-2 rounded-xl bg-black/25 border border-stone-700/50 flex items-center justify-between">
                <span>Pan Shortcut</span>
                <kbd className="px-1.5 py-0.5 rounded bg-stone-700 text-white font-bold">Space</kbd>
              </div>
              <div className="p-2 rounded-xl bg-black/25 border border-stone-700/50 flex items-center justify-between">
                <span>Cancel / Close</span>
                <kbd className="px-1.5 py-0.5 rounded bg-stone-700 text-white font-bold">Esc</kbd>
              </div>
            </div>
          </div>

          {/* Section 4: Security, Escrow & Compliance Guide */}
          <div className={`p-4 rounded-2xl border space-y-3 ${
            isDark ? 'liquid-glass-card-dark border-white/10' : 'liquid-glass-card border-stone-200/80'
          }`}>
            <div className="flex items-center gap-2 text-amber-500 font-heading font-bold text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Platform Protocol &amp; Escrow Feature Guide</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
              <div className="p-2.5 rounded-xl bg-black/25 border border-stone-700/50">
                <strong className="block text-amber-400 mb-0.5">🛡️ Watermark Protection</strong>
                <span className="text-stone-300">Zero-trust repeating watermarks with custom opacity and client branding protect draft assets before release.</span>
              </div>

              <div className="p-2.5 rounded-xl bg-black/25 border border-stone-700/50">
                <strong className="block text-amber-400 mb-0.5">📐 Precision Rulers &amp; Zoom</strong>
                <span className="text-stone-300">Millimeter/pixel rulers and 10%–500% smooth zoom with mouse wheel or pinch gestures for optical alignment.</span>
              </div>

              <div className="p-2.5 rounded-xl bg-black/25 border border-stone-700/50">
                <strong className="block text-emerald-400 mb-0.5">🔐 Escrow &amp; Settlements</strong>
                <span className="text-stone-300">Multi-sig escrow vault locks client payment before project kickoff, removing non-payment risk.</span>
              </div>

              <div className="p-2.5 rounded-xl bg-black/25 border border-stone-700/50">
                <strong className="block text-blue-400 mb-0.5">🔄 Milestone Escrow Lifecycle</strong>
                <span className="text-stone-300">Funded ➔ Proof Under Review ➔ Client Sign-off ➔ Automatic Watermark Dissolve ➔ Bank Payout.</span>
              </div>

              <div className="p-2.5 rounded-xl bg-black/25 border border-stone-700/50">
                <strong className="block text-purple-400 mb-0.5">✍️ Sign-off &amp; Digital Signatures</strong>
                <span className="text-stone-300">HMAC-SHA256 digital signature recorded with IP timestamp &amp; exact approved revision version.</span>
              </div>

              <div className="p-2.5 rounded-xl bg-black/25 border border-stone-700/50">
                <strong className="block text-emerald-400 mb-0.5">🇳🇬 Nigerian Bank Disbursements</strong>
                <span className="text-stone-300">Instant direct disbursement to verified Nigerian Naira (₦ NGN) commercial accounts via NIBSS ACH.</span>
              </div>

              <div className="p-2.5 rounded-xl bg-black/25 border border-stone-700/50 sm:col-span-2">
                <strong className="block text-amber-300 mb-0.5">📜 Audit Trail &amp; Proof Certificates</strong>
                <span className="text-stone-300">Every coordinate pin, approval, and escrow action is logged in an immutable ledger with PDF Proof Certificates.</span>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className={`p-4 border-t flex items-center justify-between shrink-0 ${
          isDark ? 'bg-[#0f0c08] border-stone-800' : 'bg-stone-50 border-stone-200'
        }`}>
          <span className="text-[11px] font-mono opacity-70">CanvrLab Studio Engine &bull; All Tools Active</span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl font-heading font-bold text-xs text-white bg-[#f97316] hover:bg-[#ea580c] shadow-md transition-all active:scale-95"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
