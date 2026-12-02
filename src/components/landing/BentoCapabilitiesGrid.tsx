import React from 'react';
import { Theme } from '../../types/theme';
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Share2,
  MessageSquare,
  MapPin,
  Square,
  Pencil,
  Hand,
  ZoomIn,
  ZoomOut,
  Ruler,
  Grid,
  Eye,
  ShieldAlert,
  Layers,
  AlertCircle,
  Clock,
  Edit3,
  Trash2,
  Send,
  Check,
  X,
  Building2,
  Copy,
  Plus,
} from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';
import { CollaboratorCursor, LuminaArtworkBoard, PreviewPushPin } from './PreviewArtworks';

interface BentoCapabilitiesGridProps {
  theme: Theme;
  onOpenCanvasDemo?: () => void;
  onOpenPricing?: () => void;
  onOpenEscrowAudit?: () => void;
}

export const BentoCapabilitiesGrid: React.FC<BentoCapabilitiesGridProps> = ({
  theme,
  onOpenEscrowAudit,
}) => {
  const isDark = theme === 'dark';

  return (
    <section className="space-y-6 sm:space-y-8 py-8">
      {/* Section Header */}
      <ScrollReveal animation="fade-up" delay={0} duration={200} className="max-w-2xl space-y-2">
        <h2 className="text-2xl sm:text-4xl font-heading font-black tracking-tight text-balance">
          Precision-Built for Commercial Design Delivery
        </h2>
        <p className={`text-xs sm:text-sm font-medium leading-relaxed ${isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'}`}>
          Eliminate ambiguous email chains and payment uncertainty with a single mathematical proofing workspace.
        </p>
      </ScrollReveal>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6">
        {/* Bento 1: Sub-Pixel Coordinate Pushpins (7-Col) -> Mirrors ProofingCanvas.tsx + CanvasRuler.tsx + AuthenticPushPin.tsx */}
        <ScrollReveal
          animation="fade-up"
          delay={0}
          duration={200}
          className={`md:col-span-7 p-6 sm:p-8 rounded-[3px] border flex flex-col justify-between transition-all ${
            isDark
              ? 'bg-[#140f0a] border-stone-800 hover:border-stone-700'
              : 'bg-white border-stone-200 hover:border-stone-300 shadow-xs'
          }`}
        >
          <div className="space-y-2">
            <h3 className="text-xl sm:text-2xl font-heading font-black tracking-tight">
              Sub-Pixel Coordinate Pushpins
            </h3>
            <p className={`text-xs sm:text-sm font-normal leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
              Replace confusing feedback like &ldquo;move the header up a bit&rdquo; with 0.01% normalized coordinates. Clients click precisely where adjustments are needed, recording category tags and priority flags.
            </p>
          </div>

          {/* 1-to-1 Non-Interactive ProofingCanvas Snapshot */}
          <div
            className="mt-6 rounded-[3px] border border-stone-300 dark:border-stone-800 overflow-hidden shadow-md pointer-events-none select-none flex flex-col"
            aria-hidden="true"
          >
            {/* Studio Top Control Bar (#2e2924) */}
            <div className="h-11 px-2.5 sm:px-3.5 bg-[#2e2924] border-b border-[#554c43] text-[#f5efe8] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="p-1 px-2 rounded-lg text-[10px] font-heading font-bold flex items-center gap-1 bg-[#f97316] text-white shadow-xs shrink-0">
                  <ArrowLeft className="w-3 h-3" />
                  <span className="hidden sm:inline">Projects</span>
                </div>
                <span
                  className="text-xs font-heading font-black text-white tracking-tight truncate"
                  style={{ fontFamily: "'Clash Display', -apple-system, sans-serif" }}
                >
                  Lumina Brand Identity
                </span>
                <div className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg border border-[#554c43] bg-[#221d18]">
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-heading font-bold text-stone-300">
                    v2.3
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-heading font-bold bg-[#f97316] text-white">
                    v2.4
                  </span>
                  <span className="px-1 py-0.5 text-[9px] font-bold text-stone-300 flex items-center gap-0.5">
                    <Plus className="w-2.5 h-2.5" />
                    <span>Ver</span>
                  </span>
                </div>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                  In Review
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="px-2 py-0.5 rounded-lg border border-[#554c43] bg-[#221d18] text-stone-200 text-[10px] font-heading font-bold hidden sm:flex items-center gap-1.5">
                  <div className="flex -space-x-1 items-center">
                    <div className="w-4 h-4 rounded-full bg-[#f97316] text-white flex items-center justify-center text-[8px] font-black ring-1 ring-black">
                      J
                    </div>
                    <div className="w-4 h-4 rounded-full bg-[#0284c7] text-white flex items-center justify-center text-[8px] font-black ring-1 ring-black">
                      J
                    </div>
                  </div>
                  <span>Team</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </div>

                <div className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-heading font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Approve</span>
                </div>
                <div className="w-6 h-6 rounded-lg bg-[#f97316] text-white flex items-center justify-center">
                  <Share2 className="w-3 h-3" />
                </div>
                <div className="px-2 py-1 rounded-lg bg-[#f97316] text-white text-[10px] font-bold hidden sm:flex items-center gap-1">
                  <MessageSquare className="w-3 h-3" />
                  <span>Feedback</span>
                </div>
              </div>
            </div>

            {/* Main Canvas Review Stage (wan-dot-grid-canvas-white) */}
            <div className="relative wan-dot-grid-canvas-white p-5 sm:p-8 pl-14 sm:pl-20 pt-9 pb-10 flex items-center justify-center min-h-[295px] overflow-hidden">
              {/* Left Floating Vertical Tool Island (#1a1510/95) */}
              <div className="absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-1.5 p-1.5 rounded-2xl bg-[#1a1510]/95 border border-stone-700/70 shadow-xl text-white">
                <div className="flex flex-col gap-1 p-0.5 rounded-xl bg-black/30 border border-white/5">
                  <div className="relative w-7 h-7 rounded-lg flex items-center justify-center bg-[#f97316] text-white">
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-300">
                    <Square className="w-3.5 h-3.5" />
                  </div>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-300">
                    <Pencil className="w-3.5 h-3.5" />
                  </div>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-300">
                    <Hand className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="w-5 h-px bg-stone-700/60" />
                <div className="flex flex-col items-center gap-0.5 text-[9px] font-mono font-bold text-amber-400">
                  <ZoomIn className="w-3 h-3 text-stone-300" />
                  <span>100%</span>
                  <ZoomOut className="w-3 h-3 text-stone-300" />
                </div>
                <div className="w-5 h-px bg-stone-700/60" />
                <div className="flex flex-col gap-1">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-amber-500/20 text-amber-400 border border-amber-500/50">
                    <Ruler className="w-3.5 h-3.5" />
                  </div>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-amber-500/20 text-amber-400 border border-amber-500/50">
                    <Grid className="w-3.5 h-3.5" />
                  </div>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-emerald-500/20 text-emerald-400 border border-emerald-500/50">
                    <Eye className="w-3.5 h-3.5" />
                  </div>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-400">
                    <ShieldAlert className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>

              {/* Asset Frame + CanvasRuler Replica */}
              <div className="relative w-full max-w-[440px] shadow-2xl rounded-[3px] border border-black/15 bg-white">
                {/* Top Horizontal Ruler */}
                <div className="absolute -top-5 left-0 right-0 h-4 border-b bg-[#faf4ec]/95 border-[#e2cbaf] text-[#735133] flex items-end justify-between px-2">
                  {[0, 400, 800, 1200, 1600, 1920].map((tick) => (
                    <div key={tick} className="flex flex-col items-center">
                      <span className="text-[7px] font-mono leading-none mb-0.5">{tick}</span>
                      <div className="w-px h-1.5 bg-[#a86224]" />
                    </div>
                  ))}
                  <div className="absolute right-0 -top-4 text-[8px] font-mono font-bold px-1 py-0.2 rounded border border-amber-500/40 bg-amber-500/10 text-amber-600">
                    W: 1920px
                  </div>
                </div>

                {/* Left Vertical Ruler */}
                <div className="absolute top-0 -left-6 bottom-0 w-5 border-r bg-[#faf4ec]/95 border-[#e2cbaf] text-[#735133] flex flex-col items-end justify-between py-2">
                  {[0, 300, 600, 900, 1080].map((tick) => (
                    <div key={tick} className="flex items-center">
                      <span className="text-[7px] font-mono leading-none mr-0.5">{tick}</span>
                      <div className="h-px w-1.5 bg-[#a86224]" />
                    </div>
                  ))}
                  <div className="absolute -left-1 -bottom-4 text-[8px] font-mono font-bold px-1 rounded border border-amber-500/40 bg-amber-500/10 text-amber-600 whitespace-nowrap">
                    H: 1080px
                  </div>
                </div>

                {/* Corner Resize Knobs */}
                <div className="absolute -top-1.5 -left-1.5 w-3 h-3 rounded-full border-2 border-white bg-[#f97316] shadow-sm z-20" />
                <div className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full border-2 border-white bg-[#f97316] shadow-sm z-20" />
                <div className="absolute -bottom-1.5 -left-1.5 w-3 h-3 rounded-full border-2 border-white bg-[#f97316] shadow-sm z-20" />
                <div className="absolute -bottom-1.5 -right-1.5 w-3 h-3 rounded-full border-2 border-white bg-[#f97316] shadow-sm z-20" />

                {/* Artwork Stage with Orange Dashed Sizing Grid Overlay */}
                <div className="relative aspect-16/10 w-full overflow-hidden rounded-[3px]">
                  <LuminaArtworkBoard variant="brand" />

                  <svg className="absolute inset-0 w-full h-full opacity-35 pointer-events-none">
                    <defs>
                      <pattern id="bento-sizing-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                        <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#ea580c" strokeWidth="0.7" strokeDasharray="2 2" />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#bento-sizing-grid)" />
                  </svg>

                  {/* Resolved Box Annotation #1 */}
                  <div
                    className="absolute border-2 border-emerald-500/70 bg-emerald-500/10 rounded-[2px]"
                    style={{ left: '9%', top: '33%', width: '24%', height: '42%' }}
                  />
                  <PreviewPushPin pinNumber={1} status="resolved" xPercent={21} yPercent={33} />

                  {/* Active Open Pushpin #2 */}
                  <PreviewPushPin pinNumber={2} status="in_progress" xPercent={58.4} yPercent={36.2} isSelected />

                  {/* Live Collaborator Cursor: Sophia Okon */}
                  <CollaboratorCursor name="Sophia Okon" xPercent={74} yPercent={24} color="#0284c7" />
                </div>

                {/* Selected Pushpin Detail Bubble (Anchored at Pin #2) */}
                <div
                  className={`absolute z-30 w-56 sm:w-64 rounded-2xl border shadow-2xl p-2.5 text-[10px] ${
                    isDark
                      ? 'liquid-glass-card-dark border-white/15 text-[#f7f2eb]'
                      : 'liquid-glass-card border-stone-200/90 text-[#1c1611]'
                  }`}
                  style={{ left: '58.4%', top: '39%', transform: 'translateX(-45%)' }}
                >
                  <div className="flex items-center justify-between pb-1.5 border-b border-black/10 dark:border-white/10 mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-heading font-black text-white bg-orange-600">
                        #2
                      </span>
                      <div className="leading-tight">
                        <span className="font-heading text-[10px] font-bold block">Sophia Okon</span>
                        <span className="text-[8px] font-mono opacity-75">(58.4%, 36.2%)</span>
                      </div>
                    </div>
                    <span className="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold text-[#f97316] bg-orange-500/10 border border-orange-500/20">
                      Fixing
                    </span>
                  </div>
                  <div className={`p-1.5 rounded-lg border text-[10px] font-medium leading-snug ${
                    isDark ? 'bg-black/40 border-stone-800' : 'bg-white/90 border-stone-200'
                  }`}>
                    Kerning calibrated +4px; verify baseline against 100px guide before sign-off.
                  </div>
                  <div className="flex items-center justify-between gap-1.5 mt-1.5 pt-1 border-t border-black/5 dark:border-white/5">
                    <span className="text-[9px] opacity-60 font-mono">Emeka Nelson: Checking v2.4</span>
                    <span className="px-2 py-0.5 rounded bg-[#f97316] text-white font-bold text-[8px]">Reply</span>
                  </div>
                </div>
              </div>

              {/* Floating Bottom Instruction Pill */}
              <div className={`absolute bottom-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full border shadow-md text-[9px] font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                isDark ? 'bg-[#18120c]/95 border-white/10 text-stone-300' : 'bg-white/95 border-stone-200 text-stone-700'
              }`}>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Synced with Emeka Nelson &amp; Sophia Okon &bull; Precision coordinates active</span>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Bento 2: Organized Feedback Channel (5-Col) -> Mirrors ProofingCanvas Right Drawer + PinCommentThread.tsx */}
        <ScrollReveal
          animation="fade-up"
          delay={0}
          duration={200}
          className={`md:col-span-5 p-6 sm:p-8 rounded-[3px] border flex flex-col justify-between transition-all ${
            isDark
              ? 'bg-[#140f0a] border-stone-800 hover:border-stone-700'
              : 'bg-white border-stone-200 hover:border-stone-300 shadow-xs'
          }`}
        >
          <div className="space-y-2">
            <h3 className="text-xl sm:text-2xl font-heading font-black tracking-tight">
              Organized Feedback Channel
            </h3>
            <p className={`text-xs sm:text-sm font-normal leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
              Group comments, priority tags, and revision threads into one structured channel with clear ownership and timestamps.
            </p>
          </div>

          {/* 1-to-1 Non-Interactive Feedback Drawer + PinCommentThread Snapshot */}
          <div
            className={`mt-6 rounded-[3px] border overflow-hidden shadow-md pointer-events-none select-none flex flex-col ${
              isDark ? 'bg-[#0f0c08] border-stone-800 text-[#f7f2eb]' : 'bg-white border-stone-200 text-[#1c1611]'
            }`}
            aria-hidden="true"
          >
            {/* Drawer Header */}
            <div className="px-3.5 py-2.5 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5 text-[#f97316]" />
                <span className="font-heading text-xs font-black">Revisions (4)</span>
              </div>
              <X className="w-3.5 h-3.5 opacity-60" />
            </div>

            {/* Underline Filter Tabs */}
            <div className="px-3.5 py-1.5 border-b border-black/10 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="py-1 px-1.5 text-[11px] font-heading font-bold text-[#f97316] border-b-2 border-[#f97316] flex items-center gap-1">
                <Layers className="w-3 h-3" />
                <span>All (4)</span>
              </div>
              <div className="py-1 px-1.5 text-[11px] font-heading font-bold text-stone-400 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 text-rose-500" />
                <span>(2)</span>
              </div>
              <div className="py-1 px-1.5 text-[11px] font-heading font-bold text-stone-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                <span>Done (2)</span>
              </div>
            </div>

            {/* Active PinCommentThread Replica */}
            <div className="p-3 space-y-2.5">
              <div className={`rounded-2xl border overflow-hidden shadow-sm ${
                isDark ? 'liquid-glass-dark border-white/10' : 'liquid-glass border-stone-200/80'
              }`}>
                {/* Gray-Brown Header */}
                <div className="p-2.5 bg-[#3e3832]/85 text-[#f7f5f2] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-heading font-black text-white bg-orange-600">
                      #2
                    </span>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-heading font-bold text-white">Sophia Okon</span>
                        <span className="text-[9px] font-mono text-stone-300 font-bold">(58.4%, 36.2%)</span>
                      </div>
                      <span className="text-[8px] font-mono text-stone-300 opacity-80 block">Today at 10:14 AM</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="p-1 px-1.5 rounded bg-white/10 text-amber-300 text-[9px] font-bold flex items-center gap-1">
                      <Edit3 className="w-2.5 h-2.5" />
                      <span>Edit</span>
                    </span>
                    <Trash2 className="w-3 h-3 text-rose-300" />
                  </div>
                </div>

                {/* Review Status Strip */}
                <div className={`px-3 py-1.5 border-b flex items-center justify-between text-[9px] ${
                  isDark ? 'border-white/5 bg-black/20' : 'border-black/5 bg-white/40'
                }`}>
                  <span className="font-heading font-bold opacity-75 uppercase tracking-wider">Review Status:</span>
                  <div className="flex items-center gap-2 font-heading font-bold">
                    <span className="text-stone-400 opacity-60 flex items-center gap-0.5">
                      <AlertCircle className="w-2.5 h-2.5" /> Open
                    </span>
                    <span className="text-orange-500 font-extrabold flex items-center gap-0.5">
                      <Clock className="w-2.5 h-2.5" /> Fixing
                    </span>
                    <span className="text-stone-400 opacity-60 flex items-center gap-0.5">
                      <CheckCircle2 className="w-2.5 h-2.5" /> Resolved
                    </span>
                  </div>
                </div>

                {/* Thread Comments */}
                <div className="p-2.5 space-y-2 text-[11px]">
                  <div className={`p-2 rounded-xl border ${isDark ? 'liquid-glass-card-dark' : 'liquid-glass-card'}`}>
                    <div className="flex items-center justify-between text-[10px] mb-0.5">
                      <span className="font-heading font-bold">Sophia Okon</span>
                      <span className="text-[8px] font-mono opacity-60">10:14 AM</span>
                    </div>
                    <p className="font-medium leading-snug text-[11px]">
                      Adjust LUMINA display kerning +4px and align emblem baseline.
                    </p>
                  </div>

                  <div className={`p-2 rounded-xl border ml-2 ${isDark ? 'liquid-glass-card-dark' : 'liquid-glass-card'}`}>
                    <div className="flex items-center justify-between text-[10px] mb-0.5">
                      <span className="font-heading font-bold text-[#f97316]">Emeka Nelson</span>
                      <span className="text-[8px] font-mono opacity-60">10:18 AM</span>
                    </div>
                    <p className="font-medium leading-snug text-[11px]">
                      Calibrated on v2.4 master SVG — marking ready for final look.
                    </p>
                  </div>
                </div>

                {/* Reply Bar Replica */}
                <div className={`px-2.5 py-2 border-t flex items-center gap-1.5 ${
                  isDark ? 'border-white/10 bg-black/30' : 'border-black/5 bg-white/50'
                }`}>
                  <div className={`flex-1 px-2.5 py-1 rounded-lg text-[10px] border opacity-75 ${
                    isDark ? 'bg-[#181109] border-stone-800 text-stone-400' : 'bg-white border-stone-200 text-stone-500'
                  }`}>
                    Reply to revision thread...
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-[#f97316] text-white font-heading font-bold text-[10px] flex items-center gap-1">
                    <Send className="w-2.5 h-2.5" />
                    <span>Reply</span>
                  </div>
                </div>
              </div>

              {/* Collapsed Pin Row #1 */}
              <div className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-[10px] ${
                isDark ? 'liquid-glass-card-dark border-stone-800' : 'liquid-glass-card border-stone-200'
              }`}>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-4 h-4 rounded-full bg-emerald-600 text-white font-heading font-black text-[9px] flex items-center justify-center shrink-0">
                    #1
                  </span>
                  <span className="font-heading font-bold truncate">Sophia Okon</span>
                  <span className="text-emerald-500 font-mono font-bold flex items-center gap-0.5 shrink-0">
                    <CheckCircle2 className="w-2.5 h-2.5" /> Resolved
                  </span>
                </div>
                <span className="font-mono opacity-60 shrink-0">21.0%, 33.0%</span>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Bento 3: Zero-Login Client Portal (5-Col) -> Mirrors App.tsx Client Guest Portal & Banner */}
        <ScrollReveal
          animation="fade-up"
          delay={0}
          duration={200}
          className={`md:col-span-5 p-6 sm:p-8 rounded-[3px] border flex flex-col justify-between transition-all ${
            isDark
              ? 'bg-[#140f0a] border-stone-800 hover:border-stone-700'
              : 'bg-white border-stone-200 hover:border-stone-300 shadow-xs'
          }`}
        >
          <div className="space-y-2">
            <h3 className="text-xl sm:text-2xl font-heading font-black tracking-tight">
              Zero-Login Client Portal
            </h3>
            <p className={`text-xs sm:text-sm font-normal leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
              Never force executives to create passwords. Generate cryptographic signed tokens that let stakeholders review, markup, and approve directly from WhatsApp or desktop.
            </p>
          </div>

          {/* 1-to-1 Non-Interactive Client Portal Snapshot */}
          <div
            className={`mt-6 rounded-[3px] border overflow-hidden shadow-md pointer-events-none select-none ${
              isDark ? 'bg-[#0e0b07] border-stone-800 text-[#f7f2eb]' : 'bg-[#faf9f6] border-stone-200 text-[#1c1611]'
            }`}
            aria-hidden="true"
          >
            {/* Client Guest Banner (App.tsx lines 1067-1088) */}
            <div className={`border-b px-3 py-2 text-[10px] flex items-center justify-between gap-2 ${
              isDark ? 'bg-[#18130e] border-stone-800 text-[#f5efe8]' : 'bg-stone-100 border-stone-200 text-stone-800'
            }`}>
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 font-heading text-[9px] font-bold border border-emerald-500/30 shrink-0">
                  Client Portal
                </span>
                <span className="truncate font-medium">
                  Reviewer: <strong>Sophia Okon</strong>
                </span>
              </div>
              <div className="flex items-center gap-1 font-mono text-[9px] text-emerald-500 font-bold shrink-0">
                <span className="inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                <span>Studio Sync</span>
              </div>
            </div>

            {/* Client Deliverable Card (App.tsx lines 1303-1359) */}
            <div className="p-3.5 space-y-3">
              <div className={`rounded-2xl border p-3.5 space-y-3 ${
                isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200 shadow-2xs'
              }`}>
                <div className={`h-28 rounded-xl overflow-hidden border flex items-center justify-center p-2 relative ${
                  isDark ? 'bg-[#0d0a07] border-stone-800 wan-dot-grid-dark' : 'bg-[#ffffff] border-stone-200 wan-dot-grid-light'
                }`}>
                  <div className="w-full h-full max-w-[180px]">
                    <LuminaArtworkBoard variant="brand" compact />
                  </div>
                  <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/75 text-white text-[8px] font-mono font-bold">
                    v2.4
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-mono font-black uppercase tracking-wider text-[#f97316]">
                      Brand Identity
                    </span>
                    <span className="font-mono font-black text-amber-500">
                      ₦250,000 ($160) in Escrow
                    </span>
                  </div>
                  <div className="text-sm font-heading font-black mt-0.5">
                    Lumina Brand Identity &amp; Spec
                  </div>
                  <p className={`text-[10px] mt-0.5 font-medium ${isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'}`}>
                    Designer: <strong>Emeka Nelson</strong> &bull; Version v2.4
                  </p>
                </div>

                <div className={`pt-2 border-t flex items-center justify-between text-[10px] ${
                  isDark ? 'border-stone-800' : 'border-stone-200'
                }`}>
                  <span className="text-rose-500 font-heading font-bold flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    <span>2 Open Pushpins</span>
                  </span>
                  <span className="font-heading font-bold text-[#f97316]">
                    Enter Review &rarr;
                  </span>
                </div>
              </div>

              {/* Active HMAC Token Strip */}
              <div className={`px-3 py-2 rounded-[3px] border font-mono text-[10px] flex items-center justify-between ${
                isDark ? 'bg-[#140f0a] border-stone-800 text-stone-300' : 'bg-white border-stone-200 text-stone-700'
              }`}>
                <span className="opacity-70">HMAC Session:</span>
                <span className="text-emerald-500 font-bold">pm_sec_lumina88x &bull; Verified</span>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Bento 4: Milestone Escrow Custody (7-Col) -> Mirrors EscrowAuditModal.tsx + MilestoneEscrowBar.tsx */}
        <ScrollReveal
          animation="fade-up"
          delay={0}
          duration={200}
          className={`md:col-span-7 p-6 sm:p-8 rounded-[3px] border flex flex-col justify-between transition-all ${
            isDark
              ? 'bg-[#140f0a] border-stone-800 hover:border-stone-700'
              : 'bg-white border-stone-200 hover:border-stone-300 shadow-xs'
          }`}
        >
          <div className="space-y-2">
            <h3 className="text-xl sm:text-2xl font-heading font-black tracking-tight">
              Milestone Escrow Custody (₦ NGN)
            </h3>
            <p className={`text-xs sm:text-sm font-normal leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
              Ensure designers get paid and clients get exact deliverables. Funds are secured in cryptographic custody at project kickoff and automatically disbursed once the client signs off.
            </p>
          </div>

          <div className="mt-6 space-y-3">
            {/* 1-to-1 Non-Interactive EscrowAuditModal Hero & Audit Record Snapshot */}
            <div
              className={`rounded-md border overflow-hidden pointer-events-none select-none ${
                isDark ? 'bg-[#120e0b] border-stone-800 text-[#f7f2eb]' : 'bg-white border-stone-300 text-stone-950'
              }`}
              aria-hidden="true"
            >
              {/* Hero Summary: Current Escrow Balance & Vault State */}
              <div className={`p-4 sm:p-5 border-b ${
                isDark ? 'bg-[#16110b] border-stone-800' : 'bg-stone-50 border-stone-300'
              }`}>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className={`text-[11px] font-medium flex flex-wrap items-center gap-x-2 gap-y-0.5 ${
                      isDark ? 'text-stone-300' : 'text-stone-700'
                    }`}>
                      <span className={`font-heading font-bold ${isDark ? 'text-[#fb923c]' : 'text-[#c2410c]'}`}>
                        Current Escrow Balance
                      </span>
                      <span className="opacity-50" aria-hidden="true">&middot;</span>
                      <span>Paystack Escrow Custody</span>
                    </div>
                    <div className="flex items-baseline gap-2.5">
                      <span className={`text-2xl sm:text-3xl font-mono tabular-nums font-bold tracking-tight ${
                        isDark ? 'text-white' : 'text-stone-950'
                      }`}>
                        ₦250,000.00
                      </span>
                      <span className={`text-xs font-mono tabular-nums font-medium ${
                        isDark ? 'text-stone-300' : 'text-stone-700'
                      }`}>
                        ($160.00 USD)
                      </span>
                    </div>
                    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] ${
                      isDark ? 'text-stone-300' : 'text-stone-700'
                    }`}>
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className={`w-3 h-3 shrink-0 ${isDark ? 'text-stone-400' : 'text-stone-600'}`} />
                        <span>Client: <strong className={`font-semibold ${isDark ? 'text-white' : 'text-stone-950'}`}>Sophia Okon</strong> (Lumina Dynamics)</span>
                      </span>
                      <span className="opacity-50" aria-hidden="true">&middot;</span>
                      <span>Creator: <strong className={`font-semibold ${isDark ? 'text-white' : 'text-stone-950'}`}>Emeka Nelson</strong></span>
                    </div>
                  </div>

                  <div className="flex flex-col items-start sm:items-end justify-between gap-2 shrink-0 sm:text-right">
                    <div>
                      <span className={`text-[10px] font-medium block ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                        Vault Verification State
                      </span>
                      <div className={`mt-0.5 inline-flex items-center gap-1.5 font-heading font-bold text-xs ${
                        isDark ? 'text-amber-400' : 'text-amber-800'
                      }`}>
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>Locked in Escrow Custody</span>
                      </div>
                    </div>
                    <div className={`px-2.5 py-1 rounded-md border font-mono text-[10px] font-medium flex items-center gap-1.5 ${
                      isDark ? 'bg-[#100c08] border-stone-700 text-stone-200' : 'bg-white border-stone-300 text-stone-900'
                    }`}>
                      <span>Ref: 0x7f3a91c2b8...</span>
                      <Copy className="w-3 h-3 opacity-75" />
                    </div>
                  </div>
                </div>

                {/* 3-Step Milestone Escrow Lifecycle Tracker */}
                <div className={`mt-4 pt-4 border-t ${isDark ? 'border-stone-800' : 'border-stone-300'}`}>
                  <div className={`text-[10px] font-heading font-semibold mb-2.5 ${
                    isDark ? 'text-stone-300' : 'text-stone-700'
                  }`}>
                    Milestone Escrow Lifecycle
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className={`p-2.5 rounded-md border flex items-center gap-2.5 ${
                      isDark ? 'bg-[#120e0b] border-stone-800' : 'bg-white border-stone-300'
                    }`}>
                      <div className="w-6 h-6 rounded-md bg-emerald-700 text-white flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </div>
                      <div className="min-w-0">
                        <div className={`font-heading font-semibold text-[11px] truncate ${isDark ? 'text-white' : 'text-stone-950'}`}>
                          1. Deposit Pre-Funded
                        </div>
                        <div className={`text-[10px] font-mono tabular-nums font-medium truncate ${isDark ? 'text-emerald-400' : 'text-emerald-800'}`}>
                          ₦250,000 Locked
                        </div>
                      </div>
                    </div>

                    <div className={`p-2.5 rounded-md border flex items-center gap-2.5 ${
                      isDark ? 'bg-[#120e0b] border-stone-800' : 'bg-white border-stone-300'
                    }`}>
                      <div className="w-6 h-6 rounded-md bg-amber-700 text-white flex items-center justify-center shrink-0">
                        <Clock className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className={`font-heading font-semibold text-[11px] truncate ${isDark ? 'text-white' : 'text-stone-950'}`}>
                          2. Sub-Pixel Review
                        </div>
                        <div className={`text-[10px] font-mono font-medium truncate ${isDark ? 'text-amber-400' : 'text-amber-800'}`}>
                          Review in Progress
                        </div>
                      </div>
                    </div>

                    <div className={`p-2.5 rounded-md border flex items-center gap-2.5 ${
                      isDark ? 'bg-[#120e0b] border-stone-800' : 'bg-white border-stone-300'
                    }`}>
                      <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 font-mono font-bold text-[11px] ${
                        isDark ? 'bg-stone-800 text-stone-300' : 'bg-stone-200 text-stone-800'
                      }`}>
                        3
                      </div>
                      <div className="min-w-0">
                        <div className={`font-heading font-semibold text-[11px] truncate ${isDark ? 'text-white' : 'text-stone-950'}`}>
                          3. Bank Disbursement
                        </div>
                        <div className={`text-[10px] font-mono font-medium truncate ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                          Pending Sophia Okon
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Transaction Audit Trail Sample Row */}
              <div className="p-4 space-y-3">
                <div className={`flex items-center justify-between gap-2 pb-2 border-b text-[11px] ${
                  isDark ? 'border-stone-800' : 'border-stone-300'
                }`}>
                  <span className={`font-heading font-bold flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-stone-950'}`}>
                    <Layers className={`w-3.5 h-3.5 ${isDark ? 'text-[#fb923c]' : 'text-[#c2410c]'}`} />
                    <span>Transaction Audit Trail</span>
                  </span>
                  <div className={`p-0.5 rounded-md border flex items-center gap-1 font-mono text-[10px] ${
                    isDark ? 'bg-[#0f0c08] border-stone-800' : 'bg-stone-100 border-stone-300'
                  }`}>
                    <span className="px-2 py-0.5 rounded-sm bg-[#c2410c] text-white font-semibold">All (2)</span>
                    <span className={`px-1.5 py-0.5 ${isDark ? 'text-stone-300' : 'text-stone-800'}`}>Deposits</span>
                    <span className={`px-1.5 py-0.5 ${isDark ? 'text-stone-300' : 'text-stone-800'}`}>Releases</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className={`mt-0.5 p-1.5 rounded-md border shrink-0 ${
                        isDark ? 'bg-stone-900 text-amber-400 border-stone-700' : 'bg-stone-100 text-amber-800 border-stone-300'
                      }`}>
                        <Lock className="w-3 h-3" />
                      </span>
                      <div className="min-w-0">
                        <div className={`font-heading font-bold text-[11px] flex flex-wrap items-center gap-x-1.5 ${
                          isDark ? 'text-white' : 'text-stone-950'
                        }`}>
                          <span>Escrow Pre-Funded Deposit</span>
                          <span className="opacity-50" aria-hidden="true">&middot;</span>
                          <span className={`font-mono text-[10px] font-semibold ${
                            isDark ? 'text-amber-400' : 'text-amber-800'
                          }`}>
                            Verified in Vault
                          </span>
                        </div>
                        <p className={`text-[10px] mt-0.5 ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                          Funded by Sophia Okon for Emeka Nelson &middot; Lumina Brand Identity v2.4
                        </p>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className={`font-bold text-xs ${isDark ? 'text-white' : 'text-stone-950'}`}>₦250,000 NGN</div>
                      <div className={`text-[10px] ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>Oct 12, 09:42 AM</div>
                    </div>
                  </div>

                  <div className={`pl-8 font-mono text-[10px] flex items-center justify-between gap-2 ${
                    isDark ? 'text-stone-300' : 'text-stone-700'
                  }`}>
                    <span className="truncate">
                      <span className="mr-1.5">Block Hash:</span>
                      <span className={`font-semibold ${isDark ? 'text-stone-100' : 'text-stone-950'}`}>0x7f3a91c2b840e12d99a4</span>
                    </span>
                    <span className="shrink-0">
                      Signed: <strong className={`font-semibold ${isDark ? 'text-stone-100' : 'text-stone-950'}`}>Sophia Okon</strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Landing Section Footer Action CTA (Interactive page trigger) */}
            <div className="flex items-center justify-end pt-1">
              {onOpenEscrowAudit && (
                <button
                  onClick={onOpenEscrowAudit}
                  className="px-4 py-2 rounded-md font-heading font-bold text-xs text-white bg-[#f97316] hover:bg-[#ea580c] transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>Inspect Escrow Vault Ledger</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};
