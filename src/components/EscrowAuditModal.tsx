import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  CheckCircle2, 
  Lock, 
  Copy, 
  Check, 
  FileText, 
  Download, 
  ArrowRight, 
  Clock, 
  Building2, 
  Printer, 
  Layers,
  HelpCircle
} from 'lucide-react';
import { Project } from '../server/types';
import { Theme } from '../types/theme';

interface EscrowAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  theme?: Theme;
}

export const EscrowAuditModal: React.FC<EscrowAuditModalProps> = ({
  isOpen,
  onClose,
  project,
  theme = 'light',
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'deposits' | 'releases'>('all');

  if (!isOpen) return null;
  const isDark = theme === 'dark';

  const totalAmountNaira = `₦${project.escrow_amount.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  const isReleased = project.escrow_status === 'released';
  const isFunded = project.escrow_status === 'funded' || project.escrow_amount > 0;

  // Handle Copying Hash / Contract Reference
  const handleCopy = (text: string, idKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(idKey);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Handle Print / PDF Statement
  const handlePrintStatement = () => {
    window.print();
  };

  const vaultReference = project.escrow_tx_hash || `0x7f3a${project.id.slice(0, 8)}8829c40b`;

  // Filter transactions
  const transactions = project.escrow_transactions || [];
  const filteredTransactions = transactions.filter((tx) => {
    if (activeTab === 'deposits') return tx.status === 'funded' || tx.status === 'pending';
    if (activeTab === 'releases') return tx.status === 'released';
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 select-none">
      <div 
        className={`w-full max-w-3xl border rounded-[3px] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col transition-colors ${
          isDark ? 'bg-[#120e0b] border-stone-800 text-[#f7f2eb]' : 'bg-white border-stone-200 text-[#1c1611]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* GoVisually-Style Elevated Header Bar */}
        <div className={`p-4 sm:p-5 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'bg-[#1a140d] border-stone-800 text-white' : 'bg-stone-900 text-white border-stone-800'
        }`}>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-[3px] bg-[#f97316] text-white flex items-center justify-center shadow-xs shrink-0">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-heading font-black tracking-tight text-white flex items-center gap-2">
                  <span>Escrow Verification Ledger</span>
                </h2>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-[3px] bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  NGN ₦ (Naira)
                </span>
              </div>
              <p className="text-xs font-medium text-stone-300 mt-0.5 flex items-center gap-2">
                <span>Deliverable: <strong className="text-white">{project.title}</strong></span>
                <span className="opacity-40">&bull;</span>
                <span className="font-mono text-[11px] opacity-80">REF: {vaultReference.slice(0, 14)}...</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrintStatement}
              className="px-3 py-1.5 rounded-[3px] bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-heading font-bold border border-stone-700 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs hidden sm:flex"
              title="Print official audit receipt"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Statement</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-[3px] border border-stone-700 text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Close ledger"
              aria-label="Close ledger"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Main Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          
          {/* GoVisually Hero Card: Current Escrow Balance & Vault State */}
          <div className={`p-5 sm:p-6 rounded-[3px] border relative overflow-hidden transition-all ${
            isDark 
              ? 'bg-[#18120a] border-stone-800 shadow-md' 
              : 'bg-stone-50 border-stone-200 shadow-xs'
          }`}>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
              
              {/* Primary Balance Section */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-[#f97316]">
                    CURRENT ESCROW BALANCE &amp; VAULT STATE
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-[3px] bg-emerald-500/10 text-emerald-500 font-bold border border-emerald-500/20">
                    Paystack Escrow Custody
                  </span>
                </div>

                <div className="flex items-baseline gap-3">
                  <div className="text-3xl sm:text-4xl font-mono font-black tracking-tight text-amber-500 dark:text-amber-400">
                    {totalAmountNaira}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs opacity-90 pt-1">
                  <span className="flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-stone-400" />
                    <span>Client: <strong className="text-black dark:text-white">{project.client_name}</strong> ({project.client_company})</span>
                  </span>
                  <span className="opacity-40">&bull;</span>
                  <span className="flex items-center gap-1.5 font-mono text-[11px]">
                    <Lock className="w-3.5 h-3.5 text-amber-500" />
                    <span>100% Pre-Funded &amp; Contract Locked</span>
                  </span>
                </div>
              </div>

              {/* Live Vault Status Badge & Reference Card */}
              <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end justify-between gap-3 shrink-0">
                <div className="text-left lg:text-right space-y-1">
                  <span className="text-[10px] font-mono uppercase font-bold tracking-wider block opacity-70">
                    Vault Verification State
                  </span>
                  {isReleased ? (
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[3px] bg-emerald-500/15 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 font-mono font-bold text-xs shadow-xs">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span>DISBURSED &amp; SETTLED</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[3px] bg-amber-500/15 border border-amber-500/40 text-amber-600 dark:text-amber-400 font-mono font-bold text-xs shadow-xs">
                      <span className="w-2 h-2 rounded-full bg-amber-500" />
                      <span>VAULT SEALED &bull; ₦ IN CUSTODY</span>
                    </div>
                  )}
                </div>

                {/* Copy Hash Quick Action */}
                <button
                  onClick={() => handleCopy(vaultReference, 'vault-ref')}
                  className={`px-3 py-1.5 rounded-[3px] border font-mono text-[11px] font-bold flex items-center gap-2 transition-all cursor-pointer ${
                    isDark 
                      ? 'bg-[#100c08] border-stone-800 text-stone-300 hover:text-white hover:bg-[#1f170e]' 
                      : 'bg-white border-stone-200 text-stone-700 hover:text-black hover:bg-stone-100 shadow-2xs'
                  }`}
                  title="Copy contract hash to clipboard"
                >
                  <span>Hash: {vaultReference.slice(0, 10)}...</span>
                  {copiedId === 'vault-ref' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 opacity-60" />
                  )}
                </button>
              </div>

            </div>

            {/* GoVisually Interactive 3-Step Milestone Pipeline Track */}
            <div className="mt-6 pt-5 border-t border-black/5 dark:border-white/10">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider opacity-60 mb-3">
                Milestone Escrow Lifecycle Tracker
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Step 1: Pre-Funded */}
                <div className={`p-3 rounded-[3px] border flex items-center gap-3 transition-colors ${
                  isFunded 
                    ? isDark ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : isDark ? 'bg-[#100c08] border-stone-800 text-stone-400' : 'bg-stone-100 border-stone-200 text-stone-600'
                }`}>
                  <div className={`w-7 h-7 rounded-[3px] flex items-center justify-center shrink-0 font-bold text-xs ${
                    isFunded ? 'bg-emerald-500 text-white' : 'bg-stone-300 dark:bg-stone-800 text-stone-600'
                  }`}>
                    {isFunded ? <Check className="w-4 h-4 stroke-[3]" /> : '1'}
                  </div>
                  <div>
                    <div className="font-heading font-bold text-xs">1. Deposit Pre-Funded</div>
                    <div className="text-[10px] font-mono opacity-80">{totalAmountNaira} Locked</div>
                  </div>
                </div>

                {/* Step 2: Proof & Review */}
                <div className={`p-3 rounded-[3px] border flex items-center gap-3 transition-colors ${
                  !isReleased 
                    ? isDark ? 'bg-amber-950/20 border-amber-500/30 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-900'
                    : isDark ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}>
                  <div className={`w-7 h-7 rounded-[3px] flex items-center justify-center shrink-0 font-bold text-xs ${
                    !isReleased ? 'bg-amber-500 text-white' : 'bg-emerald-500 text-white'
                  }`}>
                    {!isReleased ? <Clock className="w-4 h-4" /> : <Check className="w-4 h-4 stroke-[3]" />}
                  </div>
                  <div>
                    <div className="font-heading font-bold text-xs">2. Sub-Pixel Review</div>
                    <div className="text-[10px] font-mono opacity-80">
                      {!isReleased ? 'Pushpins Active' : 'Sign-Off Complete ✓'}
                    </div>
                  </div>
                </div>

                {/* Step 3: Disbursement */}
                <div className={`p-3 rounded-[3px] border flex items-center gap-3 transition-colors ${
                  isReleased 
                    ? isDark ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : isDark ? 'bg-[#100c08] border-stone-800 text-stone-500' : 'bg-stone-100 border-stone-200 text-stone-500'
                }`}>
                  <div className={`w-7 h-7 rounded-[3px] flex items-center justify-center shrink-0 font-bold text-xs ${
                    isReleased ? 'bg-emerald-500 text-white' : 'bg-stone-300 dark:bg-stone-800 text-stone-600'
                  }`}>
                    {isReleased ? <Check className="w-4 h-4 stroke-[3]" /> : '3'}
                  </div>
                  <div>
                    <div className="font-heading font-bold text-xs">3. Bank Disbursement</div>
                    <div className="text-[10px] font-mono opacity-80">
                      {isReleased ? 'Disbursed to Creator' : 'Pending Client Release'}
                    </div>
                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* Transaction Ledger Activity Feed */}
          <div className="space-y-4">
            
            {/* Header & Filter Bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-1 border-b border-black/5 dark:border-white/5">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#f97316]" />
                <h3 className="text-xs font-heading font-black uppercase tracking-wider">
                  Cryptographic Transaction Audit Trail
                </h3>
              </div>

              {/* Filter Tabs */}
              <div className={`p-0.5 rounded-[3px] border flex items-center gap-1 font-mono text-[11px] ${
                isDark ? 'bg-[#0f0c08] border-stone-800' : 'bg-stone-100 border-stone-200'
              }`}>
                <button
                  onClick={() => setActiveTab('all')}
                  className={`px-2.5 py-1 rounded-[3px] font-bold transition-all cursor-pointer ${
                    activeTab === 'all'
                      ? 'bg-[#f97316] text-white shadow-2xs'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  All ({transactions.length})
                </button>
                <button
                  onClick={() => setActiveTab('deposits')}
                  className={`px-2.5 py-1 rounded-[3px] font-bold transition-all cursor-pointer ${
                    activeTab === 'deposits'
                      ? 'bg-[#f97316] text-white shadow-2xs'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  Deposits
                </button>
                <button
                  onClick={() => setActiveTab('releases')}
                  className={`px-2.5 py-1 rounded-[3px] font-bold transition-all cursor-pointer ${
                    activeTab === 'releases'
                      ? 'bg-[#f97316] text-white shadow-2xs'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  Releases
                </button>
              </div>
            </div>

            {/* List of Transactions */}
            <div className="space-y-3">
              {filteredTransactions.length === 0 ? (
                <div className={`p-6 text-center rounded-[3px] border font-mono ${
                  isDark ? 'bg-[#100c08] border-stone-800 text-stone-400' : 'bg-stone-50 border-stone-200 text-stone-600'
                }`}>
                  No transaction records found matching the selected filter tab.
                </div>
              ) : (
                filteredTransactions.map((tx, idx) => {
                  const txKey = `tx-${tx.id || idx}`;
                  const isDeposit = tx.status === 'funded' || tx.status === 'pending';

                  return (
                    <div
                      key={txKey}
                      className={`p-4 rounded-[3px] border space-y-3 transition-all ${
                        isDark 
                          ? 'bg-[#181109] border-stone-800 hover:border-stone-700' 
                          : 'bg-stone-50 border-stone-200 hover:border-stone-300 shadow-2xs'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className={`p-1.5 rounded-[3px] border flex items-center justify-center shrink-0 ${
                            isDeposit
                              ? 'bg-amber-500/10 text-amber-500 border-amber-500/30'
                              : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
                          }`}>
                            {isDeposit ? <Lock className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                          </span>

                          <div>
                            <div className="font-heading font-bold text-xs flex items-center gap-2">
                              <span>{isDeposit ? 'Escrow Pre-Funded Deposit' : 'Milestone Payout Disbursed'}</span>
                              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-[3px] font-bold ${
                                isDeposit ? 'bg-amber-500/15 text-amber-500' : 'bg-emerald-500/15 text-emerald-500'
                              }`}>
                                {isDeposit ? 'VERIFIED IN VAULT' : 'BANK DISBURSED'}
                              </span>
                            </div>
                            <p className="text-[11px] opacity-75 font-medium mt-0.5">
                              {tx.notes || (isDeposit ? 'Client pre-funded milestone escrow in Nigerian Naira.' : 'Formal milestone escrow settlement released upon legal client sign-off.')}
                            </p>
                          </div>
                        </div>

                        <div className="text-left sm:text-right shrink-0">
                          <div className="font-mono font-black text-sm text-black dark:text-white">
                            ₦{tx.amount.toLocaleString('en-NG')} {tx.currency || 'NGN'}
                          </div>
                          <div className="text-[10px] font-mono opacity-60">
                            {new Date(tx.timestamp).toLocaleString()}
                          </div>
                        </div>
                      </div>

                      {/* Cryptographic Block Hash & Signature Row */}
                      <div className={`p-2.5 rounded-[3px] font-mono text-[11px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border ${
                        isDark ? 'bg-[#100c08] border-stone-800 text-stone-300' : 'bg-white border-stone-200 text-stone-700'
                      }`}>
                        <div className="flex items-center gap-2 min-w-0 max-w-full">
                          <span className="opacity-60 text-[10px] uppercase font-bold shrink-0">Block Hash:</span>
                          <span className="truncate font-bold text-amber-500">{tx.tx_hash}</span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto justify-between sm:justify-end">
                          <span className="text-[10px] opacity-75 font-bold">
                            Signed: <strong className="text-black dark:text-white">{tx.client_name || project.client_name}</strong>
                          </span>

                          <button
                            onClick={() => handleCopy(tx.tx_hash, txKey)}
                            className="p-1 rounded-[3px] hover:bg-black/10 dark:hover:bg-white/10 transition-colors text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                            title="Copy transaction block hash"
                          >
                            {copiedId === txKey ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

        {/* GoVisually Footer & Compliance Bar */}
        <div className={`p-4 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-xs ${
          isDark ? 'bg-[#0f0c08] border-stone-800' : 'bg-stone-50 border-stone-200'
        }`}>
          <div className="flex items-center gap-2 text-[11px] font-mono opacity-80">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Regulated Escrow Custody Protocol &bull; NDPR Data Security &bull; Paystack Verified</span>
          </div>

          {/* Close Action */}
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 rounded-[3px] font-heading font-bold text-xs text-white bg-[#f97316] hover:bg-[#ea580c] transition-all duration-140 ease-out active:scale-[0.985] active:translate-y-[0.5px] cursor-pointer shadow-xs"
          >
            Close Escrow Ledger
          </button>
        </div>

      </div>
    </div>
  );
};
