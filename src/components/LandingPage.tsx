import React, { useState, useEffect } from 'react';
import { Theme } from '../types/theme';
import { BentoCapabilitiesGrid } from './landing/BentoCapabilitiesGrid';
import { SquarespaceShowcaseSection } from './landing/SquarespaceShowcaseSection';
import { HowItWorksWorkflow } from './landing/HowItWorksWorkflow';
import { FaqAccordion } from './landing/FaqAccordion';
import { ConversionBanner } from './landing/ConversionBanner';
import { ScrollReveal } from './landing/ScrollReveal';
import { AboutPage } from './AboutPage';

interface LandingPageProps {
  theme: Theme;
  onGoToDashboard: () => void;
  onGoToPortfolio?: () => void;
  onExploreDemo: () => void;
  onNewProject: () => void;
  onOpenPricing: () => void;
  onOpenDocs: () => void;
  onOpenEscrowAudit?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  theme,
  onGoToDashboard,
  onGoToPortfolio,
  onExploreDemo,
  onNewProject,
  onOpenPricing,
  onOpenDocs,
  onOpenEscrowAudit,
}) => {
  const isDark = theme === 'dark';

  return (
    <div className={`relative min-h-[calc(100dvh-4rem)] p-4 sm:p-6 lg:p-10 transition-colors ${
      isDark ? 'bg-[#0a0705] text-[#f7f2eb]' : 'bg-[#faf9f6] text-[#1c1611]'
    }`}>

      <div className="max-w-7xl mx-auto space-y-14 sm:space-y-20">
        
        {/* Main Hero Header Section: Immediately Grounded & Solid (No AI Floaty Delay) */}
        <section className="text-center max-w-4xl mx-auto space-y-6 pt-4 sm:pt-8">
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-heading font-black tracking-tight leading-[1.05]">
            Artwork Visual Proofing. <br className="hidden sm:inline" />
            <span className="font-serif italic font-normal text-[#f97316]">Zero-Dispute</span> Escrow.
          </h1>

          <p className={`text-base sm:text-lg font-normal max-w-2xl mx-auto leading-relaxed ${
            isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'
          }`}>
            The high-precision asset management suite built for design studios. Collect coordinate-accurate client feedback, compare version diffs, and lock milestone payouts in verified escrow custody.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 pt-2">
            <button
              onClick={onNewProject}
              className="w-full sm:w-auto px-6 py-3.5 rounded-[3px] bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs transition-colors duration-150 ease-out active:scale-[0.985] active:translate-y-[0.5px] cursor-pointer"
            >
              <span>Create First Project &rarr;</span>
            </button>

            <button
              onClick={onExploreDemo}
              className={`w-full sm:w-auto px-6 py-3.5 rounded-[3px] border font-heading font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors duration-150 ease-out active:scale-[0.985] active:translate-y-[0.5px] cursor-pointer ${
                isDark 
                  ? 'border-stone-800 bg-[#18120c] hover:bg-[#22180f] text-stone-200' 
                  : 'border-stone-300 bg-white hover:bg-stone-50 text-stone-800 shadow-xs'
              }`}
            >
              <span>Explore Demo Canvas</span>
            </button>
          </div>
        </section>

        {/* Bento Grid Core Capabilities Block */}
        <ScrollReveal animation="fade-up" delay={0} duration={200}>
          <BentoCapabilitiesGrid 
            theme={theme}
            onOpenCanvasDemo={onExploreDemo}
            onOpenPricing={onOpenPricing}
            onOpenEscrowAudit={onOpenEscrowAudit}
          />
        </ScrollReveal>

        {/* 4. Curated Design Showcase Section (Squarespace-inspired Editorial Grid) */}
        <ScrollReveal animation="fade-up" delay={0} duration={200}>
          <SquarespaceShowcaseSection
            theme={theme}
            onExploreDemo={onExploreDemo}
            onNewProject={onNewProject}
          />
        </ScrollReveal>

        {/* 5. Interactive How It Works 3-Step Section */}
        <ScrollReveal animation="fade-up" delay={0} duration={200}>
          <HowItWorksWorkflow 
            theme={theme} 
          />
        </ScrollReveal>

        {/* 6. About the Project & Core Architecture */}
        <ScrollReveal animation="fade-up" delay={0} duration={200}>
          <AboutPage
            embedded
            theme={theme}
            onGoToDashboard={onGoToDashboard}
            onGoToPortfolio={onGoToPortfolio || onGoToDashboard}
            onNewProject={onNewProject}
          />
        </ScrollReveal>

        {/* 7. FAQ Accordion Block */}
        <ScrollReveal animation="fade-up" delay={0} duration={200}>
          <FaqAccordion 
            theme={theme} 
          />
        </ScrollReveal>

        {/* 6. High-Impact Bottom Conversion Banner */}
        <ScrollReveal animation="fade-up" delay={0} duration={200}>
          <ConversionBanner 
            theme={theme}
            onGetStarted={onNewProject}
            onExploreDemo={onExploreDemo}
          />
        </ScrollReveal>

      </div>
    </div>
  );
};

