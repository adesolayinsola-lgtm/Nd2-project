import React, { useState } from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { Theme } from '../types/theme';
import { PlanTier, BillingCycle } from '../server/types';

interface PricingPageProps {
  theme: Theme;
  currentPlan?: PlanTier;
  onSelectPlan?: (planId: PlanTier, billingCycle: BillingCycle) => void;
  onGoToDashboard: () => void;
  onNewProject: () => void;
  embedded?: boolean;
}

export const PricingPage: React.FC<PricingPageProps> = ({
  theme,
  currentPlan = 'starter',
  onSelectPlan,
  onGoToDashboard,
  onNewProject,
  embedded = false,
}) => {
  const isDark = theme === 'dark';
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');

  const plans = [
    {
      id: 'starter',
      name: 'Starter Solo',
      badge: 'INDIVIDUAL FREELANCERS',
      priceMonthly: 0,
      priceAnnual: 0,
      description: 'Essential visual proofing and client pushpin reviews for solo creators and independent designers.',
      highlight: false,
      features: [
        'Up to 3 Active Deliverable Projects',
        'Unlimited Coordinate Pushpins & Notes',
        'Direct Client Review Links (Zero login required)',
        'Standard Split-Screen Version Comparison',
        'Diagonal Watermark Overlay Protection',
        'Nigerian Naira (₦ NGN) Milestone Tracking',
      ],
      cta: 'Start Free Forever',
      popular: false,
    },
    {
      id: 'pro',
      name: 'Freelancer Pro',
      badge: 'MOST POPULAR',
      priceMonthly: 5000,
      priceAnnual: 48000, // ₦4,000/mo billed annually
      description: 'Comprehensive asset versioning, custom watermarks, and escrow release for active independent contractors.',
      highlight: true,
      features: [
        'Unlimited Active Deliverable Projects',
        'Linear Version Curtain & Opacity Diffing',
        'All 4 Watermark Overlay Patterns',
        'Automated Nigerian Bank Account Settlements',
        'Sub-Pixel Metric Canvas Rulers & Zoom Tools',
        'Verifiable Digital Proof Certificates & Audit Logs',
        'WhatsApp & Email Review Link Dispatch',
      ],
      cta: 'Upgrade to Freelancer Pro',
      popular: true,
    },
    {
      id: 'agency',
      name: 'Studio & Agency',
      badge: 'DESIGN TEAMS & AGENCIES',
      priceMonthly: 15000,
      priceAnnual: 144000, // ₦12,000/mo billed annually
      description: 'High-velocity deliverable reviews, multi-client portals, and milestone ledger management for design studios.',
      highlight: false,
      features: [
        'Everything in Freelancer Pro',
        'Multi-Client Portals with Custom Branding',
        'High-Resolution Master Deliverable Downloads',
        'Full Milestone Transaction Ledger Export (CSV)',
        'Priority Technical Support & Onboarding',
        'Direct Bank Verification via Central Bank NUBAN',
      ],
      cta: 'Start Studio Plan',
      popular: false,
    },
  ];

  const comparisonVectors = [
    { 
      category: 'Visual Proofing & Canvas', 
      features: [
        { name: 'Active Concurrent Deliverables', starter: '3 Projects', pro: 'Unlimited', agency: 'Unlimited' },
        { name: 'Coordinate Pushpin Placement', starter: '✓ Unlimited', pro: '✓ Unlimited', agency: '✓ Unlimited' },
        { name: 'Pushpin Priority & Category Tagging', starter: '✓', pro: '✓', agency: '✓' },
        { name: 'Version Diffing (Split Curtain & Opacity)', starter: 'Split Only', pro: '✓ Both Modes', agency: '✓ Both Modes' },
        { name: 'Interactive Pixel Metric Rulers', starter: '✓', pro: '✓', agency: '✓' },
        { name: 'Protective Watermark Patterns', starter: '1 Pattern', pro: '✓ All 4 Patterns', agency: '✓ All 4 Patterns' },
      ]
    },
    { 
      category: 'Client Review & Approvals', 
      features: [
        { name: 'Zero-Login Client Access Links', starter: '✓', pro: '✓', agency: '✓' },
        { name: 'Client Digital Signature Sign-Off', starter: '✓', pro: '✓', agency: '✓' },
        { name: 'Direct WhatsApp Share Link Generation', starter: '✓', pro: '✓', agency: '✓' },
        { name: 'Timestamped Audit Trail & Log Export', starter: 'Basic', pro: '✓ Full History', agency: '✓ Full History' },
        { name: 'Formal Proof Certificate Generation', starter: '—', pro: '✓ Included', agency: '✓ Included' },
      ]
    },
    { 
      category: 'Milestone Escrow & Banking', 
      features: [
        { name: 'Nigerian Naira (₦ NGN) Milestone Escrow', starter: '✓ Included', pro: '✓ Included', agency: '✓ Included' },
        { name: 'Verified Bank Account Payouts (NUBAN)', starter: 'Standard', pro: '✓ Direct Routing', agency: '✓ Direct Routing' },
        { name: 'Master Deliverable Vault Release on Sign-off', starter: '✓', pro: '✓', agency: '✓' },
        { name: 'Transaction History & Receipt Records', starter: '✓', pro: '✓', agency: '✓' },
      ]
    },
  ];

  const handleSelect = (planId: PlanTier) => {
    if (onSelectPlan) {
      onSelectPlan(planId, billingCycle);
    } else {
      onNewProject();
    }
  };

  return (
    <div className={embedded ? '' : `min-h-[calc(100dvh-4rem)] p-4 sm:p-6 lg:p-10 transition-colors ${
      isDark ? 'bg-[#0a0705] text-[#f7f2eb]' : 'bg-[#faf9f6] text-[#1c1611]'
    }`}>
      <div className={embedded ? 'space-y-10 sm:space-y-12' : 'max-w-7xl mx-auto space-y-12 sm:space-y-16'}>
        
        {/* Header & Billing Cycle Toggle */}
        <section className="text-center max-w-3xl mx-auto space-y-4 pt-4 sm:pt-6">
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-heading font-black tracking-tight">
            Clear, Fair Pricing for <br />
            <span className="text-[#f97316]">Designers &amp; Studios</span>
          </h1>

          <p className={`text-sm sm:text-base font-normal max-w-xl mx-auto ${
            isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'
          }`}>
            Every plan includes sub-pixel spatial pushpins, zero-login client links, and milestone escrow tracking.
          </p>

          {/* Monthly / Annual Toggle */}
          <div className="pt-4 flex items-center justify-center gap-3">
            <div className={`p-1.5 rounded-2xl border flex items-center gap-1 text-xs font-heading font-medium ${
              isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-100 border-stone-200'
            }`}>
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                  billingCycle === 'monthly'
                    ? 'bg-[#f97316] text-white shadow-xs'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                Monthly Billing
              </button>
              <button
                onClick={() => setBillingCycle('annual')}
                className={`px-4 py-2 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  billingCycle === 'annual'
                    ? 'bg-[#f97316] text-white shadow-xs'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                <span>Annual Billing</span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[10px]">
                  SAVE 20%
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* 3 Main Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 items-stretch">
          {plans.map((plan) => {
            const price = billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;
            const priceFormatted = price === 0 
              ? 'Free' 
              : `₦${price.toLocaleString('en-NG')}`;

            return (
              <div
                key={plan.id}
                className={`rounded-3xl p-6 sm:p-8 flex flex-col justify-between border transition-all relative ${
                  plan.highlight
                    ? isDark
                      ? 'bg-[#1c150e] border-[#f97316] shadow-xl shadow-[#f97316]/10 ring-2 ring-[#f97316]/30'
                      : 'bg-white border-[#f97316] shadow-xl shadow-[#f97316]/10 ring-2 ring-[#f97316]/30'
                    : isDark
                    ? 'bg-[#140f0a] border-stone-800 hover:border-stone-700'
                    : 'bg-white border-stone-200 hover:border-stone-300 shadow-xs'
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#f97316] text-white font-heading font-black text-[10px] tracking-wider uppercase shadow-xs">
                    Recommended
                  </span>
                )}

                <div className="space-y-6">
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono font-bold tracking-wider text-[#f97316] uppercase">
                      {plan.badge}
                    </span>
                    <h3 className="text-2xl font-heading font-black tracking-tight">
                      {plan.name}
                    </h3>
                    <p className={`text-xs leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                      {plan.description}
                    </p>
                  </div>

                  <div className="pt-2">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl sm:text-4xl font-heading font-black tracking-tight">
                        {priceFormatted}
                      </span>
                      {price > 0 && (
                        <span className="text-xs opacity-60 font-mono">
                          /{billingCycle === 'annual' ? 'year' : 'month'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Feature Checklist */}
                  <div className="space-y-2.5 pt-4 border-t border-black/10 dark:border-white/10 text-xs">
                    {plan.features.map((feat, fIdx) => (
                      <div key={fIdx} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#f97316] shrink-0 mt-0.5" />
                        <span className="leading-tight">{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-8">
                  <button
                    onClick={() => handleSelect(plan.id as PlanTier)}
                    disabled={currentPlan === plan.id}
                    className={`w-full py-3.5 rounded-2xl font-heading font-bold text-xs uppercase tracking-wider transition-all shadow-sm active:scale-95 flex items-center justify-center gap-1.5 ${
                      currentPlan === plan.id
                        ? 'bg-emerald-600/20 text-emerald-500 border border-emerald-500/40 cursor-default'
                        : plan.highlight
                        ? 'bg-[#f97316] hover:bg-[#ea580c] text-white shadow-[#f97316]/20 cursor-pointer'
                        : isDark
                        ? 'bg-stone-800 hover:bg-stone-700 text-stone-100 cursor-pointer'
                        : 'bg-stone-100 hover:bg-stone-200 text-stone-900 cursor-pointer'
                    }`}
                  >
                    <span>{currentPlan === plan.id ? 'Current Active Plan' : plan.cta}</span>
                    {currentPlan !== plan.id && <ArrowRight className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Feature Comparison Matrix */}
        <section className={`p-6 sm:p-10 rounded-3xl border space-y-8 ${
          isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200 shadow-sm'
        }`}>
          <div className="space-y-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
              Detailed Capabilities
            </span>
            <h2 className="text-2xl sm:text-3xl font-heading font-black tracking-tight">
              Compare Plan Capabilities
            </h2>
          </div>

          <div className="space-y-8">
            {comparisonVectors.map((group, gIdx) => (
              <div key={gIdx} className="space-y-3">
                <h3 className="font-heading font-bold text-sm text-[#f97316]">
                  {group.category}
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className={`border-b ${isDark ? 'border-stone-800' : 'border-stone-200'}`}>
                        <th className="py-2 font-heading font-bold opacity-70 w-1/2">Capability</th>
                        <th className="py-2 font-heading font-bold opacity-70">Starter Solo</th>
                        <th className="py-2 font-heading font-bold text-[#f97316]">Freelancer Pro</th>
                        <th className="py-2 font-heading font-bold opacity-70">Studio &amp; Agency</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/5 dark:divide-white/5">
                      {group.features.map((feat, fIdx) => (
                        <tr key={fIdx}>
                          <td className="py-3 font-medium">{feat.name}</td>
                          <td className="py-3 opacity-80">{feat.starter}</td>
                          <td className="py-3 font-bold text-[#f97316]">{feat.pro}</td>
                          <td className="py-3 opacity-80">{feat.agency}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </section>

      </div>
    </div>
  );
};
