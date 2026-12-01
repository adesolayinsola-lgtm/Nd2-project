import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Project, EscrowStatus } from '../server/types';
import { LedgerIcon } from './AppIcons';

interface MilestoneEscrowBarProps {
  project: Project;
  onOpenAudit: () => void;
  isGuestMode?: boolean;
  theme?: 'light' | 'dark';
  onUpdateCustomEscrow?: (newAmount: number) => void;
}

export const MilestoneEscrowBar: React.FC<MilestoneEscrowBarProps> = ({
  project,
  onOpenAudit,
  theme = 'light',
  onUpdateCustomEscrow,
}) => {
  const isDark = theme === 'dark';
  const [isEditingFee, setIsEditingFee] = React.useState(false);
  const [customFeeInput, setCustomFeeInput] = React.useState(String(project.escrow_amount));

  React.useEffect(() => {
    setCustomFeeInput(String(project.escrow_amount));
  }, [project.escrow_amount]);

  // Format Nigerian Naira ₦
  const amountFormatted = `₦${project.escrow_amount.toLocaleString('en-NG', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;

  const handleSaveCustomFee = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(customFeeInput);
    if (!isNaN(val) && val >= 0 && onUpdateCustomEscrow) {
      onUpdateCustomEscrow(val);
      setIsEditingFee(false);
    }
  };

  const getStatusDisplay = (status: EscrowStatus) => {
    switch (status) {
      case 'released':
        return {
          tag: 'Released',
          badge: 'Vault Disbursed to Creator',
          dot: 'bg-emerald-500',
          textColor: 'text-emerald-400',
          description: 'Milestone payout disbursed to creator bank account upon verified client sign-off.',
        };
      case 'funded':
        return {
          tag: 'Locked',
          badge: 'Funds Locked in Escrow Custody',
          dot: 'bg-amber-500',
          textColor: 'text-amber-400',
          description: 'Nigerian Naira secured in cryptographic custody. Disbursed upon verified client approval.',
        };
      case 'disputed':
        return {
          tag: 'Disputed',
          badge: 'Mediation Review Active',
          dot: 'bg-rose-500',
          textColor: 'text-rose-400',
          description: 'Escrow release held pending revision agreement between parties.',
        };
      default:
        return {
          tag: 'Pending',
          badge: 'Milestone Deposit Pending',
          dot: 'bg-stone-400',
          textColor: 'text-stone-400',
          description: 'Awaiting client milestone escrow deposit into custody vault.',
        };
    }
  };

  const statusInfo = getStatusDisplay(project.escrow_status);

  return (
    <div className={`rounded-2xl p-3.5 sm:p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border transition-all shadow-xs ${
      isDark
        ? 'bg-[#140f0a] border-stone-800 text-[#f7f2eb]'
        : 'bg-[#ffffff] border-stone-200 text-[#1c1611]'
    }`}>
      {/* Left: Escrow State with Custody Badge */}
      <div className="flex items-center gap-3.5">
        
        {/* Custom Escrow Text Tag */}
        <div className={`px-2.5 py-2 rounded-xl flex items-center justify-center shrink-0 border font-mono font-bold text-xs ${
          isDark
            ? 'bg-[#1e1710] border-stone-700 text-amber-300'
            : 'bg-stone-100 border-stone-200 text-stone-800'
        }`}>
          {statusInfo.tag}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[11px] font-black uppercase tracking-wider font-mono ${
              isDark ? 'text-stone-300' : 'text-stone-700'
            }`}>
              Milestone Escrow Vault
            </span>

            {/* Status Pill */}
            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 shadow-xs ${
              isDark
                ? 'bg-[#1b1208] border-stone-700 text-stone-200'
                : 'bg-stone-50 border-stone-200 text-stone-700'
            }`}>
              <span className={`w-2 h-2 rounded-full ${statusInfo.dot}`} />
              <span className="font-heading tracking-tight">{statusInfo.badge}</span>
            </span>
          </div>

          <p className={`text-xs mt-1 font-medium ${
            isDark ? 'text-[#c7b5a3]' : 'text-[#57534e]'
          }`}>
            {statusInfo.description}
          </p>
        </div>
      </div>

      {/* Right: Milestone Naira Value & Escrow Ledger Action */}
      <div className={`flex items-center gap-4 w-full md:w-auto justify-between md:justify-end pt-2 md:pt-0 border-t md:border-t-0 ${
        isDark ? 'border-stone-800' : 'border-stone-200'
      }`}>
        {/* Naira Value Counter */}
        <div className="text-left md:text-right relative">
          <div className="flex items-center gap-1.5 justify-start md:justify-end">
            <span className={`text-[10px] uppercase tracking-wider font-bold block ${
              isDark ? 'text-stone-400' : 'text-stone-500'
            }`}>
              Vault Milestone Target
            </span>
            {onUpdateCustomEscrow && project.escrow_status !== 'released' && (
              <button
                type="button"
                onClick={() => setIsEditingFee(!isEditingFee)}
                className="text-[10px] font-mono text-[#f97316] hover:underline cursor-pointer"
                title="Change custom escrow fee amount"
              >
                {isEditingFee ? '[Close]' : '[Edit Fee]'}
              </button>
            )}
          </div>
          
          {isEditingFee ? (
            <form onSubmit={handleSaveCustomFee} className="flex items-center gap-1 mt-1">
              <span className="font-mono text-xs font-bold">₦</span>
              <input
                type="number"
                min="0"
                step="any"
                value={customFeeInput}
                onChange={(e) => setCustomFeeInput(e.target.value)}
                className={`w-28 px-2 py-0.5 rounded text-xs font-mono font-bold border focus:outline-none focus:ring-1 focus:ring-[#f97316] ${
                  isDark ? 'bg-[#0f0c08] border-stone-700 text-white' : 'bg-white border-stone-300 text-stone-900'
                }`}
                placeholder="Custom Fee"
              />
              <button
                type="submit"
                className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#f97316] text-white hover:bg-[#ea580c]"
              >
                Save
              </button>
            </form>
          ) : (
            <div className={`text-lg sm:text-xl font-black font-mono tracking-tight ${
              isDark ? 'text-white' : 'text-stone-900'
            }`}>
              {amountFormatted}
            </div>
          )}
        </div>

        {/* Escrow Ledger Action: Warm Orange Button */}
        <button
          onClick={onOpenAudit}
          className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-xs active:scale-95 bg-[#f97316] hover:bg-[#ea580c] text-white cursor-pointer"
          title="Inspect milestone escrow audit ledger"
        >
          <LedgerIcon className="w-4 h-4 text-white shrink-0" />
          <div className="text-left leading-tight">
            <span className="block font-heading text-[11px] uppercase tracking-wider text-white">
              Escrow Ledger
            </span>
            <span className="text-[10px] font-mono text-white/90">
              {project.escrow_transactions.length} Verified Block{project.escrow_transactions.length === 1 ? '' : 's'}
            </span>
          </div>
          <ArrowRight className="w-3.5 h-3.5 ml-0.5 text-white shrink-0" />
        </button>
      </div>
    </div>
  );
};
