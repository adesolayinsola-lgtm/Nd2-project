import React from 'react';
import { ArrowRight, CheckCircle2, Clock, Lock, AlertTriangle } from 'lucide-react';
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
  const [customFeeInput, setCustomFeeInput] = React.useState(String(project.escrow_amount ?? 0));

  React.useEffect(() => {
    setCustomFeeInput(String(project.escrow_amount ?? 0));
  }, [project.escrow_amount]);

  // Format Nigerian Naira ₦
  const amountFormatted = `₦${Number(project.escrow_amount || 0).toLocaleString('en-NG', {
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
    <div className={`rounded-lg p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border transition-colors ${
      isDark
        ? 'bg-[#140f0a] border-stone-800 text-[#f7f2eb]'
        : 'bg-[#ffffff] border-stone-200 text-[#1c1611]'
    }`}>
      {/* Left: Clean Unboxed Escrow Status & Metadata */}
      <div className="flex items-start gap-3 min-w-0">
        <div className={`mt-0.5 p-2 rounded-md border shrink-0 flex items-center justify-center ${
          isDark
            ? 'bg-[#1c140d] border-stone-800'
            : 'bg-stone-100 border-stone-300'
        }`}>
          {project.escrow_status === 'released' ? (
            <CheckCircle2 className={`w-4 h-4 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`} />
          ) : project.escrow_status === 'funded' ? (
            <Lock className={`w-4 h-4 ${isDark ? 'text-amber-400' : 'text-amber-800'}`} />
          ) : project.escrow_status === 'disputed' ? (
            <AlertTriangle className={`w-4 h-4 ${isDark ? 'text-rose-400' : 'text-rose-700'}`} />
          ) : (
            <Clock className={`w-4 h-4 ${isDark ? 'text-stone-400' : 'text-stone-700'}`} />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            <span className={`font-heading font-bold ${
              isDark ? 'text-white' : 'text-stone-950'
            }`}>
              Milestone Escrow Vault
            </span>
            <span className="opacity-50" aria-hidden="true">&middot;</span>
            <span className={`font-mono font-semibold text-[11px] ${
              project.escrow_status === 'released'
                ? isDark ? 'text-emerald-400' : 'text-emerald-800'
                : project.escrow_status === 'funded'
                ? isDark ? 'text-amber-400' : 'text-amber-800'
                : project.escrow_status === 'disputed'
                ? isDark ? 'text-rose-400' : 'text-rose-800'
                : isDark ? 'text-stone-300' : 'text-stone-700'
            }`}>
              {statusInfo.badge}
            </span>
          </div>

          <p className={`text-xs mt-1 font-normal leading-relaxed ${
            isDark ? 'text-[#c7b5a3]' : 'text-stone-700'
          }`}>
            {statusInfo.description}
          </p>
        </div>
      </div>

      {/* Right: Milestone Naira Value & Escrow Ledger Action */}
      <div className={`flex items-center gap-4 w-full md:w-auto justify-between md:justify-end pt-2 md:pt-0 border-t md:border-t-0 ${
        isDark ? 'border-stone-800' : 'border-stone-300'
      }`}>
        {/* Naira Value Counter */}
        <div className="text-left md:text-right relative shrink-0">
          <div className="flex items-center gap-2 justify-start md:justify-end">
            <span className={`text-[11px] font-heading font-semibold block ${
              isDark ? 'text-stone-300' : 'text-stone-700'
            }`}>
              Milestone Escrow Target
            </span>
            {onUpdateCustomEscrow && project.escrow_status !== 'released' && (
              <button
                type="button"
                onClick={() => setIsEditingFee(!isEditingFee)}
                className={`text-[11px] font-mono font-semibold hover:underline cursor-pointer ${
                  isDark ? 'text-[#fb923c]' : 'text-[#c2410c]'
                }`}
                title="Change custom escrow fee amount"
              >
                {isEditingFee ? 'Close' : 'Edit fee'}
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
                className={`w-28 px-2 py-0.5 rounded-md text-xs font-mono tabular-nums font-bold border focus:outline-none focus:ring-1 focus:ring-[#f97316] ${
                  isDark ? 'bg-[#0f0c08] border-stone-700 text-white' : 'bg-white border-stone-300 text-stone-900'
                }`}
                placeholder="Custom Fee"
              />
              <button
                type="submit"
                className="px-2.5 py-0.5 rounded-md text-[11px] font-heading font-semibold bg-[#f97316] text-white hover:bg-[#ea580c] cursor-pointer"
              >
                Save
              </button>
            </form>
          ) : (
            <div className={`text-lg sm:text-xl font-bold font-mono tabular-nums tracking-tight ${
              isDark ? 'text-white' : 'text-stone-900'
            }`}>
              {amountFormatted}
            </div>
          )}
        </div>

        {/* Escrow Ledger Action */}
        <button
          onClick={onOpenAudit}
          className="px-4 py-2 rounded-md text-xs font-semibold flex items-center gap-2.5 transition-colors bg-[#f97316] hover:bg-[#ea580c] text-white cursor-pointer whitespace-nowrap shrink-0"
          title="Inspect milestone escrow audit ledger"
        >
          <LedgerIcon className="w-4 h-4 text-white shrink-0" />
          <div className="text-left leading-tight">
            <span className="block font-heading text-xs font-bold text-white">
              Escrow Ledger
            </span>
            <span className="text-[10px] font-mono tabular-nums text-white/90">
              {(() => {
                const count = Array.isArray(project.escrow_transactions) ? project.escrow_transactions.length : 0;
                return `${count} Verified Record${count === 1 ? '' : 's'}`;
              })()}
            </span>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-white shrink-0" />
        </button>
      </div>
    </div>
  );
};
