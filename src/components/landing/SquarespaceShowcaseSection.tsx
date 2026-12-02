import React from 'react';
import { ArrowRight, Layout, ShieldCheck, Zap } from 'lucide-react';
import { Theme } from '../../types/theme';
import { ScrollReveal } from './ScrollReveal';
import { ClientLinkIcon, LedgerIcon, WhatsAppIcon } from '../AppIcons';
import { CollaboratorCursor, LuminaArtworkBoard, PreviewPushPin } from './PreviewArtworks';

interface SquarespaceShowcaseSectionProps {
  theme: Theme;
  onExploreDemo?: () => void;
  onNewProject?: () => void;
}

interface ShowcaseProjectSample {
  id: string;
  category: string;
  title: string;
  versionLabel: string;
  dimensions: string;
  escrowNaira: string;
  escrowUsd: string;
  escrowStateLabel: string;
  reviewerName: string;
  clientCompany: string;
  creatorName: string;
  stage: 'in_review' | 'approved' | 'changes_requested';
  openPins: number;
  fixedPins: number;
  variant: 'brand' | 'ui' | 'editorial' | 'packaging';
  hasCursor?: boolean;
}

const SHOWCASE_PROJECTS: ShowcaseProjectSample[] = [
  {
    id: 'proj_lumina_v24',
    category: 'Brand Identity',
    title: 'Lumina Brand Identity & Spec',
    versionLabel: 'v2.4',
    dimensions: '1920×1080 px',
    escrowNaira: '₦250,000',
    escrowUsd: '$160',
    escrowStateLabel: 'Funds Secured',
    reviewerName: 'Sophia Okon',
    clientCompany: 'Lumina Dynamics',
    creatorName: 'Emeka Nelson',
    stage: 'in_review',
    openPins: 2,
    fixedPins: 2,
    variant: 'brand',
    hasCursor: true,
  },
  {
    id: 'proj_monolith_ui',
    category: 'Product UI / UX',
    title: 'Monolith Fintech Treasury UI Kit',
    versionLabel: 'v3.1',
    dimensions: '2560×1440 px',
    escrowNaira: '₦420,000',
    escrowUsd: '$270',
    escrowStateLabel: 'Funds Secured',
    reviewerName: 'Steven Okoro',
    clientCompany: 'Monolith Labs',
    creatorName: 'Ola Faustina',
    stage: 'in_review',
    openPins: 1,
    fixedPins: 4,
    variant: 'ui',
  },
  {
    id: 'proj_atelier_ed',
    category: 'Editorial & Web Comps',
    title: 'Atelier Creative Agency System',
    versionLabel: 'v2.0',
    dimensions: '1440×1800 px',
    escrowNaira: '₦350,000',
    escrowUsd: '$225',
    escrowStateLabel: 'Escrow Disbursed',
    reviewerName: 'Mathew Epon',
    clientCompany: 'Atelier Media',
    creatorName: 'Jaga Kelvin',
    stage: 'approved',
    openPins: 0,
    fixedPins: 5,
    variant: 'editorial',
  },
  {
    id: 'proj_nocturne_pkg',
    category: 'Print & Packaging',
    title: 'Nocturne Kinetic Packaging 300DPI',
    versionLabel: 'v1.8',
    dimensions: '3000×2000 px',
    escrowNaira: '₦185,000',
    escrowUsd: '$120',
    escrowStateLabel: 'Funds Secured',
    reviewerName: 'Tunde Ednut',
    clientCompany: 'Nocturne Goods',
    creatorName: 'Emeka Nelson',
    stage: 'changes_requested',
    openPins: 3,
    fixedPins: 1,
    variant: 'packaging',
  },
];

