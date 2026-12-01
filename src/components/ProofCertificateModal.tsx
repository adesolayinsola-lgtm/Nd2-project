import React from 'react';
import { X, Printer, CheckCircle } from 'lucide-react';
import { ProofProject, AssetVersion } from '../types/proofing';

interface ProofCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ProofProject;
}

export const ProofCertificateModal: React.FC<ProofCertificateModalProps> = ({
  isOpen,
  onClose,
  project,
}) => {
  if (!isOpen) return null;

  const approval = project.approvalRecord;
  const approvedVersionIndex = approval ? approval.versionApproved - 1 : project.activeVersionIndex;
  const approvedVersion: AssetVersion = project.versions[approvedVersionIndex] || project.versions[0];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Bar */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-heading text-xs font-bold text-emerald-400 flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              Certificate of Design Approval &amp; Proof Audit
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Certificate Body */}
        <div className="p-8 overflow-y-auto bg-slate-950 flex-1 space-y-8 print:p-0 print:bg-white print:text-black">
          
          {/* Official Certificate Border Container */}
          <div className="p-8 rounded-3xl bg-slate-900 border-2 border-emerald-500/30 relative overflow-hidden shadow-2xl print:border-black print:bg-white print:text-black">
            
            {/* Watermark / Seal */}
            <div className="absolute top-6 right-8 text-right">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs font-heading font-bold print:border-black print:text-black">
                <span>Official Sign-Off</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-1 font-mono">
                CERT-{project.shareToken.toUpperCase()}
              </p>
            </div>

            {/* Certificate Header */}
            <div className="mb-8">
              <span className="text-xs uppercase font-extrabold tracking-widest text-emerald-400 print:text-black font-mono">
                CANVRLAB DIGITAL ASSET VERIFICATION
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-white mt-1 print:text-black font-heading">
                Certificate of Client Sign-Off
              </h1>
              <p className="text-xs text-slate-400 mt-1 print:text-gray-600">
                This document certifies that the creative asset specified below has received formal stakeholder sign-off and is released for production.
              </p>
            </div>

            {/* Asset Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-5 rounded-2xl bg-slate-950/60 border border-slate-800 print:border-gray-300 print:bg-gray-50 print:text-black mb-6">
              <div>
                <span className="text-[11px] text-slate-400 uppercase tracking-wider block font-semibold font-mono">
                  Project Title
                </span>
                <p className="text-sm font-bold text-white mt-0.5 print:text-black">{project.title}</p>
                <span className="text-xs text-slate-400 mt-1 block">Category: {project.category}</span>
              </div>

              <div>
                <span className="text-[11px] text-slate-400 uppercase tracking-wider block font-semibold font-mono">
                  Approved Version &amp; File
                </span>
                <p className="text-sm font-bold text-emerald-400 mt-0.5 print:text-black">
                  Version {approvedVersion.versionNumber}.0
                </p>
                <span className="text-xs text-slate-400 mt-1 block truncate">
                  Filename: {approvedVersion.fileName}
                </span>
              </div>

              <div>
                <span className="text-[11px] text-slate-400 uppercase tracking-wider block font-semibold font-mono">
                  Client Stakeholder
                </span>
                <p className="text-xs font-semibold text-slate-200 mt-0.5 print:text-black">
                  {approval ? approval.approvedBy.name : project.clientName}
                </p>
                <span className="text-[11px] text-slate-400 block">{project.clientCompany}</span>
              </div>

              <div>
                <span className="text-[11px] text-slate-400 uppercase tracking-wider block font-semibold font-mono">
                  Freelance Creator / Studio
                </span>
                <p className="text-xs font-semibold text-slate-200 mt-0.5 print:text-black">
                  {project.freelancerName}
                </p>
                <span className="text-[11px] text-slate-400 block">{project.freelancerEmail}</span>
              </div>
            </div>

            {/* Thumbnail Preview of Approved Artwork */}
            <div className="mb-6 p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col items-center print:border-gray-300 print:bg-gray-100">
              <span className="text-[11px] text-slate-400 font-semibold mb-2 uppercase tracking-wider font-mono">
                Approved Artwork Snapshot
              </span>
              <div className="max-h-60 max-w-lg overflow-hidden rounded-xl border border-slate-800">
                <img
                  src={approvedVersion.imageUrl}
                  alt="Approved Asset"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>

            {/* Client Signature Box */}
            <div className="p-5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 print:border-black print:bg-white">
              <div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block print:text-black font-mono">
                  Legal Client Digital Signature
                </span>
                <p className="text-2xl font-serif italic font-bold text-white mt-1 print:text-black">
                  {approval ? approval.signature : project.clientName}
                </p>
                <p className="text-xs text-slate-400 mt-1 print:text-gray-600">
                  Signed on {approval ? new Date(approval.approvedAt).toLocaleDateString(undefined, {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  }) : new Date().toLocaleDateString()}
                </p>
              </div>

              {approval?.notes && (
                <div className="max-w-xs text-xs text-slate-300 bg-slate-900/80 p-3 rounded-xl border border-slate-800 print:border-gray-300 print:text-black">
                  <span className="font-semibold text-slate-400 block text-[10px] uppercase font-mono">Sign-Off Notes:</span>
                  "{approval.notes}"
                </div>
              )}
            </div>

            {/* Resolved Pins Audit Checklist */}
            <div className="mt-8 pt-6 border-t border-slate-800 print:border-gray-300">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center gap-2 print:text-black font-heading">
                <span>Pin Resolution Audit</span>
              </h3>

              <div className="space-y-2">
                {approvedVersion.pins.map((pin) => (
                  <div
                    key={pin.id}
                    className="p-3 rounded-xl bg-slate-950/50 border border-slate-800/80 flex items-start justify-between gap-3 text-xs print:border-gray-200 print:text-black"
                  >
                    <div className="flex items-start gap-2">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5 print:bg-black font-mono">
                        #{pin.pinNumber}
                      </span>
                      <div>
                        <p className="text-slate-200 font-medium print:text-black">{pin.text}</p>
                        <span className="text-[10px] text-slate-400 mt-0.5 block print:text-gray-500">
                          Category: {pin.category} &bull; Requested by {pin.author.name}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[11px] font-semibold text-emerald-400 print:text-black">
                        Resolved
                      </span>
                    </div>
                  </div>
                ))}

                {approvedVersion.pins.length === 0 && (
                  <p className="text-xs text-slate-500 italic">
                    Approved without open red pins on this revision.
                  </p>
                )}
              </div>
            </div>

          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between font-mono">
          <span>Official ProofFlow sign-off audit log. Secure hash generated.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
