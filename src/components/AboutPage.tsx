import React, { useState } from 'react';
import { Check, Briefcase, GraduationCap, Users, Rocket, Award } from 'lucide-react';
import { Theme } from '../types/theme';
import { AuthenticPushPin } from './AuthenticPushPin';

interface AboutPageProps {
  onGoToDashboard: () => void;
  onGoToPortfolio: () => void;
  onNewProject: () => void;
  theme: Theme;
  embedded?: boolean;
}

export const AboutPage: React.FC<AboutPageProps> = ({
  onGoToDashboard,
  onGoToPortfolio,
  onNewProject,
  theme,
  embedded = false,
}) => {
  const isDark = theme === 'dark';
  const [simCoord, setSimCoord] = useState<{ x: number; y: number }>({ x: 42.8, y: 35.4 });
  const [simCategory, setSimCategory] = useState<'Color/Style' | 'Typography' | 'Layout' | 'Alignment'>('Typography');
  const [simPriority, setSimPriority] = useState<'High' | 'Medium' | 'Low'>('High');
  const [simComment, setSimComment] = useState('Optical kerning on wordmark anchor #3 needs 2px tighter spacing.');

  const handleSimCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setSimCoord({
      x: Number(Math.max(1, Math.min(99, x)).toFixed(2)),
      y: Number(Math.max(1, Math.min(99, y)).toFixed(2)),
    });
  };

  const architecturalEngines = [
    {
      id: '01',
      title: 'Sub-Pixel Spatial Pushpin Telemetry',
      subtitle: 'Normalized Mathematical Coordinate Matrix',
      description: 'Annotations are calculated as proportional sub-pixel vectors (0.00% to 100.00%) rather than absolute device pixels. This guarantees pushpin anchors remain locked on vector anchors across screens.',
      specs: [
        'Proportional 2D vector coordinate mapping',
        'Sub-pixel resolution persistence',
        'Directional orientation algorithm'
      ]
    },
    {
      id: '02',
      title: 'Linear Version Opacity Diff Engine',
      subtitle: 'Bi-Directional Optical Comparator',
      description: 'Allows instantaneous alpha-channel blending between version revisions. Designers and clients slide cross-fade opacity to detect pixel deviations and layout shifts.',
      specs: [
        'Real-time dual-texture GPU blend mode',
        'Interactive 0-100% opacity slider',
        'Side-by-side split coordinate inspector'
      ]
    },
    {
      id: '03',
      title: 'Bank-Grade Milestone Escrow Vault',
      subtitle: 'Cryptographic Signature & Disbursal Ledger',
      description: 'Funds committed by commercial clients are locked in protected escrow custody. Payouts in Nigerian Naira (₦ NGN) release only upon legal cryptographic sign-off.',
      specs: [
        'Immutable ledger transaction hashing',
        'Cryptographic client digital signature verification',
        'Real-time milestone approval pipeline'
      ]
    },
    {
      id: '04',
      title: 'Dynamic Watermark Protection',
      subtitle: 'Full-Coverage Anti-Exfiltration Raster',
      description: 'Proof drafts are dynamically watermarked client-side with project identity tokens and client metadata, preventing unauthorized commercial deployment.',
      specs: [
        'Cryptographic watermark patterns',
        'Configurable pattern density & opacity',
        'Automated master asset protection gates'
      ]
    }
  ];

  const content = (
    <div id="about-project" className="space-y-12 sm:space-y-16">
      {/* About Project Overview Section */}
      <div className={`p-6 sm:p-10 lg:p-12 rounded-3xl border relative overflow-hidden ${
        isDark ? 'bg-[#120e0a] border-stone-800' : 'bg-white border-stone-200 shadow-sm'
      }`}>
        <div className="max-w-3xl space-y-4">
          {embedded ? (
            <>
              <div className="text-xs font-mono font-bold text-[#f97316] uppercase tracking-wider">
                About the Project
              </div>
              <h2 className="text-2xl sm:text-4xl lg:text-5xl font-heading font-black tracking-tight">
                Precision Proofing for High-Value <span className="text-[#f97316]">Digital Assets</span>
              </h2>
            </>
          ) : (
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-heading font-black tracking-tight">
              Precision Proofing for High-Value <span className="text-[#f97316]">Digital Assets</span>
            </h1>
          )}

            <p className={`text-sm sm:text-base font-medium leading-relaxed ${
              isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'
            }`}>
              CanvrLab is built to eliminate ambiguity in client design reviews. By replacing unstructured comments with sub-pixel spatial coordinate pins, version diffing, and milestone escrow locks, we create guaranteed alignment between creative agencies and corporate clients.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={onGoToDashboard}
                className="px-5 py-2.5 rounded-2xl font-heading font-bold text-xs text-white bg-[#f97316] hover:bg-[#ea580c] shadow-xs transition-all active:scale-95 cursor-pointer"
              >
                Explore Active Proofs
              </button>

              <button
                onClick={onGoToPortfolio}
                className={`px-5 py-2.5 rounded-2xl font-heading font-bold text-xs border transition-all active:scale-95 flex items-center gap-2 cursor-pointer ${
                  isDark ? 'bg-[#1a140d] border-stone-700 text-white hover:bg-[#251c13]' : 'bg-white border-stone-300 text-stone-900 shadow-2xs'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>View Portfolio Proofs</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Core Platform Engines */}
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono font-bold text-[#f97316] uppercase tracking-wider">
                System Engineering
              </div>
              <h2 className="text-2xl sm:text-3xl font-heading font-black tracking-tight mt-1">
                The 4 Core Platform Engines
              </h2>
            </div>
            <span className="text-xs font-mono opacity-60 hidden sm:inline">
              Core Runtime Architecture
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {architecturalEngines.map((engine) => {
              return (
                <div
                  key={engine.id}
                  className={`p-6 sm:p-8 rounded-3xl border flex flex-col justify-between transition-all hover:scale-[1.01] shadow-sm ${
                    isDark ? 'bg-[#120e0a] border-stone-800' : 'bg-white border-stone-200'
                  }`}
                >
                  <div className="space-y-4">
                    
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-[#f97316]">
                        ENGINE {engine.id}
                      </span>

                      <span className="text-2xl font-mono font-black opacity-25">
                        {engine.id}
                      </span>
                    </div>

                    <div>
                      <div className="text-xs font-mono font-bold opacity-60 uppercase tracking-wider">
                        {engine.subtitle}
                      </div>
                      <h3 className="text-lg sm:text-xl font-heading font-black tracking-tight mt-0.5">
                        {engine.title}
                      </h3>
                      <p className={`text-xs sm:text-sm mt-2 font-medium leading-relaxed ${
                        isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'
                      }`}>
                        {engine.description}
                      </p>
                    </div>

                    {/* Technical Specifications */}
                    <div className="space-y-2 pt-2">
                      <div className="text-[11px] font-mono font-bold uppercase tracking-wider opacity-75">
                        Specification Invariants:
                      </div>
                      <div className="space-y-2">
                        {engine.specs.map((spec, sIdx) => {
                          const variantClasses =
                            sIdx === 0
                              ? 'bg-[#f97316] border-[#ea580c] text-white'
                              : sIdx === 1
                                ? 'bg-white border-stone-200 text-[#1c1611]'
                                : 'bg-[#4e3b2e] border-[#3d2d22] text-[#faf6f1]';

                          const checkColorClass =
                            sIdx === 0
                              ? 'text-white'
                              : sIdx === 1
                                ? 'text-emerald-600'
                                : 'text-emerald-400';

                          return (
                            <div
                              key={sIdx}
                              className={`px-3.5 py-2 rounded-xl text-xs font-mono font-semibold flex items-center gap-2.5 border ${variantClasses}`}
                            >
                              <Check className={`w-3.5 h-3.5 shrink-0 ${checkColorClass}`} />
                              <span>{spec}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Interactive Pushpin Coordinate Simulator */}
        <div className={`p-6 sm:p-10 rounded-3xl border overflow-hidden transition-all shadow-sm ${
          isDark ? 'bg-[#100c08] border-stone-800' : 'bg-white border-stone-200'
        }`}>
          <div className="space-y-4 mb-6">
            <div className="flex items-center gap-2 text-xs font-heading font-bold text-[#f97316] uppercase tracking-wider">
              <span>Interactive Telemetry Simulator</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-heading font-black tracking-tight">
              Sub-Pixel Coordinate Simulator
            </h2>
            <p className={`text-xs sm:text-sm font-medium ${isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'}`}>
              Click anywhere on the preview frame below to calculate live proportional vector telemetry.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Simulation Canvas */}
            <div 
              onClick={handleSimCanvasClick}
              className={`lg:col-span-7 h-72 sm:h-96 rounded-2xl border relative cursor-crosshair overflow-hidden select-none flex items-center justify-center p-6 ${
                isDark ? 'bg-[#0a0705] border-stone-800 wan-dot-grid-dark' : 'bg-stone-100 border-stone-300 wan-dot-grid-light'
              }`}
            >
              <div className="text-center pointer-events-none space-y-2 opacity-50">
                <div className="font-heading font-black text-2xl tracking-widest text-[#f97316]">
                  LUMINA DYNAMICS LAB
                </div>
                <div className="font-mono text-xs">Click anywhere to reposition test telemetry pin</div>
              </div>

              {/* Physical Pushpin Marker */}
              <div 
                className="absolute transition-all pointer-events-none"
                style={{ left: `${simCoord.x}%`, top: `${simCoord.y}%` }}
              >
                <AuthenticPushPin
                  pinNumber={1}
                  status="unresolved"
                  isSelected={true}
                  coordX={simCoord.x}
                  coordY={simCoord.y}
                />
              </div>

              {/* Coordinates Indicator */}
              <div className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-black/75 backdrop-blur-md text-amber-300 font-mono text-xs border border-white/10 pointer-events-none">
                X: {simCoord.x}% &bull; Y: {simCoord.y}%
              </div>
            </div>

            {/* Simulation Telemetry Readout */}
            <div className={`lg:col-span-5 p-6 rounded-2xl border space-y-4 ${
              isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-stone-50 border-stone-200'
            }`}>
              <div className="font-mono text-xs font-bold text-[#f97316] uppercase tracking-wider">
                Telemetry Readout
              </div>

              <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#0d0a07] border-stone-800' : 'bg-white border-stone-200'}`}>
                  <span className="opacity-60 block text-[10px]">VECTOR X-AXIS</span>
                  <span className="font-bold text-base text-amber-400">{simCoord.x}%</span>
                </div>
                <div className={`p-3 rounded-xl border ${isDark ? 'bg-[#0d0a07] border-stone-800' : 'bg-white border-stone-200'}`}>
                  <span className="opacity-60 block text-[10px]">VECTOR Y-AXIS</span>
                  <span className="font-bold text-base text-amber-400">{simCoord.y}%</span>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div>
                  <label className="text-[11px] font-mono font-bold block mb-1.5 opacity-80">
                    Defect Classification
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['Color/Style', 'Typography', 'Layout', 'Alignment'] as const).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSimCategory(cat)}
                        className={`px-2 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                          simCategory === cat 
                            ? 'bg-[#f97316] text-white' 
                            : isDark ? 'bg-[#1e1710] text-stone-300' : 'bg-white text-stone-700 border border-stone-200'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-mono font-bold block mb-1.5 opacity-80">
                    Urgency Priority
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['High', 'Medium', 'Low'] as const).map((pri) => (
                      <button
                        key={pri}
                        onClick={() => setSimPriority(pri)}
                        className={`px-2 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                          simPriority === pri 
                            ? pri === 'High' ? 'bg-rose-600 text-white' : pri === 'Medium' ? 'bg-amber-600 text-white' : 'bg-emerald-600 text-white'
                            : isDark ? 'bg-[#1e1710] text-stone-300' : 'bg-white text-stone-700 border border-stone-200'
                        }`}
                      >
                        {pri}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

            </div>

          </div>
        </div>

        {/* Project Origin, Final Year Story & Team Members */}
        <div className={`p-6 sm:p-10 lg:p-12 rounded-3xl border transition-all space-y-8 ${
          isDark ? 'bg-[#120e0a] border-stone-800' : 'bg-white border-stone-200 shadow-sm'
        }`}>
          {/* Project Brief Story */}
          <div className="max-w-3xl space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#f97316] uppercase tracking-wider">
              <GraduationCap className="w-4 h-4" />
              <span>Project Brief &amp; Origin</span>
              <span className="opacity-40">&bull;</span>
              <span className="opacity-70">Final Year Capstone to Production</span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-heading font-black tracking-tight">
              From Our Final Year Project to a Production-Grade Studio
            </h3>

            <p className={`text-xs sm:text-sm leading-relaxed ${
              isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'
            }`}>
              CanvrLab began as our university final year project. During our research and creative practice, we observed a persistent crisis in client-designer collaborations: vague revision requests like <em>&ldquo;make it pop&rdquo;</em> or <em>&ldquo;shift this a bit&rdquo;</em>, endless fragmented WhatsApp voice notes, and agonizing payment delays after project delivery.
            </p>

            <p className={`text-xs sm:text-sm leading-relaxed ${
              isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'
            }`}>
              We set out to engineer an airtight, mathematical solution. By developing sub-pixel vector pushpins tied to proportional coordinates, instant version diffing, and integrated milestone escrow in Nigerian Naira (₦ NGN), we bridged the trust and precision gap between clients and creators. Seeing how profoundly this solves everyday problems for agencies and independent designers, <strong>we decided to take the project further</strong>—transforming an academic project into an active, resilient web platform.
            </p>
          </div>

          {/* Project Team Members Cards */}
          <div className="pt-5 border-t border-[#554c43]/20 dark:border-[#554c43]/40 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>Project Authors &amp; Engineering Team</span>
              </div>
              <span className={`text-xs font-mono ${isDark ? 'text-[#c7b5a3]' : 'text-[#6b5645]'}`}>
                Final Year Project Team
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              {[
                {
                  number: '01',
                  name: 'OTUYELU ADEYIYINSOLA ISRAEL',
                  matricNo: 'F/ND/24/3210126',
                },
                {
                  number: '02',
                  name: 'FALEYIMU COLLINS OLUWATOBI',
                  matricNo: 'F/ND/24/3210195',
                },
                {
                  number: '03',
                  name: 'UBOH PATRICK OBIAJURU',
                  matricNo: 'F/ND/24/3210264',
                },
              ].map((member) => (
                <div
                  key={member.matricNo}
                  className={`relative overflow-hidden p-5 sm:p-6 rounded-2xl border backdrop-blur-md transition-all ${
                    isDark
                      ? 'bg-gradient-to-br from-[#2d2219]/95 via-[#1c150f]/95 to-[#120d09]/95 border-[#5a4738]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_28px_-6px_rgba(0,0,0,0.55)] hover:border-emerald-500/45'
                      : 'bg-gradient-to-br from-white via-[#faf6f0] to-[#efe7dc] border-[#d8cbbd] shadow-[inset_0_1px_0_rgba(255,255,255,0.98),0_10px_24px_-8px_rgba(62,46,33,0.14)] hover:border-emerald-600/40'
                  }`}
                >
                  {/* Specular top gloss reflection */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b ${
                      isDark ? 'from-white/10 to-transparent' : 'from-white/75 to-transparent'
                    }`}
                  />

                  <div className="relative z-10">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        {member.number}
                      </span>
                    </div>

                    <h4 className="font-heading font-black text-sm sm:text-base mt-3 tracking-tight">
                      {member.name}
                    </h4>

                    <p className={`text-xs font-mono mt-2 ${isDark ? 'text-[#c7b5a3]' : 'text-[#5c4838]'}`}>
                      Matric No: <span className="font-bold">{member.matricNo}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className={`min-h-[calc(100dvh-4rem)] p-4 sm:p-6 lg:p-10 transition-colors ${
      isDark ? 'bg-[#0a0705] text-[#f7f2eb]' : 'bg-[#faf9f6] text-[#1c1611]'
    }`}>
      <div className="max-w-7xl mx-auto">
        {content}
      </div>
    </div>
  );
};
