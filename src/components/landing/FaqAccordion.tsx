import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Theme } from '../../types/theme';
import { ScrollReveal } from './ScrollReveal';

interface FaqAccordionProps {
  theme: Theme;
}

export const FaqAccordion: React.FC<FaqAccordionProps> = ({ theme }) => {
  const isDark = theme === 'dark';
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      question: 'How does client guest access work without requiring client accounts or logins?',
      answer: 'CanvrLab generates a unique HMAC-signed guest token (e.g. pm_sec_...) tied specifically to each project deliverable. When clients open their link on desktop, tablet, or mobile WhatsApp, they are immediately authenticated to view, leave pushpins, and sign approvals without having to set passwords or download third-party software.'
    },
    {
      question: 'How does the Milestone Escrow (₦ NGN) custody engine protect both parties?',
      answer: 'At project kickoff, agreed milestone funds are locked securely into milestone escrow custody. Designers gain certainty that funds are guaranteed and reserved before committing design hours. Clients gain certainty that funds are only released to the designer once they formally approve the deliverable and verify that all coordinate pushpins are resolved.'
    },
    {
      question: 'How does the Encrypted Master Vault secure unapproved raw assets?',
      answer: 'Designers upload production-grade CMYK SVGs, 300 DPI PNGs, and font kits into our encrypted Master Vault. The client proofing stream applies a non-destructive watermark pattern over the canvas. Original high-resolution master asset downloads remain cryptographically locked until formal client sign-off is logged in the escrow ledger.'
    },
    {
      question: 'What file formats, maximum resolutions, and version depths are supported?',
      answer: 'CanvrLab natively renders SVGs, PNGs, JPEGs, WebPs, EPS exports, and multi-layer comps up to 500MB per file with support for resolutions beyond 8K (8192×8192px). Every project includes linear immutable version histories (v1.0, v2.0, v3.0...) with split curtains and opacity difference heatmaps.'
    },
    {
      question: 'Where is my data stored and what encryption standards are enforced?',
      answer: 'All master files and database entities are encrypted at rest using AES-256-GCM and in transit via TLS 1.3. We maintain multi-region encrypted cloud backups with daily replication, complying with NDPR (Nigeria Data Protection Regulation) and global security guidelines.'
    },
    {
      question: 'Which payment methods and currencies are supported for escrow funding?',
      answer: 'We support Nigerian Naira (₦ NGN) bank transfers, Paystack, Flutterwave, USSD, and debit/credit cards. Escrow releases disburse directly to verified Nigerian commercial bank accounts with zero settlement delays upon sign-off.'
    }
  ];

  return (
    <section className="space-y-6 sm:space-y-8 py-8">
      {/* Header */}
      <ScrollReveal animation="fade-up" delay={0} duration={200} className="max-w-2xl space-y-2">
        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#f97316]">
          FREQUENTLY ASKED QUESTIONS
        </div>
        <h2 className="text-2xl sm:text-4xl font-heading font-black tracking-tight">
          Everything You Need to Know About CanvrLab
        </h2>
        <p className={`text-xs sm:text-sm font-medium ${isDark ? 'text-[#c7b5a3]' : 'text-[#475569]'}`}>
          Technical answers regarding asset security, guest tokens, escrow custody, and data retention.
        </p>
      </ScrollReveal>

      {/* Accordion List */}
      <div className="space-y-3 max-w-4xl">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;

          return (
            <ScrollReveal
              key={idx}
              animation="fade-up"
              delay={0}
              duration={200}
              className={`rounded-2xl border transition-all duration-150 overflow-hidden ${
                isOpen
                  ? isDark 
                    ? 'bg-[#18120c] border-[#f97316]/50 shadow-md' 
                    : 'bg-white border-[#f97316]/40 shadow-sm'
                  : isDark 
                    ? 'bg-[#140f0a] border-stone-800 hover:border-stone-700' 
                    : 'bg-white border-stone-200 hover:border-stone-300'
              }`}
            >
              <button
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 font-heading font-black text-sm sm:text-base cursor-pointer"
              >
                <span>{faq.question}</span>
                <span className="text-[#f97316] shrink-0">
                  {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5 opacity-70" />}
                </span>
              </button>

              {isOpen && (
                <div className={`px-5 sm:px-6 pb-6 text-xs sm:text-sm font-normal leading-relaxed border-t pt-3 ${
                  isDark ? 'border-stone-800/80 text-stone-300' : 'border-stone-100 text-stone-600'
                }`}>
                  {faq.answer}
                </div>
              )}
            </ScrollReveal>
          );
        })}
      </div>
    </section>
  );
};
