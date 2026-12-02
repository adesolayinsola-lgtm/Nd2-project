import React from 'react';
import {
  Check,
  CheckCircle2,
  FileCode2,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import { Theme } from '../../types/theme';
import { ScrollReveal } from './ScrollReveal';
import { CollaboratorCursor, LuminaArtworkBoard, PreviewPushPin } from './PreviewArtworks';

interface HowItWorksWorkflowProps {
  theme: Theme;
}

export const HowItWorksWorkflow: React.FC<HowItWorksWorkflowProps> = ({ theme }) => {
  const isDark = theme === 'dark';

  return (
    <section className="space-y-6 sm:space-y-8 py-8">
      {/* Section Header */}
      <ScrollReveal animation="fade-up" delay={0} duration={200} className="max-w-2xl space-y-2">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
          STUDIO PLATFORM TOUR
        </div>
        <h2 className="text-2xl sm:text-4xl font-heading font-black tracking-tight">
          Real Application Canvas &amp; Workspace Architecture
        </h2>
        <p className={`text-xs sm:text-sm font-medium ${isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'}`}>
          Three transparent steps powered by our real sub-pixel canvas proofing engine and milestone escrow vault.
        </p>
      </ScrollReveal>

      {/* 3 Step Non-Interactive Workflow Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6">
        {/* STEP 01: Mirrors UploadVersionModal.tsx */}
        <ScrollReveal
          animation="fade-up"
          delay={0}
          duration={200}
          className={`p-6 rounded-3xl border flex flex-col justify-between ${
            isDark
              ? 'bg-[#140f0a] border-stone-800'
              : 'bg-white border-stone-200 shadow-xs'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-[#f97316]/15 text-[#f97316] font-mono font-bold text-base flex items-center justify-center">
                01
              </div>
              <span className="text-[10px] font-mono font-bold text-amber-500">
                300 DPI VECTOR MESH
              </span>
            </div>

            <h3 className={`text-base sm:text-lg font-heading font-black tracking-tight ${isDark ? 'text-white' : 'text-stone-900'}`}>
              Ingest Master Artwork into Vault
            </h3>

            <p className={`text-xs font-normal leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
              Upload production SVGs, PNGs, or layout comps. CanvrLab extracts DPI metadata and seals the master draft inside encrypted storage while serving a watermarked proofing stream.
            </p>

            {/* 1-to-1 UploadVersionModal.tsx Non-Interactive Replica */}
            <div
              className={`rounded-2xl border overflow-hidden shadow-lg pointer-events-none select-none ${
                isDark ? 'bg-[#140f0a] border-stone-800 text-[#f7f2eb]' : 'bg-white border-stone-200 text-[#1c1611]'
              }`}
              aria-hidden="true"
            >
              {/* Gray-Brown Header (#3e3832) */}
              <div className="p-3 bg-[#3e3832] text-[#f7f5f2] border-b border-[#2d2722] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-heading font-black text-white truncate">
                    Upload Iterative Revision (v2.4)
                  </div>
                  <div className="text-[10px] font-medium text-[#d6cec5] truncate">
                    Uploaded by Emeka Nelson &bull; Master Vault
                  </div>
                </div>
                <div className="p-1 rounded-lg border border-[#5d544b] text-stone-300 shrink-0">
                  <X className="w-3 h-3" />
                </div>
              </div>

              {/* Body */}
              <div className="p-3.5 space-y-2.5 text-[11px]">
                {/* Dashed Drop Area */}
                <div
                  className={`border-2 border-dashed rounded-xl p-3 text-center space-y-1 ${
                    isDark ? 'border-stone-800 bg-[#120b05]' : 'border-stone-300 bg-stone-50'
                  }`}
                >
                  <div className="flex items-center justify-center gap-1.5 font-heading text-xs font-bold text-[#f97316]">
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>Upload Design File</span>
                  </div>
                  <div className="flex items-center justify-center gap-1.5 font-heading font-bold text-[11px]">
                    <FileCode2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="truncate">Lumina_Brand_Master_v2.4.svg</span>
                  </div>
                  <div className="text-[9px] opacity-75 font-mono">
                    1920&times;1080 px &bull; 300 DPI &bull; Master Locked
                  </div>
                </div>

                {/* Changelog Notes Replica */}
                <div>
                  <div className="text-[10px] font-heading font-bold mb-1 opacity-80">
                    Revision Changelog / Designer Notes
                  </div>
                  <div
                    className={`px-2.5 py-2 rounded-lg text-[10px] font-medium border leading-snug ${
                      isDark ? 'bg-[#120b05] border-stone-800 text-stone-200' : 'bg-white border-stone-200 text-stone-800'
                    }`}
                  >
                    Calibrated +4px optical kerning per Sophia Okon pin #2 feedback.
                  </div>
                </div>

                {/* Submit Footer Replica */}
                <div className="flex items-center justify-between pt-2 border-t border-stone-200 dark:border-stone-800">
                  <span className="text-[10px] font-mono text-emerald-500 font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>AES-256 Vault Ready</span>
                  </span>
                  <div className="px-3 py-1.5 rounded-xl font-heading font-bold text-[10px] text-white bg-[#f97316] shadow-xs">
                    Ingest Version v2.4 &rarr;
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            className={`mt-5 pt-3 border-t flex items-center justify-between text-xs font-mono font-bold ${
              isDark ? 'border-stone-800 text-stone-400' : 'border-stone-200 text-stone-500'
            }`}
          >
            <span className="text-[10px]">Automatic 300 DPI &amp; Dimension Extraction</span>
            <span className="text-sm text-[#f97316]">&rarr;</span>
          </div>
        </ScrollReveal>

        {/* STEP 02: Mirrors VersionCompareModal.tsx + ProofingCanvas.tsx */}
        <ScrollReveal
          animation="fade-up"
          delay={0}
          duration={200}
          className={`p-6 rounded-3xl border flex flex-col justify-between ${
            isDark
              ? 'bg-[#140f0a] border-stone-800'
              : 'bg-white border-stone-200 shadow-xs'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-[#f97316]/15 text-[#f97316] font-mono font-bold text-base flex items-center justify-center">
                02
              </div>
              <span className="text-[10px] font-mono font-bold text-amber-500">
                SUB-PIXEL COORD PINS
              </span>
            </div>

            <h3 className={`text-base sm:text-lg font-heading font-black tracking-tight ${isDark ? 'text-white' : 'text-stone-900'}`}>
              Share Tokenized Review &amp; Pin Edits
            </h3>

            <p className={`text-xs font-normal leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
              Send a one-click HMAC link. Clients click exact coordinates to attach pushpins, inspect v2.3 vs v2.4 split diffs, and confirm fixes live without logins.
            </p>

            {/* 1-to-1 VersionCompareModal.tsx + ProofingCanvas.tsx Non-Interactive Replica */}
            <div
              className={`rounded-2xl border overflow-hidden shadow-lg pointer-events-none select-none ${
                isDark ? 'bg-[#140f0a] border-stone-800 text-[#f7f2eb]' : 'bg-white border-stone-200 text-[#1c1611]'
              }`}
              aria-hidden="true"
            >
              {/* Modal Top Bar (#3e3832) */}
              <div className="p-2.5 bg-[#3e3832] text-[#f7f5f2] border-b border-[#2d2722] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="px-1.5 py-0.5 rounded bg-[#f97316] text-white font-mono font-bold text-[9px] shrink-0">
                    DIFF
                  </div>
                  <span className="text-[11px] font-heading font-black text-white truncate">
                    Lumina Brand &bull; Compare
                  </span>
                </div>

                {/* Compare Mode Toggle Replica */}
                <div className="flex items-center p-0.5 rounded-lg border border-stone-600 bg-[#312b25] text-[9px] shrink-0">
                  <span className="px-1.5 py-0.5 rounded font-heading font-bold text-[#d6cec5]">Fade</span>
                  <span className="px-1.5 py-0.5 rounded font-heading font-bold bg-[#f97316] text-white">Split</span>
                  <span className="px-1.5 py-0.5 rounded font-heading font-bold text-[#d6cec5]">Dual</span>
                </div>
              </div>

              {/* Dynamic Controls Sub-Bar */}
              <div
                className={`px-3 py-1.5 border-b flex items-center justify-between text-[10px] font-mono ${
                  isDark ? 'bg-[#080604] border-[#291b10]' : 'bg-[#fdfbf7] border-[#eeddc8]'
                }`}
              >
                <span className="font-bold">v2.3 &harr; v2.4</span>
                <span className="text-[#f97316] font-bold">X: 58.4% Y: 36.2%</span>
              </div>

              {/* Viewport Stage (wan-dot-grid-canvas-white) */}
              <div className="relative wan-dot-grid-canvas-white p-3.5 flex items-center justify-center">
                <div className="relative w-full aspect-16/10 rounded-lg overflow-hidden border border-black/15 shadow-md bg-white">
                  <LuminaArtworkBoard variant="brand" compact />

                  {/* Split Screen Swipe Divider Line */}
                  <div className="absolute top-0 bottom-0 left-[52%] w-0.5 bg-amber-500 z-20 shadow-md">
                    <div className="w-5 h-5 rounded-full bg-amber-500 text-black shadow-md flex items-center justify-center -translate-x-1/2 absolute top-1/2 -translate-y-1/2 font-bold font-mono text-[9px]">
                      &harr;
                    </div>
                  </div>

                  {/* Active Pushpin #2 + Live Collaborator Cursor */}
                  <PreviewPushPin pinNumber={2} status="in_progress" xPercent={58.4} yPercent={42} isSelected />
                  <CollaboratorCursor name="Sophia Okon" xPercent={66} yPercent={22} color="#0284c7" />
                </div>
              </div>

              {/* Bottom Changelog & Live Review Strip */}
              <div
                className={`px-3 py-2 border-t flex items-center justify-between text-[10px] ${
                  isDark ? 'bg-[#0a0704] border-[#291b10]' : 'bg-[#faf3ea] border-[#eeddc8]'
                }`}
              >
                <span className="truncate">
                  <strong className="text-amber-500 mr-1">v2.4:</strong>
                  <span className="opacity-85">Sophia Okon reviewing pin #2</span>
                </span>
                <span className="font-mono font-bold text-amber-500 shrink-0 ml-2">In Review</span>
              </div>
            </div>
          </div>

          <div
            className={`mt-5 pt-3 border-t flex items-center justify-between text-xs font-mono font-bold ${
              isDark ? 'border-stone-800 text-stone-400' : 'border-stone-200 text-stone-500'
            }`}
          >
            <span className="text-[10px]">2-Way Realtime Studio Synchronization</span>
            <span className="text-sm text-[#f97316]">&rarr;</span>
          </div>
        </ScrollReveal>

        {/* STEP 03: Mirrors ClientApprovalModal.tsx + ProofCertificateModal.tsx */}
        <ScrollReveal
          animation="fade-up"
          delay={0}
          duration={200}
          className={`p-6 rounded-3xl border flex flex-col justify-between ${
            isDark
              ? 'bg-[#140f0a] border-stone-800'
              : 'bg-white border-stone-200 shadow-xs'
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-[#f97316]/15 text-[#f97316] font-mono font-bold text-base flex items-center justify-center">
                03
              </div>
              <span className="text-[10px] font-mono font-bold text-emerald-500">
                ₦ NGN ESCROW DISBURSED
              </span>
            </div>

            <h3 className={`text-base sm:text-lg font-heading font-black tracking-tight ${isDark ? 'text-white' : 'text-stone-900'}`}>
              Cryptographic Sign-Off &amp; Escrow Release
            </h3>

            <p className={`text-xs font-normal leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
              Once pushpins are resolved, the client applies their legal digital signature to approve v2.4. Agreed milestone escrow funds release immediately to the creator&rsquo;s bank ledger.
            </p>

            {/* 1-to-1 ClientApprovalModal.tsx + ProofCertificateModal.tsx Non-Interactive Replica */}
            <div
              className={`rounded-2xl border overflow-hidden shadow-lg pointer-events-none select-none ${
                isDark ? 'bg-[#140f0a] border-stone-800 text-[#f7f2eb]' : 'bg-white border-stone-200 text-[#1c1611]'
              }`}
              aria-hidden="true"
            >
              {/* Gray-Brown Header (#3e3832) */}
              <div className="p-3 bg-[#3e3832] text-[#f7f5f2] border-b border-[#2d2722] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-heading font-black text-white flex items-center gap-1.5">
                    <span className="truncate">Formal Sign-Off &amp; Release</span>
                    <span className="text-[9px] bg-black/25 text-amber-300 font-mono font-bold px-1.5 py-0.5 rounded border border-white/20 shrink-0">
                      v2.4
                    </span>
                  </div>
                  <div className="text-[10px] text-[#d6cec5] truncate">
                    Lumina Brand Identity &bull; CERT-LUMINA88X
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                  Approved ✓
                </span>
              </div>

              {/* Modal Body */}
              <div className="p-3.5 space-y-2.5 text-[11px]">
                {/* Escrow Disbursement Box */}
                <div
                  className={`p-3 rounded-xl border space-y-1.5 ${
                    isDark ? 'bg-[#181109] border-stone-800' : 'bg-stone-50 border-stone-200'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-heading font-bold text-[10px] opacity-85">Escrow Funds Disbursed:</span>
                    <span className="font-mono font-black text-sm text-amber-500">₦250,000 ($160)</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="opacity-80">Beneficiary Designer:</span>
                    <span className="font-bold">Emeka Nelson (Design Studio)</span>
                  </div>
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="opacity-80">Production Deliverable:</span>
                    <span className="text-emerald-500 font-bold">Unseals Master Vault ✓</span>
                  </div>
                </div>

                {/* Legal Digital Signature & Certificate Seal */}
                <div
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                    isDark ? 'bg-emerald-950/20 border-emerald-500/30' : 'bg-emerald-50 border-emerald-200'
                  }`}
                >
                  <div>
                    <div className="text-[9px] font-mono font-bold uppercase tracking-wider text-emerald-500">
                      Legal Client Signature
                    </div>
                    <div className="font-serif italic font-bold text-sm">Sophia Okon</div>
                  </div>
                  <div className="flex items-center gap-1 text-emerald-500 font-mono text-[10px] font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Official Sign-Off</span>
                  </div>
                </div>

                {/* Submit Action Bar Replica */}
                <div className="pt-2 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[10px] text-emerald-500 font-mono font-bold">
                    <Check className="w-3 h-3 stroke-[3]" />
                    <span>NUBAN Settled</span>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-[#f97316] text-white font-heading font-bold text-[10px] shadow-sm flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Confirm &amp; Disburse ₦ &rarr;</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            className={`mt-5 pt-3 border-t flex items-center justify-between text-xs font-mono font-bold ${
              isDark ? 'border-stone-800 text-stone-400' : 'border-stone-200 text-stone-500'
            }`}
          >
            <span className="text-[10px]">Cryptographic Proof Certificate Generated</span>
            <span className="text-sm text-[#f97316]">&rarr;</span>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};
