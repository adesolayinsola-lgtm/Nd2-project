import React from 'react';
import { Theme } from '../../types/theme';

interface ConversionBannerProps {
  theme: Theme;
  onGetStarted: () => void;
  onExploreDemo: () => void;
}

export const ConversionBanner: React.FC<ConversionBannerProps> = ({
  theme,
  onGetStarted,
  onExploreDemo,
}) => {
  const isDark = theme === 'dark';

  return (
    <section className={`p-8 sm:p-12 lg:p-16 rounded-[3px] border text-center space-y-6 my-8 ${
      isDark 
        ? 'bg-[#140f0a] border-stone-800 text-[#f7f2eb]' 
        : 'bg-[#1a140e] border-stone-800 text-white'
    }`}>
      <div className="max-w-2xl mx-auto space-y-3">
        <div className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
          COORDINATE PROOFING &bull; ESCROW RELEASE
        </div>

        <h2 className="text-3xl sm:text-5xl font-heading font-black tracking-tight leading-tight">
          Built for Final Approvals and Guaranteed Naira Payouts
        </h2>

        <p className="text-sm sm:text-base text-stone-300 font-normal">
          Manage design revisions, client sign-off certificates, and pre-funded milestone payouts inside a single proofing workspace.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 pt-2">
        <button
          onClick={onGetStarted}
          className="w-full sm:w-auto px-6 py-3.5 rounded-[3px] bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors duration-150 ease-out active:scale-[0.985] cursor-pointer"
        >
          <span>Create First Project &rarr;</span>
        </button>

        <button
          onClick={onExploreDemo}
          className="w-full sm:w-auto px-6 py-3.5 rounded-[3px] border border-stone-700 bg-[#231b13] hover:bg-[#2d2319] text-white font-heading font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors duration-150 ease-out active:scale-[0.985] cursor-pointer"
        >
          <span>Open Sample Canvas</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-mono text-stone-400 pt-4">
        <span>No card required to open a workspace</span>
        <span>&bull;</span>
        <span>NGN Escrow Sandbox Included</span>
        <span>&bull;</span>
        <span>HMAC Token Guest Reviews</span>
      </div>
    </section>
  );
};
