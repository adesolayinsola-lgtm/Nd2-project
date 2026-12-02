import React, { useState } from 'react';
import { X, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { Project, User, Asset } from '../server/types';
import { Theme } from '../types/theme';

interface ClientApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  clientUser?: User | null;
  theme?: Theme;
  onConfirmApproval: (
    signature: string,
    notes: string,
    reviewerDetails?: {
      client_company?: string;
      client_name?: string;
      custom_escrow_amount?: number;
    }
  ) => void;
}

export const ClientApprovalModal: React.FC<ClientApprovalModalProps> = ({
  isOpen,
  onClose,
  project,
  clientUser,
  theme = 'light',
  onConfirmApproval,
}) => {
  const [signature, setSignature] = useState(clientUser?.name || '');
  const [approvalNotes, setApprovalNotes] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Review-time optional client company and details
  const [reviewClientCompany, setReviewClientCompany] = useState(
    project.client_company || clientUser?.company || ''
  );
  const [customEscrowFee, setCustomEscrowFee] = useState<string>(
    project.escrow_amount ? String(project.escrow_amount) : '500000'
  );
  const [isAdjustingFee, setIsAdjustingFee] = useState(false);

  // Sync signature when clientUser changes
  React.useEffect(() => {
    if (clientUser) {
      setSignature(clientUser.name || '');
      if (!reviewClientCompany) {
        setReviewClientCompany(project.client_company || clientUser.company || '');
      }
    }
  }, [clientUser, project]);

  if (!isOpen) return null;
  const isDark = theme === 'dark';

  const activeAsset: Asset | undefined = (project.assets || []).find((a) => a.is_active) || (project.assets || [])[0];
  const openPins = activeAsset && Array.isArray(activeAsset.annotations) ? activeAsset.annotations.filter((p) => !p.is_resolved) : [];

  const effectiveEscrowAmount = parseFloat(customEscrowFee) || project.escrow_amount || 0;

  // Formatted Nigerian Naira ₦
  const formattedAmount = `₦${effectiveEscrowAmount.toLocaleString('en-NG', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!signature.trim() || !agreedToTerms) return;
    onConfirmApproval(signature.trim(), approvalNotes.trim(), {
      client_company: reviewClientCompany.trim(),
      client_name: signature.trim(),
      custom_escrow_amount: effectiveEscrowAmount,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className={`w-full max-w-lg border rounded-3xl shadow-2xl overflow-hidden transition-colors ${
          isDark ? 'bg-[#140f0a] border-stone-800 text-[#f7f2eb]' : 'bg-[#ffffff] border-stone-200 text-[#1c1611]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gray-Brown Header */}
        <div className="p-6 bg-[#3e3832] text-[#f7f5f2] border-b border-[#2d2722] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-heading font-black flex items-center gap-2 text-white">
                <span>Formal Sign-Off &amp; Escrow Release</span>
                {activeAsset && (
                  <span className="text-xs bg-black/25 text-amber-300 font-mono font-bold px-2 py-0.5 rounded-lg border border-white/20">
                    {activeAsset.version_label}
                  </span>
                )}
              </h2>
              <p className="text-xs mt-0.5 font-medium text-[#d6cec5]">
                Release Escrow for <strong className="text-white">{project.title}</strong>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg border border-[#5d544b] text-stone-300 hover:text-white transition-colors cursor-pointer"
            title="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Warning if open pins remain */}
        {openPins.length > 0 && (
          <div className="mx-6 mt-5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span className="font-sans text-xs">
              There are still <strong>{openPins.length} open feedback pins</strong> on this draft. Approving now confirms full satisfaction to disburse escrow funds.
            </span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {/* Escrow Release Card (Nigerian Naira ₦) */}
          <div className={`p-4 rounded-2xl border space-y-2.5 text-xs ${
            isDark ? 'bg-[#181109] border-stone-800' : 'bg-stone-50 border-stone-200 shadow-xs'
          }`}>
            <div className="flex justify-between items-center opacity-85">
              <span className="font-heading font-bold">Escrow Funds to Disburse (Nigeria):</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-black text-base text-amber-500 font-heading">{formattedAmount}</span>
                <button
                  type="button"
                  onClick={() => setIsAdjustingFee(!isAdjustingFee)}
                  className="px-2 py-0.5 rounded text-[10px] font-mono text-[#f97316] hover:bg-orange-500/10 border border-[#f97316]/30 cursor-pointer"
                >
                  {isAdjustingFee ? 'Done' : 'Custom Fee'}
                </button>
              </div>
            </div>

            {/* Optional Custom Fee Editor */}
            {isAdjustingFee && (
              <div className="pt-2 border-t border-black/10 dark:border-white/10 space-y-2 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium opacity-80">Custom Escrow Fee Amount:</span>
                  <span className="text-[10px] text-amber-500 font-mono">Custom amount allowed</span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-2 font-mono font-bold text-xs opacity-70">
                    ₦ NGN
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={customEscrowFee}
                    onChange={(e) => setCustomEscrowFee(e.target.value)}
                    placeholder="Enter custom escrow fee"
                    className={`w-full pl-18 pr-3 py-1.5 rounded-xl text-xs font-mono font-bold border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                      isDark ? 'bg-[#0e0b08] border-stone-700 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
                    }`}
                  />
                </div>
                {/* Quick Presets */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {['100000', '250000', '500000', '1000000'].map((pVal) => (
                    <button
                      key={pVal}
                      type="button"
                      onClick={() => setCustomEscrowFee(pVal)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                        customEscrowFee === pVal
                          ? 'bg-[#f97316] text-white border-[#f97316]'
                          : 'border-stone-300 dark:border-stone-700 opacity-70 hover:opacity-100'
                      }`}
                    >
                      ₦{(Number(pVal) / 1000).toFixed(0)}k
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-between items-center opacity-85">
              <span className="font-medium">Beneficiary Designer:</span>
              <span className="font-bold">{project.designer_id === 'usr_designer_1' ? 'Otuyelu Adeyiyinsola' : 'Ola Faustina'} (Design Studio)</span>
            </div>
            <div className="flex justify-between items-center opacity-85">
              <span className="font-medium">Production Deliverable:</span>
              <span className="text-emerald-500 font-bold text-xs">
                Unseals Master Vault
              </span>
            </div>
          </div>

          {/* Client Company & Organization (Optional - filled by client on review) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-heading font-bold opacity-80">
                  Client Company / Organization
                </label>
                <span className="text-[10px] text-stone-400 font-mono">(Optional)</span>
              </div>
              <input
                type="text"
                value={reviewClientCompany}
                onChange={(e) => setReviewClientCompany(e.target.value)}
                placeholder="e.g. Faustina Studio / Okoro Ventures"
                className={`w-full px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                  isDark ? 'bg-[#0e0b08] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
                }`}
              />
            </div>

            {/* Legal Digital Signature */}
            <div>
              <label className="block text-xs font-heading font-bold mb-1 opacity-80">
                <span>Legal Digital Signature</span> <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                placeholder="e.g. Tunde Ednut"
                className={`w-full px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                  isDark ? 'bg-[#0e0b08] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
                }`}
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-heading font-bold mb-1 opacity-80">
              Sign-Off Notes / Production Authorization
            </label>
            <textarea
              rows={2}
              value={approvalNotes}
              onChange={(e) => setApprovalNotes(e.target.value)}
              placeholder="e.g. Approved for final production release. All letterforms calibrated."
              className={`w-full px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                isDark ? 'bg-[#0e0b08] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
              }`}
            />
          </div>

          {/* Terms Checkbox */}
          <div className="pt-2">
            <label className="flex items-start gap-2.5 text-xs cursor-pointer select-none">
              <input
                type="checkbox"
                required
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-0.5 rounded accent-[#f97316]"
              />
              <span className="opacity-85 leading-relaxed text-[11px] font-medium">
                I verify that I have thoroughly proofed all visual assets, vector coordinates, and clearspace specs, and authorize the simulated escrow release of <strong>{formattedAmount}</strong> to the designer.
              </span>
            </label>
          </div>

          {/* Submit Action: Warm Orange Button */}
          <div className="pt-3 border-t border-stone-200 dark:border-stone-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-heading font-bold opacity-80 hover:opacity-100 flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Cancel</span>
            </button>

            <button
              type="submit"
              disabled={!agreedToTerms || !signature.trim()}
              className="px-5 py-2.5 rounded-2xl bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-50 text-white font-heading font-bold text-xs shadow-md transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Confirm &amp; Disburse ₦ Escrow &rarr;</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