export const SquarespaceShowcaseSection: React.FC<SquarespaceShowcaseSectionProps> = ({
  theme,
  onNewProject,
}) => {
  const isDark = theme === 'dark';

  const renderStageBadge = (stage: ShowcaseProjectSample['stage']) => {
    if (stage === 'approved') {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
          Approved ✓
        </span>
      );
    }
    if (stage === 'changes_requested') {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-rose-500/15 text-rose-500 border border-rose-500/30">
          Revision
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30">
        In Review
      </span>
    );
  };

  return (
    <section className="space-y-12 sm:space-y-16 py-8">
      {/* 1. Editorial Banner Header */}
      <ScrollReveal
        animation="fade-up"
        delay={50}
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b pb-8 border-stone-200 dark:border-stone-800"
      >
        <div className="space-y-3 max-w-2xl">
          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-heading font-black tracking-tight leading-[1.05]">
            A studio presence that sells your <span className="italic font-serif font-normal text-[#f97316]">craft</span>.
          </h2>
          <p
            className={`text-sm sm:text-base font-normal leading-relaxed ${
              isDark ? 'text-stone-300' : 'text-stone-600'
            }`}
          >
            Like modern design portfolio leaders, CanvrLab merges high-impact visual editorial layouts with technical proofing precision. Present deliverables as curated masterpieces while tracking client approvals.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onNewProject}
            className="px-6 py-3 rounded-2xl bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-xs hover:shadow-md transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] cursor-pointer"
          >
            <span>Start Deliverable</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </ScrollReveal>

      {/* 2. 1-to-1 Non-Interactive FreelancerDashboard Project Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {SHOWCASE_PROJECTS.map((project) => (
          <ScrollReveal
            key={project.id}
            animation="fade-up"
            delay={0}
            duration={200}
            aria-hidden="true"
            className={`rounded-3xl border overflow-hidden flex flex-col justify-between shadow-sm pointer-events-none select-none ${
              isDark
                ? 'bg-[#130f0a] border-stone-800/90'
                : 'bg-white border-stone-200'
            }`}
          >
            <div className="p-5 sm:p-6 space-y-4">
              {/* Visual Asset Stage Box (Mirrors FreelancerDashboard.tsx lines 659-690) */}
              <div
                className={`h-52 rounded-2xl overflow-hidden border flex items-center justify-center p-3 relative ${
                  isDark
                    ? 'bg-[#0b0907] border-stone-800/80 wan-dot-grid-dark'
                    : 'bg-stone-50 border-stone-200 wan-dot-grid-light'
                }`}
              >
                <div className="relative w-full h-full max-w-[330px] flex items-center justify-center">
                  <LuminaArtworkBoard variant={project.variant} compact />

                  {project.openPins > 0 && (
                    <PreviewPushPin
                      pinNumber={2}
                      status={project.stage === 'changes_requested' ? 'unresolved' : 'in_progress'}
                      xPercent={62}
                      yPercent={40}
                    />
                  )}
                  <PreviewPushPin pinNumber={1} status="resolved" xPercent={24} yPercent={36} />

                  {project.hasCursor && (
                    <CollaboratorCursor name="Sophia Okon" xPercent={72} yPercent={25} color="#0284c7" />
                  )}
                </div>

                {/* Technical Specs HUD Badge */}
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border shadow-sm backdrop-blur-md bg-black/75 text-stone-200 border-white/10">
                    {project.versionLabel} &bull; SVG MASTER
                  </span>
                </div>

                {/* Bottom Resolution Specs */}
                <div className="absolute bottom-2.5 left-2.5 text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-black/80 text-amber-300 border border-amber-500/30 flex items-center gap-1.5">
                  <span>{project.dimensions}</span>
                  <span className="opacity-40">&bull;</span>
                  <span>300 DPI</span>
                </div>
              </div>

              {/* Meta Info & Escrow (Mirrors FreelancerDashboard.tsx lines 693-716) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                  <span className="text-[10px] font-mono font-black uppercase tracking-wider text-[#f97316]">
                    {project.category}
                  </span>

                  <span className="text-xs font-mono font-black text-amber-500 font-heading">
                    {project.escrowNaira} ({project.escrowUsd}) &bull; {project.escrowStateLabel}
                  </span>
                </div>

                <h3
                  className={`text-lg font-heading font-black ${
                    isDark ? 'text-white' : 'text-stone-900'
                  }`}
                >
                  {project.title}
                </h3>

                <p className={`text-xs mt-1 font-medium ${isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'}`}>
                  Reviewer: <strong>{project.reviewerName}</strong> &bull; {project.clientCompany}
                </p>
              </div>

              {/* Status & Open Pins Row (Mirrors FreelancerDashboard.tsx lines 719-726) */}
              <div className="flex items-center justify-between pt-1 border-t border-black/5 dark:border-white/5">
                {renderStageBadge(project.stage)}

                {project.openPins > 0 ? (
                  <span className="text-xs font-mono font-bold text-rose-500 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <span>
                      {project.openPins} Open {project.openPins === 1 ? 'Pin' : 'Pins'} ({project.fixedPins} Fixed)
                    </span>
                  </span>
                ) : (
                  <span className="text-xs font-mono font-bold text-emerald-500 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>0 Open Pins ({project.fixedPins} Fixed)</span>
                  </span>
                )}
              </div>

              {/* Team Members & Active Studio Sync Row (Mirrors FreelancerDashboard.tsx lines 729-762) */}
              <div className="flex items-center justify-between pt-2 border-t border-black/5 dark:border-white/5 text-xs">
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-1.5 items-center">
                    <div className="w-6 h-6 rounded-full bg-[#f97316] text-white flex items-center justify-center font-heading font-black text-[10px] ring-2 ring-white dark:ring-[#140f0a] shadow-xs">
                      J
                    </div>
                    <div className="w-6 h-6 rounded-full bg-[#0284c7] text-white flex items-center justify-center font-heading font-black text-[10px] ring-2 ring-white dark:ring-[#140f0a] shadow-xs">
                      J
                    </div>
                  </div>
                  <span className={`text-[11px] font-mono font-bold ${isDark ? 'text-stone-300' : 'text-stone-700'}`}>
                    {project.creatorName} &amp; {project.reviewerName}
                  </span>
                </div>

                <span className="text-[10px] font-mono text-emerald-500 font-bold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Active Studio Sync</span>
                </span>
              </div>
            </div>

            {/* Card Footer Actions Replica (Mirrors FreelancerDashboard.tsx lines 767-817) */}
            <div
              className={`p-4 border-t flex items-center justify-between text-xs ${
                isDark ? 'bg-[#0f0c08] border-stone-800' : 'bg-[#faf9f6] border-stone-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl text-white bg-[#f97316] shadow-xs flex items-center justify-center">
                  <LedgerIcon className="w-4 h-4" />
                </div>
                <div className="p-2 rounded-xl text-white bg-[#f97316] shadow-xs flex items-center justify-center">
                  <ClientLinkIcon className="w-4 h-4" />
                </div>
                <div className="p-2 rounded-xl text-white bg-emerald-600 shadow-xs flex items-center justify-center">
                  <WhatsAppIcon className="w-4 h-4" />
                </div>
              </div>

              <div className="px-4 py-1.5 rounded-xl text-white font-heading font-bold text-xs bg-[#f97316] flex items-center gap-1 shadow-xs">
                <span>Open Canvas &rarr;</span>
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>

      {/* 3. Structured Specification Strip */}
      <div
        className={`rounded-[3px] border grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x ${
          isDark ? 'bg-[#100c08] border-stone-800 divide-stone-800' : 'bg-white border-stone-200 divide-stone-200'
        }`}
      >
        <div className="p-6 sm:p-8 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono font-bold text-[#f97316]">
            <span>01 / PRESENTATION</span>
            <Layout className="w-4 h-4" />
          </div>
          <h4 className="font-heading font-black text-base">Curated Framing</h4>
          <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
            Deliver projects with responsive collage arrangements, native vector renderers, and crisp optical framing.
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono font-bold text-[#f97316]">
            <span>02 / REVIEW ACCESS</span>
            <Zap className="w-4 h-4" />
          </div>
          <h4 className="font-heading font-black text-base">Direct Token Links</h4>
          <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
            Passwordless HMAC review links let corporate clients drop sub-pixel coordinate pushpins and sign off from any device.
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono font-bold text-[#f97316]">
            <span>03 / SETTLEMENT</span>
            <ShieldCheck className="w-4 h-4" />
          </div>
          <h4 className="font-heading font-black text-base">Milestone Escrow Custody</h4>
          <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
            Pre-funded Naira balances locked in milestone escrow custody release directly upon client digital sign-off.
          </p>
        </div>
      </div>
    </section>
  );
};
