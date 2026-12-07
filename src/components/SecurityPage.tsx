import React from 'react';
import { Shield, Check } from 'lucide-react';
import { Theme } from '../types/theme';

interface SecurityPageProps {
  theme: Theme;
  onGoToDashboard: () => void;
  onNewProject: () => void;
  embedded?: boolean;
}

export const SecurityPage: React.FC<SecurityPageProps> = ({
  theme,
  onGoToDashboard,
  onNewProject,
  embedded = false,
}) => {
  const isDark = theme === 'dark';

  const securityPillars = [
    {
      title: 'Cryptographic Encryption at Rest & In Transit',
      description: 'Every master asset (SVGs, brand manuals, font binaries, PNGs) uploaded to CanvrLab is encrypted using AES-256-GCM envelope encryption. All data transferred between client browsers, canvas nodes, and the API pipeline is encrypted via TLS 1.3 with Strict Transport Security (HSTS).',
      specs: [
        'Per-project rotated AES-256 encryption keys',
        'TLS 1.3 forward secrecy across all endpoints',
        'Direct S3-compatible encrypted bucket storage with zero public reads',
        'Authenticated asset download verification gates'
      ]
    },
    {
      title: 'Zero-Knowledge Tokenized Client Review Protocol',
      description: 'Clients access proofing workspaces via signed HMAC tokens containing bounded permissions (read-only draft stream, place annotation, sign approval). No passwords or persistent sessions are stored on client devices, preventing credential stuffing attacks.',
      specs: [
        'Time-bounded token expiration policies',
        'Scoped capability delegation (no administrative access)',
        'Tamper-proof HMAC verification signatures',
        'Instant token revocation controls from the designer dashboard'
      ]
    },
    {
      title: 'Milestone Escrow Vault Custody Architecture',
      description: 'Funds committed by clients are held in segregated banking escrow custody accounts. Milestone releases require digital cryptographic signatures and cannot be altered or siphoned prior to formal deliverable approval.',
      specs: [
        'Immutable append-only transaction ledger',
        'Automated Nigerian Naira (₦ NGN) commercial settlement',
        'Dual-confirmation dispute prevention protocol',
        'Audited timestamp hashes logged on every disbursement'
      ]
    },
    {
      title: 'Disaster Recovery & Multi-Region Backup Redundancy',
      description: 'The asset vault runs geo-distributed snapshot replication across redundant cloud availability zones. Point-in-time recovery ensures that vector revisions and pushpin coordinates are protected against infrastructure disruptions.',
      specs: [
        'Continuous automated snapshot backups every 6 hours',
        'Cross-region replica storage with 99.999999999% (11 9s) durability',
        'Immutable write-once-read-many (WORM) audit trail logs',
        'Simulated disaster recovery failover exercises executed quarterly'
      ]
    }
  ];

  const complianceBadges = [
    { name: 'NDPR Certified', detail: 'Nigeria Data Protection Regulation 2023 Compliant' },
    { name: 'ISO/IEC 27001', detail: 'Information Security Management Alignment' },
    { name: 'SOC 2 Type II', detail: 'Security, Confidentiality & Availability Standards' },
    { name: 'TLS 1.3 / SSL A+', detail: 'Qualys SSL Labs Benchmark Grade' },
  ];

  return (
    <div className={embedded ? '' : `min-h-[calc(100dvh-4rem)] p-4 sm:p-6 lg:p-10 transition-colors ${
      isDark ? 'bg-[#0a0705] text-[#f7f2eb]' : 'bg-[#faf9f6] text-[#1c1611]'
    }`}>
      <div className={embedded ? 'space-y-10 sm:space-y-12' : 'max-w-7xl mx-auto space-y-12 sm:space-y-16'}>
        
        {/* Header */}
        <section className="text-center max-w-3xl mx-auto space-y-4 pt-4 sm:pt-6">
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-heading font-black tracking-tight">
            Security Architecture &amp; <br />
            <span className="text-[#f97316]">Trust Framework</span>
          </h1>

          <p className={`text-sm sm:text-base font-medium max-w-xl mx-auto ${
            isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'
          }`}>
            How CanvrLab protects high-value vector brand assets, client review streams, and commercial escrow disbursements.
          </p>
        </section>

        {/* 4 Pillars of Security */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          {securityPillars.map((pillar, idx) => {
            return (
              <div
                key={idx}
                className={`p-6 sm:p-8 rounded-3xl border flex flex-col justify-between transition-all ${
                  isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200 shadow-xs'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-[#f97316]">
                      0{idx + 1}
                    </span>
                  </div>

                  <h3 className="text-xl font-heading font-black">
                    {pillar.title}
                  </h3>

                  <p className={`text-xs sm:text-sm font-medium leading-relaxed ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
                    {pillar.description}
                  </p>

                  <div className="pt-2 space-y-2 border-t border-black/5 dark:border-white/5">
                    {pillar.specs.map((spec, sIdx) => (
                      <div key={sIdx} className="flex items-start gap-2 text-xs font-medium">
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="opacity-90">{spec}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Regulatory & Compliance Badges Strip */}
        <section className={`p-6 sm:p-10 rounded-3xl border space-y-6 ${
          isDark ? 'bg-[#140f0a] border-stone-800' : 'bg-white border-stone-200 shadow-sm'
        }`}>
          <div className="text-center max-w-xl mx-auto space-y-1">
            <h2 className="text-xl sm:text-2xl font-heading font-black">
              Data Privacy &amp; Regulatory Alignment
            </h2>
            <p className={`text-xs sm:text-sm font-medium ${isDark ? 'text-stone-300' : 'text-stone-600'}`}>
              Built to comply with Nigerian and international data protection mandates.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
            {complianceBadges.map((badge, idx) => (
              <div 
                key={idx}
                className={`p-4 rounded-2xl border text-center space-y-1 ${
                  isDark ? 'bg-[#18120c] border-stone-800' : 'bg-stone-50 border-stone-200'
                }`}
              >
                <div className="font-heading font-black text-sm text-[#f97316]">
                  {badge.name}
                </div>
                <div className="text-[11px] font-medium opacity-70">
                  {badge.detail}
                </div>
              </div>
            ))}
          </div>
        </section>

      </div>
    </div>
  );
};
