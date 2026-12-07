import React, { useState } from 'react';
import { Search, CheckCircle2, ShieldCheck, Layers, Eye, FileText, ArrowRight, HelpCircle, Mail, Phone, MessageSquare, Lightbulb, X } from 'lucide-react';
import { Theme } from '../types/theme';

interface DocsPageProps {
  theme: Theme;
  onGoToDashboard: () => void;
  onNewProject: () => void;
  embedded?: boolean;
}

export const DocsPage: React.FC<DocsPageProps> = ({
  theme,
  onGoToDashboard,
  onNewProject,
  embedded = false,
}) => {
  const isDark = theme === 'dark';
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState('quickstart');

  const navCategories = [
    {
      title: 'Brand & Architecture',
      items: [
        { id: 'brand-strategy', label: 'CanvrLab Brand Strategy' },
        { id: 'landing-blueprint', label: 'Landing Page Blueprint' },
        { id: 'microcopy-vocab', label: 'Interface Microcopy & Status' },
      ]
    },
    {
      title: 'Getting Started',
      items: [
        { id: 'quickstart', label: 'Studio Workflow Overview' },
        { id: 'creating-deliverables', label: 'Creating Deliverables' },
        { id: 'client-links', label: 'Client Guest Access' },
      ]
    },
    {
      title: 'Proofing & Canvas',
      items: [
        { id: 'pushpins', label: 'Coordinate Pushpins' },
        { id: 'version-diffing', label: 'Version Diffing & Sliders' },
        { id: 'watermark-protection', label: 'Watermark Protection' },
        { id: 'rulers-zoom', label: 'Precision Rulers & Zoom' },
      ]
    },
    {
      title: 'Escrow & Settlements',
      items: [
        { id: 'escrow-workflow', label: 'Milestone Escrow Lifecycle' },
        { id: 'client-approvals', label: 'Sign-off & Digital Signatures' },
        { id: 'bank-payouts', label: 'Nigerian Bank Disbursements' },
        { id: 'audit-certificates', label: 'Audit Trail & Certificates' },
      ]
    },
    {
      title: 'Tips & Contact Support',
      items: [
        { id: 'practical-tips', label: 'Practical Proofing Tips' },
        { id: 'contact-info', label: 'Contact & Team Support' },
      ]
    }
  ];

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const sectionKeywords: Record<string, string> = {
    'brand-strategy': 'brand strategy positioning core pillars proofing custody milestone security',
    'landing-blueprint': 'landing page blueprint dual perspective creator client',
    'microcopy-vocab': 'interface microcopy status vocabulary glossary',
    'quickstart': 'studio workflow overview upload deliverable coordinate review milestone sign-off',
    'creating-deliverables': 'create deliverable asset ingestion svg png jpg naira escrow fee',
    'client-links': 'client guest access hmac review link portal whatsapp',
    'pushpins': 'coordinate pushpins spatial feedback typography alignment priority threads',
    'version-diffing': 'version diffing sliders curtain opacity comparison v1 v2',
    'watermark-protection': 'watermark protection draft canvas diagonal crosshatch density settlement',
    'rulers-zoom': 'precision rulers zoom 3200 pan space drag sub-pixel sizing grid metric',
    'escrow-workflow': 'milestone escrow lifecycle deposit vault sign-off disbursement custody',
    'client-approvals': 'sign-off digital signatures hmac token stamp master file release',
    'bank-payouts': 'nigerian bank disbursements naira ngn gtbank access zenith kuda moniepoint opay nuban',
    'audit-certificates': 'audit trail proof certificates pdf verification hash timeline',
    'practical-tips': 'practical proofing review tips whatsapp dispatch opacity slider categories',
    'contact-info': 'contact team support email whatsapp line project authors',
  };

  const matchesSection = (id: string, label?: string) => {
    if (!normalizedQuery) return true;
    const hay = `${id} ${label || ''} ${sectionKeywords[id] || ''}`.toLowerCase();
    return hay.includes(normalizedQuery);
  };

  const filteredNavCategories = navCategories
    .map((cat) => ({
      ...cat,
      items: cat.items.filter((item) => matchesSection(item.id, item.label)),
    }))
    .filter((cat) => cat.items.length > 0);

  const matchingArticleCount = navCategories.reduce(
    (sum, cat) => sum + cat.items.filter((item) => matchesSection(item.id, item.label)).length,
    0
  );

  const handleSelectSection = (id: string) => {
    setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className={embedded ? '' : `min-h-[calc(100dvh-4rem)] p-4 sm:p-6 lg:p-10 transition-colors ${
      isDark ? 'bg-[#0a0705] text-[#f7f2eb]' : 'bg-[#faf9f6] text-[#1c1611]'
    }`}>
      <div className={embedded ? 'space-y-8' : 'max-w-7xl mx-auto space-y-8'}>
        
        {/* Header Strip & Search Bar */}
        <section className={`p-6 sm:p-8 rounded-3xl border flex flex-col md:flex-row md:items-center justify-between gap-6 ${
          isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200 shadow-sm'
        }`}>
          <div className="space-y-1.5">
            <div className="text-[11px] font-heading font-bold uppercase tracking-wider text-[#f97316] flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>CanvrLab Brand Specification, Docs &amp; Support</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-heading font-black tracking-tight">
              CanvrLab Guide &amp; Rebrand Architecture
            </h1>
            <p className={`text-xs sm:text-sm font-medium ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
              Official brand positioning, landing page blueprint, and studio user guide for CanvrLab.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter guide topics (e.g. escrow, zoom)..."
              className={`w-full pl-10 pr-8 py-2.5 rounded-[3px] text-xs font-sans border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                isDark ? 'bg-[#0e0b07] border-stone-700 text-stone-100' : 'bg-stone-50 border-stone-300 text-stone-900'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </section>

        {/* Embedded Horizontal Topic Quick-Jump Bar */}
        {embedded && filteredNavCategories.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {filteredNavCategories.flatMap((cat) => cat.items).map((item) => {
              const isSelected = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectSection(item.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-heading font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#f97316] text-white shadow-xs'
                      : isDark
                        ? 'bg-[#140f0a] border border-stone-800 text-stone-300 hover:text-white hover:border-stone-700'
                        : 'bg-white border border-stone-200 text-stone-700 hover:text-stone-950 hover:border-stone-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Documentation Content Grid */}
        <div className={embedded ? 'block' : 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'}>
          
          {/* Left Navigation Sidebar (Standalone Mode Only) */}
          {!embedded && (
            <aside className={`lg:col-span-3 p-5 rounded-[3px] border sticky top-20 space-y-6 text-xs ${
              isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200 shadow-xs'
            }`}>
              {filteredNavCategories.length === 0 ? (
                <div className="text-xs opacity-70 py-2">
                  No topics match &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                filteredNavCategories.map((cat, cIdx) => (
                  <div key={cIdx} className="space-y-2">
                    <div className="font-heading font-bold text-[11px] uppercase tracking-wider text-[#f97316]">
                      {cat.title}
                    </div>
                    <div className="space-y-1">
                      {cat.items.map((item) => {
                        const isSelected = activeSection === item.id;
                        return (
                          <button
                            key={item.id}
                            onClick={() => handleSelectSection(item.id)}
                            className={`w-full text-left px-3 py-2 rounded-[3px] font-heading font-medium transition-all flex items-center justify-between cursor-pointer ${
                              isSelected
                                ? 'bg-[#f97316] text-white font-bold shadow-xs'
                                : isDark ? 'text-stone-300 hover:bg-stone-800/60' : 'text-stone-700 hover:bg-stone-100'
                            }`}
                          >
                            <span className="truncate">{item.label}</span>
                            {isSelected && <ArrowRight className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}

              <div className="pt-4 border-t border-black/10 dark:border-white/10 space-y-2">
                <button
                  onClick={onNewProject}
                  className="w-full py-2.5 px-3 rounded-[3px] bg-[#f97316] hover:bg-[#ea580c] text-white font-heading font-bold text-xs text-center block transition-all shadow-xs active:scale-95 cursor-pointer"
                >
                  + New Deliverable Project
                </button>
              </div>
            </aside>
          )}

          {/* Right Main Documentation Body */}
          <main className={`${embedded ? 'w-full rounded-[24px]' : 'lg:col-span-9 rounded-[3px]'} p-6 sm:p-10 border space-y-10 ${
            isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200 shadow-xs'
          }`}>
            {normalizedQuery && (
              <div className={`px-4 py-2.5 rounded-[3px] border flex items-center justify-between text-xs font-mono ${
                isDark ? 'bg-[#18120c] border-stone-800 text-stone-300' : 'bg-stone-50 border-stone-200 text-stone-700'
              }`}>
                <span>
                  Showing <strong>{matchingArticleCount}</strong> matching {matchingArticleCount === 1 ? 'section' : 'sections'} for &ldquo;{searchQuery}&rdquo;
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[#f97316] font-bold hover:underline cursor-pointer"
                >
                  Reset Filter
                </button>
              </div>
            )}

            {matchingArticleCount === 0 && (
              <div className="py-12 text-center space-y-2">
                <div className="font-heading font-black text-lg">No Matching Guide Sections</div>
                <p className="text-xs opacity-70">Try searching for &ldquo;escrow&rdquo;, &ldquo;pushpins&rdquo;, &ldquo;watermark&rdquo;, or &ldquo;zoom&rdquo;.</p>
              </div>
            )}

            {/* Brand Strategy & Positioning */}
            {matchesSection('brand-strategy') && (
            <article id="brand-strategy" className="space-y-6 scroll-mt-24">
              <div className="space-y-2">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  CanvrLab Brand Architecture &amp; Rebrand Spec
                </div>
                <h2 className="text-2xl sm:text-3xl font-heading font-black tracking-tight">
                  CanvrLab Brand Positioning &amp; Core Pillars
                </h2>
                <p className={`text-xs sm:text-sm font-normal leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                  <strong>Brand Name:</strong> CanvrLab (Spelled: <span className="font-mono font-bold">C-A-N-V-R-L-A-B</span> | Pronounced: <span className="italic">&ldquo;Can-ver Lab&rdquo;</span>). CanvrLab is an all-in-one Digital Asset Management (DAM), visual client proofing, and milestone delivery system that closes the chaotic gap between creative production, client review, and final handoff.
                </p>
              </div>

              <div className={`rounded-[3px] border grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x ${isDark ? 'bg-[#18120c] border-stone-800 divide-stone-800' : 'bg-stone-50 border-stone-200 divide-stone-200'}`}>
                <div className="p-5 space-y-2">
                  <div className="font-heading font-bold text-xs text-[#f97316]">1. Precision Proofing</div>
                  <p className="text-xs opacity-80 leading-relaxed font-sans">
                    Pinpoint x/y coordinate annotations, localized comments directly on assets, and pixel-accurate visual feedback loops that eliminate vague revision requests.
                  </p>
                </div>
                <div className="p-5 space-y-2">
                  <div className="font-heading font-bold text-xs text-[#f97316]">2. Controlled Custody</div>
                  <p className="text-xs opacity-80 leading-relaxed font-sans">
                    Layered opacity diffs and side-by-side version comparison to visualize exact revisions between drafts with AES-256 asset encryption.
                  </p>
                </div>
                <div className="p-5 space-y-2">
                  <div className="font-heading font-bold text-xs text-[#f97316]">3. Milestone Security</div>
                  <p className="text-xs opacity-80 leading-relaxed font-sans">
                    Secure milestone sign-offs linked directly to asset delivery and automated escrow releases, ensuring creators get paid upon approval.
                  </p>
                </div>
              </div>

              <div className={`p-4 rounded-[3px] border text-xs space-y-2 ${isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200'}`}>
                <div className="font-heading font-bold text-[#f97316]">The &ldquo;Why CanvrLab?&rdquo; Story</div>
                <p className="opacity-80 leading-relaxed">
                  The name unites <strong>The Canvas</strong> (the creative workspace where digital design comes to life) with <strong>The Lab</strong> (the controlled verification engine where specs, client reviews, and milestone escrows are tested and secured).
                </p>
              </div>
            </article>
            )}

            {/* Landing Page Blueprint */}
            {matchesSection('landing-blueprint') && (
            <article id="landing-blueprint" className="space-y-6 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-2">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  Architecture Overview
                </div>
                <h2 className="text-2xl sm:text-3xl font-heading font-black tracking-tight">
                  Landing Page Blueprint &amp; Dual-Perspective
                </h2>
                <p className={`text-xs sm:text-sm font-normal leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                  Bifurcates visitors instantly into their specific roles: Creators (&ldquo;Organize assets, track version diffs, eliminate feedback chaos&rdquo;) and Clients (&ldquo;Review visuals with pinpoint accuracy, request precise revisions, approve with confidence&rdquo;).
                </p>
              </div>
            </article>
            )}

            {/* Microcopy & Interface Status Vocabulary */}
            {matchesSection('microcopy-vocab') && (
            <article id="microcopy-vocab" className="space-y-6 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-2">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  Standardized Glossary
                </div>
                <h2 className="text-2xl sm:text-3xl font-heading font-black tracking-tight">
                  Interface Microcopy &amp; Status Vocabulary
                </h2>
                <p className={`text-xs sm:text-sm font-normal leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                  Standardized terminology used across the CanvrLab platform for asset states, review pins, and escrow releases.
                </p>
              </div>
            </article>
            )}

            {/* Quickstart / Studio Workflow Overview */}
            {matchesSection('quickstart') && (
            <article id="quickstart" className="space-y-6 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-2">
                <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  Foundational Workflow
                </div>
                <h2 className="text-2xl sm:text-3xl font-heading font-black tracking-tight">
                  Studio Workflow Overview
                </h2>
                <p className={`text-xs sm:text-sm font-normal leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                  CanvrLab eliminates messy email threads and screenshot annotations by providing an interactive visual proofing canvas anchored to milestone escrow custody.
                </p>
              </div>

              {/* 3 Steps Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div className={`p-5 rounded-2xl border space-y-3 ${
                  isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'
                }`}>
                  <div className="w-8 h-8 rounded-full bg-[#f97316]/15 text-[#f97316] font-bold text-sm flex items-center justify-center font-heading">
                    1
                  </div>
                  <h3 className="font-heading font-bold text-sm">Upload Deliverable</h3>
                  <p className="text-xs opacity-80 leading-relaxed font-sans">
                    Upload your master artwork (SVG, PNG, JPG). Set project milestones, client contact information, and escrow fee in Nigerian Naira (₦).
                  </p>
                </div>

                <div className={`p-5 rounded-2xl border space-y-3 ${
                  isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'
                }`}>
                  <div className="w-8 h-8 rounded-full bg-[#f97316]/15 text-[#f97316] font-bold text-sm flex items-center justify-center font-heading">
                    2
                  </div>
                  <h3 className="font-heading font-bold text-sm">Coordinate Review</h3>
                  <p className="text-xs opacity-80 leading-relaxed font-sans">
                    Share the private client review link. Clients click directly on canvas coordinates to leave pushpin feedback without needing an account.
                  </p>
                </div>

                <div className={`p-5 rounded-2xl border space-y-3 ${
                  isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'
                }`}>
                  <div className="w-8 h-8 rounded-full bg-[#f97316]/15 text-[#f97316] font-bold text-sm flex items-center justify-center font-heading">
                    3
                  </div>
                  <h3 className="font-heading font-bold text-sm">Milestone Sign-Off</h3>
                  <p className="text-xs opacity-80 leading-relaxed font-sans">
                    Once requested revisions are satisfied, the client enters their digital signature. Escrow is released immediately to the designer's bank account.
                  </p>
                </div>
              </div>
            </article>
            )}

            {/* Section: Creating Deliverables */}
            {matchesSection('creating-deliverables') && (
            <article id="creating-deliverables" className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-1">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  Deliverable Management
                </span>
                <h3 className="text-xl font-heading font-bold">Creating Deliverables &amp; Asset Ingestion</h3>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                To create a new proof, click <strong>"Create Deliverable"</strong> or <strong>"New Project"</strong> in the top header. You will provide:
              </p>
              <ul className={`text-xs space-y-2 list-disc list-inside ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                <li><strong>Project Title:</strong> e.g., <em>"Okoro Ventures &amp; Media - Brand Identity &amp; Logo System"</em></li>
                <li><strong>Client Information:</strong> Client contact name, business company, email address, and optional phone/WhatsApp number.</li>
                <li><strong>Milestone Escrow Fee:</strong> The agreed contract sum in Nigerian Naira (₦ NGN).</li>
                <li><strong>Design Asset Upload:</strong> Vector SVG or raster files (PNG, JPEG, WebP). Files are rendered in crisp, high-DPI canvas view.</li>
              </ul>
            </article>
            )}

            {/* Section: Client Guest Access */}
            {matchesSection('client-links') && (
            <article id="client-links" className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-1">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  Client Review Portal
                </span>
                <h3 className="text-xl font-heading font-bold">Client Guest Access Links</h3>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                Commercial clients do not need to register accounts or memorize passwords. Each project generates a zero-login HMAC link that allows stakeholders to drop feedback pins and sign off on approvals directly.
              </p>
              <div className="mt-3 overflow-hidden rounded-xl shadow-sm">
                <img 
                  src="/IMG_20261006_213921.png" 
                  alt="Client Guest Access Link Portal Preview" 
                  className="w-full h-auto max-h-[300px] object-cover rounded-xl"
                />
              </div>
            </article>
            )}

            {/* Section: Sub-Pixel Pushpins & Markup */}
            {matchesSection('pushpins') && (
            <article id="pushpins" className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-1">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  Spatial Feedback
                </span>
                <h3 className="text-xl font-heading font-bold">Coordinate Pushpins &amp; Feedback Threads</h3>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                Clients and art directors click exact canvas coordinates to drop numbered red pushpins.
              </p>
              <div className={`p-4 rounded-2xl border text-xs space-y-3 ${
                isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'
              }`}>
                <div className="font-heading font-bold text-xs text-[#f97316] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Pushpin Features:</span>
                </div>
                <ul className="space-y-1 list-disc list-inside opacity-90">
                  <li><strong>Categories:</strong> Label pins by category (Typography, Alignment, Color, Layout, Copywriting, Asset Quality).</li>
                  <li><strong>Priority Levels:</strong> Set priority to High (blocking), Medium, or Low (polishing).</li>
                  <li><strong>Interactive Threads:</strong> Designers and clients reply directly to each pin, tracking individual resolution status.</li>
                </ul>

                {/* Sub-pixel pushpin interface screenshot (Refined 3px Radius) */}
                <div className="mt-3 overflow-hidden rounded-[3px]">
                  <img 
                    src="/Screenshot_20261011-102328.png" 
                    alt="Sub-Pixel Coordinate Pushpin Canvas Preview" 
                    className="w-full h-auto max-h-[320px] object-cover rounded-[3px]"
                  />
                </div>
              </div>
            </article>
            )}

            {/* Section: Version Diffing */}
            {matchesSection('version-diffing') && (
            <article id="version-diffing" className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-1">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  Iteration Comparison
                </span>
                <h3 className="text-xl font-heading font-bold">Linear Version Comparison (Curtain &amp; Opacity Diffing)</h3>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                When a designer uploads an updated version (e.g., v1.1 or v2.0), the Version Compare tool allows reviewers to compare revisions with split curtains and opacity overlays.
              </p>
              <div className="mt-3 overflow-hidden rounded-[3px] shadow-sm">
                <img 
                  src="/IMG_20261006_213948.png" 
                  alt="Linear Version Compare Curtain & Opacity Overlay Preview" 
                  className="w-full h-auto max-h-[300px] object-cover rounded-[3px]"
                />
              </div>
            </article>
            )}

            {/* Section: Watermark Protection */}
            {matchesSection('watermark-protection') && (
            <article id="watermark-protection" className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-1">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  Asset Protection
                </span>
                <h3 className="text-xl font-heading font-bold">Encrypted Watermark Protection</h3>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                To prevent unapproved commercial asset usage and screenshot theft, CanvrLab renders non-destructive watermarks directly over unreleased draft canvases.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className={`p-4 rounded-[3px] border space-y-2 ${isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                  <div className="font-heading font-bold text-[#f97316]">Dynamic Density &amp; Pattern Customization</div>
                  <p className="opacity-80 leading-relaxed">
                    Designers can toggle custom repeating diagonal text, client brand name overlays, or diagonal crosshatch patterns with adjustable opacity (10% to 80%).
                  </p>
                </div>
                <div className={`p-4 rounded-[3px] border space-y-2 ${isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                  <div className="font-heading font-bold text-[#f97316]">Automatic Settlement Lifting</div>
                  <p className="opacity-80 leading-relaxed">
                    The moment the client completes digital sign-off and milestone escrow funds are released, watermarks automatically dissolve, releasing uncompressed production master files (SVG, PDF, high-res PNG).
                  </p>
                </div>
              </div>
            </article>
            )}

            {/* Section: Precision Rulers & Zoom */}
            {matchesSection('rulers-zoom') && (
            <article id="rulers-zoom" className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-1">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  Optical Alignment
                </span>
                <h3 className="text-xl font-heading font-bold">Precision Rulers &amp; Deep Zoom Controls</h3>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                Audit vector kerning, brand safe-zone boundaries, and print bleeds with pixel-perfect viewport measurement tools.
              </p>
              <div className={`rounded-[3px] border grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x text-xs ${isDark ? 'bg-[#18120c] border-stone-800 divide-stone-800' : 'bg-stone-50 border-stone-200 divide-stone-200'}`}>
                <div className="p-4 space-y-2">
                  <div className="font-heading font-bold text-[#f97316]">Canvas Metric Rulers</div>
                  <p className="opacity-80 leading-relaxed">
                    Toggle top and left edge metric rulers calibrated in pixels (px), millimeters (mm), or points (pt) to measure bounding boxes and padding margins accurately.
                  </p>
                </div>
                <div className="p-4 space-y-2">
                  <div className="font-heading font-bold text-[#f97316]">3200% Deep Zoom &amp; Pan</div>
                  <p className="opacity-80 leading-relaxed">
                    Zoom smoothly from 25% macro overview up to 3200% micro-inspection. Use middle-click, trackpad pinch, or <kbd className="px-1.5 py-0.5 rounded bg-black/20 font-mono">Space + Drag</kbd> to pan smoothly across large canvas compositions.
                  </p>
                </div>
                <div className="p-4 space-y-2">
                  <div className="font-heading font-bold text-[#f97316]">Sub-Pixel Sizing Grid</div>
                  <p className="opacity-80 leading-relaxed">
                    Overlay customizable 10px or 50px alignment grids with optical center crosshairs to verify logo symmetry and grid compliance.
                  </p>
                </div>
              </div>
            </article>
            )}

            {/* Section: Escrow & Settlements */}
            {matchesSection('escrow-workflow') && (
            <article id="escrow-workflow" className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-1">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  Financial Custody
                </span>
                <h3 className="text-xl font-heading font-bold">Escrow &amp; Settlements Vault System</h3>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                CanvrLab eliminates non-payment anxiety for creators and delivery uncertainty for clients through segregated milestone escrow custody.
              </p>
              <div className="mt-3 overflow-hidden rounded-xl shadow-sm">
                <img 
                  src="/IMG_20261006_214016.png" 
                  alt="Escrow & Settlements Vault Interface Preview" 
                  className="w-full h-auto max-h-[300px] object-cover rounded-xl"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className={`p-4 rounded-2xl border space-y-2 ${isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                  <div className="font-heading font-bold text-[#f97316]">Segregated Banking Vault</div>
                  <p className="opacity-80 leading-relaxed">
                    Client milestone deposits are held safely in escrow accounts until formal digital sign-off. Neither party can unilaterally siphon funds without agreed milestone completion.
                  </p>
                </div>
                <div className={`p-4 rounded-2xl border space-y-2 ${isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                  <div className="font-heading font-bold text-[#f97316]">Milestone Escrow Lifecycle</div>
                  <p className="opacity-80 leading-relaxed">
                    <strong>1. Deposit:</strong> Client funds escrow. <br />
                    <strong>2. Draft Review:</strong> Creator uploads design and resolves feedback pins. <br />
                    <strong>3. Sign-off:</strong> Client inspects and approves. <br />
                    <strong>4. Automated Disbursement:</strong> Escrow releases instantly to creator's bank account.
                  </p>
                </div>
              </div>
            </article>
            )}

            {/* Section: Client Approvals & Digital Signatures */}
            {matchesSection('client-approvals') && (
            <article id="client-approvals" className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-1">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  Verification &amp; Sign-Off
                </span>
                <h3 className="text-xl font-heading font-bold">Sign-off &amp; Digital Signatures</h3>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                Clients authorize final approval using legally binding, timestamped digital signature seals directly within their zero-login portal.
              </p>
              <div className={`p-4 rounded-[3px] border text-xs space-y-2 ${isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="font-heading font-bold text-xs text-[#f97316]">Digital Signature Workflow:</div>
                <ul className="space-y-1.5 list-disc list-inside opacity-90 leading-relaxed">
                  <li><strong>Full Name &amp; Title Input:</strong> Reviewer enters their formal signatory details (e.g., "Oluwaseun Adeyemi, Creative Director").</li>
                  <li><strong>Cryptographic HMAC Token Stamp:</strong> The approval is sealed with a unique hash verifying IP address, canvas viewport state, and timestamp.</li>
                  <li><strong>Instant Master File Release:</strong> Production assets (SVGs, ZIP bundles) become available for direct download immediately upon signature submission.</li>
                </ul>
              </div>
            </article>
            )}

            {/* Section: Nigerian Bank Disbursements */}
            {matchesSection('bank-payouts') && (
            <article id="bank-payouts" className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-1">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  Commercial Payouts
                </span>
                <h3 className="text-xl font-heading font-bold">Nigerian Bank Disbursements (Naira ₦)</h3>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                Direct commercial payout processing optimized for Nigerian creative studios and freelancers.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className={`p-4 rounded-2xl border space-y-2 ${isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                  <div className="font-heading font-bold text-[#f97316]">60-Second Commercial Settlement</div>
                  <p className="opacity-80 leading-relaxed">
                    Payouts are routed directly to all major Nigerian banks (GTBank, Access Bank, Zenith, FirstBank, UBA, Kuda, Moniepoint, OPay, FairMoney) within 60 seconds of client approval.
                  </p>
                </div>
                <div className={`p-4 rounded-2xl border space-y-2 ${isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                  <div className="font-heading font-bold text-[#f97316]">Zero Withdrawal Hold Fees</div>
                  <p className="opacity-80 leading-relaxed">
                    Escrow payouts incur zero hidden transfer penalties or extended 14-day hold periods typical of foreign platforms. Creators receive 100% of their agreed project sum.
                  </p>
                </div>
              </div>
            </article>
            )}

            {/* Section: Audit Trail & Certificates */}
            {matchesSection('audit-certificates') && (
            <article id="audit-certificates" className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-1">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
                  Commercial Compliance
                </span>
                <h3 className="text-xl font-heading font-bold">Audit Trail &amp; Formal Certificates</h3>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                CanvrLab maintains an immutable append-only record of every feedback pin, revision upload, and approval event.
              </p>
              <div className="mt-3 overflow-hidden rounded-xl shadow-sm">
                <img 
                  src="/IMG_20261006_214030.png" 
                  alt="Cryptographic Proof Certificate & Audit Sign-Off Preview" 
                  className="w-full h-auto max-h-[300px] object-cover rounded-xl"
                />
              </div>
              <div className={`p-4 rounded-2xl border text-xs space-y-2 ${isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'}`}>
                <div className="font-heading font-bold text-[#f97316]">Downloadable Certificate Features:</div>
                <ul className="space-y-1.5 list-disc list-inside opacity-90 leading-relaxed">
                  <li><strong>Complete Revision Timeline:</strong> Chronological log of v1.0 through final approval with coordinate pin resolution counts.</li>
                  <li><strong>Cryptographic Verification Hash:</strong> Verification string guaranteeing artwork authenticity and delivery compliance.</li>
                  <li><strong>Printable Audit PDF:</strong> Downloadable PDF proof certificate for studio archives, accounting records, and agency handoffs.</li>
                </ul>
              </div>
            </article>
            )}

            {/* Section: Practical Tips */}
            {matchesSection('practical-tips') && (
            <article id="practical-tips" className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-1">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316] flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 text-amber-400" />
                  <span>Studio Best Practices</span>
                </span>
                <h3 className="text-xl font-heading font-bold">Practical Proofing &amp; Review Tips</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className={`p-4 rounded-2xl border space-y-2 ${
                  isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'
                }`}>
                  <div className="font-heading font-bold text-[#f97316]">1. Tag Pin Categories Accurately</div>
                  <p className="opacity-80 leading-relaxed">
                    Tagging pins as "Typography" or "Alignment" allows the designer to filter and resolve related tasks in single focused bursts.
                  </p>
                </div>
                <div className={`p-4 rounded-2xl border space-y-2 ${
                  isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'
                }`}>
                  <div className="font-heading font-bold text-[#f97316]">2. Use Opacity Sliders For Micro Shift Audit</div>
                  <p className="opacity-80 leading-relaxed">
                    When auditing vector logo kerning or line weights, drag the opacity slider to 50% to superimpose revisions perfectly.
                  </p>
                </div>
                <div className={`p-4 rounded-2xl border space-y-2 ${
                  isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'
                }`}>
                  <div className="font-heading font-bold text-[#f97316]">3. Share Direct Guest Links on WhatsApp</div>
                  <p className="opacity-80 leading-relaxed">
                    Click "WhatsApp Dispatch" to send instant zero-login review links to client stakeholders on mobile.
                  </p>
                </div>
                <div className={`p-4 rounded-2xl border space-y-2 ${
                  isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'
                }`}>
                  <div className="font-heading font-bold text-[#f97316]">4. Export Formal Proof Certificates</div>
                  <p className="opacity-80 leading-relaxed">
                    Generate downloadable PDF proof certificates upon client milestone sign-off for complete legal compliance.
                  </p>
                </div>
              </div>
            </article>
            )}

            {/* Section: Contact & Support */}
            {matchesSection('contact-info') && (
            <article id="contact-info" className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10 scroll-mt-24">
              <div className="space-y-1">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316] flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-cyan-400" />
                  <span>Support &amp; Inquiries</span>
                </span>
                <h3 className="text-xl font-heading font-bold">Contact &amp; Studio Team Support</h3>
              </div>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                Have questions about your escrow disbursements, proofing workflow, or studio workspace setup? Our team is available to assist:
              </p>

              <div className={`rounded-[3px] border grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x font-mono text-xs ${
                isDark ? 'bg-[#18120c] border-stone-800 divide-stone-800' : 'bg-stone-50 border-stone-200 divide-stone-200'
              }`}>
                <div className="p-5 space-y-2">
                  <div className="flex items-center gap-2 text-[#f97316] font-bold">
                    <Mail className="w-4 h-4" />
                    <span>Email Support</span>
                  </div>
                  <div className="font-bold text-sm">adesola@canvrlab.com</div>
                  <p className="text-[11px] opacity-70">2-hour response window for active deliverable holds.</p>
                </div>

                <div className="p-5 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-500 font-bold">
                    <Phone className="w-4 h-4" />
                    <span>WhatsApp Studio Line</span>
                  </div>
                  <div className="font-bold text-sm">+234 812 345 6789</div>
                  <p className="text-[11px] opacity-70">Direct messaging support for client link dispatch.</p>
                </div>

                <div className="p-5 space-y-2">
                  <div className="flex items-center gap-2 text-amber-500 font-bold">
                    <Layers className="w-4 h-4" />
                    <span>Project Authors</span>
                  </div>
                  <div className="font-bold text-xs">Otuyelu, Faleyimu, Uboh</div>
                  <p className="text-[11px] opacity-70">CanvrLab Studio Engineering Team.</p>
                </div>
              </div>
            </article>
            )}

          </main>
        </div>

      </div>
    </div>
  );
};
