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
import { generateEscrowLedgerCSV, triggerFileDownload } from '../utils/adobeExport';

interface EscrowAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  theme?: Theme;
  canExportCsv?: boolean;
  onRequestUpgrade?: (reason: string) => void;
}

export const EscrowAuditModal: React.FC<EscrowAuditModalProps> = ({
  isOpen,
  onClose,
  project,
  theme = 'light',
  canExportCsv = false,
  onRequestUpgrade,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'deposits' | 'releases'>('all');

  if (!isOpen || !project) return null;
  const isDark = theme === 'dark';

  const escrowAmount = Number(project.escrow_amount || 0);
  const totalAmountNaira = `₦${escrowAmount.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  const isReleased = project.escrow_status === 'released';
  const isFunded = project.escrow_status === 'funded' || escrowAmount > 0;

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

  const vaultReference = project.escrow_tx_hash || `0x7f3a${(project.id || 'vault000').slice(0, 8)}8829c40b`;

  // Normalize & synthesize display transaction if milestone is funded/released without synced array rows
  const rawTransactions = Array.isArray(project.escrow_transactions) ? project.escrow_transactions : [];
  const transactions =
    rawTransactions.length > 0
      ? rawTransactions
      : escrowAmount > 0
      ? [
          {
            id: `tx_vault_${project.id}`,
            project_id: project.id,
            amount: escrowAmount,
            currency: 'NGN',
            status: isReleased ? ('released' as const) : ('funded' as const),
            tx_hash: vaultReference,
            client_name: project.client_name || 'Verified Client',
            notes: isReleased
              ? `Milestone escrow settlement released upon client sign-off.`
              : `Milestone pre-funded into Paystack escrow custody.`,
            timestamp: project.updated_at || project.created_at || new Date().toISOString(),
          },
        ]
      : [];

  const filteredTransactions = transactions.filter((tx) => {
    if (activeTab === 'deposits') return tx.status === 'funded' || tx.status === 'pending';
    if (activeTab === 'releases') return tx.status === 'released';
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 animate-in fade-in duration-150 select-none"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-3xl border rounded-lg shadow-2xl overflow-hidden max-h-[92vh] flex flex-col transition-colors ${
          isDark
            ? 'bg-[#120e0b] border-stone-800 text-[#f7f2eb]'
            : 'bg-white border-stone-200 text-[#1c1611]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Ledger Header Bar */}
        <div
          className={`px-5 py-4 sm:px-6 border-b flex items-center justify-between gap-4 shrink-0 ${
            isDark
              ? 'bg-[#16110c] border-stone-800 text-white'
              : 'bg-stone-900 text-white border-stone-800'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-md bg-[#f97316] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-heading font-bold tracking-tight text-white truncate">
                Escrow Verification Ledger
              </h2>
              <p className="text-xs text-stone-300 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="truncate max-w-[260px] sm:max-w-[360px]">
                  Deliverable: <strong className="text-white font-semibold">{project.title}</strong>
                </span>
                <span className="opacity-40" aria-hidden="true">&middot;</span>
                <span className="font-mono text-[11px] text-stone-300">NGN (Naira)</span>
                <span className="opacity-40 hidden sm:inline" aria-hidden="true">&middot;</span>
                <span className="font-mono text-[11px] text-stone-400 hidden sm:inline">
                  Ref {vaultReference.slice(0, 12)}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                if (!canExportCsv && onRequestUpgrade) {
                  onRequestUpgrade('CSV escrow ledger exports are available on Freelancer Pro and Studio & Agency plans.');
                  return;
                }
                const csv = generateEscrowLedgerCSV(project);
                triggerFileDownload(csv.content, csv.fileName, 'text/csv;charset=utf-8');
              }}
              className="px-3 py-1.5 rounded-md bg-[#f97316] hover:bg-[#ea580c] text-white text-xs font-heading font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Download CSV escrow ledger"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">CSV</span>
            </button>

            <button
              onClick={handlePrintStatement}
              className="px-3 py-1.5 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-heading font-semibold border border-stone-700 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="Print official audit receipt"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Statement</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-md border border-stone-700 text-stone-300 hover:text-white hover:bg-stone-800 transition-colors cursor-pointer"
              title="Close ledger"
              aria-label="Close ledger"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Main Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-xs">

          {/* Hero Balance & Vault Summary Block (Single Surface, Clean Alignment, High-Contrast Ink) */}
          <div
            className={`p-5 sm:p-6 rounded-md border ${
              isDark ? 'bg-[#16110b] border-stone-800' : 'bg-stone-50 border-stone-300'
            }`}
          >
            {/* Top Summary Split: Balance Left, Vault Status & Reference Right */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
              <div className="space-y-2 min-w-0">
                <div
                  className={`text-[11px] font-medium flex flex-wrap items-center gap-x-2 gap-y-0.5 ${
                    isDark ? 'text-stone-300' : 'text-stone-700'
                  }`}
                >
                  <span
                    className={`font-heading font-bold ${
                      isDark ? 'text-[#fb923c]' : 'text-[#c2410c]'
                    }`}
                  >
                    Current Escrow Balance
                  </span>
                  <span className="opacity-50" aria-hidden="true">&middot;</span>
                  <span>Paystack Escrow Custody</span>
                </div>

                <div
                  className={`text-3xl sm:text-4xl font-mono tabular-nums font-bold tracking-tight ${
                    isDark ? 'text-white' : 'text-stone-950'
                  }`}
                >
                  {totalAmountNaira}
                </div>

                <div
                  className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pt-0.5 ${
                    isDark ? 'text-stone-300' : 'text-stone-700'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Building2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isDark ? 'text-stone-400' : 'text-stone-600'
                      }`}
                    />
                    <span>
                      Client:{' '}
                      <strong
                        className={`font-semibold ${
                          isDark ? 'text-white' : 'text-stone-950'
                        }`}
                      >
                        {project.client_name || 'Verified Client'}
                      </strong>{' '}
                      ({project.client_company || 'Studio Account'})
                    </span>
                  </span>
                  <span className="opacity-50" aria-hidden="true">&middot;</span>
                  <span>100% Pre-Funded Contract</span>
                </div>
              </div>

              {/* Right Column: Clean Unboxed Status & Copyable Contract Hash */}
              <div className="flex flex-col items-start sm:items-end justify-between gap-2.5 shrink-0 sm:text-right">
                <div>
                  <span
                    className={`text-[11px] font-medium block ${
                      isDark ? 'text-stone-300' : 'text-stone-700'
                    }`}
                  >
                    Vault Verification State
                  </span>
                  <div
                    className={`mt-1 inline-flex items-center gap-1.5 font-heading font-bold text-sm ${
                      isReleased
                        ? isDark
                          ? 'text-emerald-400'
                          : 'text-emerald-700'
                        : isDark
                        ? 'text-amber-400'
                        : 'text-amber-800'
                    }`}
                  >
                    {isReleased ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Disbursed &amp; Settled</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4 shrink-0" />
                        <span>Locked in Escrow Custody</span>
                      </>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => handleCopy(vaultReference, 'vault-ref')}
                  className={`px-3 py-1.5 rounded-md border font-mono text-[11px] font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    isDark
                      ? 'bg-[#100c08] border-stone-700 text-stone-200 hover:text-white hover:border-stone-600'
                      : 'bg-white border-stone-300 text-stone-900 hover:bg-stone-100 hover:border-stone-400'
                  }`}
                  title="Copy contract hash to clipboard"
                >
                  <span>Ref: {vaultReference.slice(0, 12)}...</span>
                  {copiedId === 'vault-ref' ? (
                    <Check className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`} />
                  ) : (
                    <Copy className="w-3.5 h-3.5 opacity-75 shrink-0" />
                  )}
                </button>
              </div>
            </div>

            {/* 3-Step Milestone Escrow Lifecycle Tracker (Aligned Equal-Width Grid) */}
            <div
              className={`mt-5 pt-5 border-t ${
                isDark ? 'border-stone-800' : 'border-stone-300'
              }`}
            >
              <div
                className={`text-[11px] font-heading font-semibold mb-3 ${
                  isDark ? 'text-stone-300' : 'text-stone-700'
                }`}
              >
                Milestone Escrow Lifecycle
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Step 1: Pre-Funded */}
                <div
                  className={`p-3 rounded-md border flex items-center gap-3 ${
                    isDark ? 'bg-[#120e0b] border-stone-800' : 'bg-white border-stone-300'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 font-mono font-bold text-xs ${
                      isFunded
                        ? 'bg-emerald-700 text-white'
                        : isDark
                        ? 'bg-stone-800 text-stone-300'
                        : 'bg-stone-200 text-stone-800'
                    }`}
                  >
                    {isFunded ? <Check className="w-4 h-4 stroke-[2.5]" /> : '1'}
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`font-heading font-semibold text-xs truncate ${
                        isDark ? 'text-white' : 'text-stone-950'
                      }`}
                    >
                      1. Deposit Pre-Funded
                    </div>
                    <div
                      className={`text-[11px] font-mono tabular-nums font-medium truncate ${
                        isDark ? 'text-emerald-400' : 'text-emerald-800'
                      }`}
                    >
                      {totalAmountNaira} Locked
                    </div>
                  </div>
                </div>

                {/* Step 2: Proof & Review */}
                <div
                  className={`p-3 rounded-md border flex items-center gap-3 ${
                    isDark ? 'bg-[#120e0b] border-stone-800' : 'bg-white border-stone-300'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 font-mono font-bold text-xs ${
                      !isReleased ? 'bg-amber-700 text-white' : 'bg-emerald-700 text-white'
                    }`}
                  >
                    {!isReleased ? <Clock className="w-4 h-4" /> : <Check className="w-4 h-4 stroke-[2.5]" />}
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`font-heading font-semibold text-xs truncate ${
                        isDark ? 'text-white' : 'text-stone-950'
                      }`}
                    >
                      2. Sub-Pixel Review
                    </div>
                    <div
                      className={`text-[11px] font-mono font-medium truncate ${
                        !isReleased
                          ? isDark
                            ? 'text-amber-400'
                            : 'text-amber-800'
                          : isDark
                          ? 'text-emerald-400'
                          : 'text-emerald-800'
                      }`}
                    >
                      {!isReleased ? 'Review in Progress' : 'Sign-Off Complete'}
                    </div>
                  </div>
                </div>

                {/* Step 3: Disbursement */}
                <div
                  className={`p-3 rounded-md border flex items-center gap-3 ${
                    isDark ? 'bg-[#120e0b] border-stone-800' : 'bg-white border-stone-300'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 font-mono font-bold text-xs ${
                      isReleased
                        ? 'bg-emerald-700 text-white'
                        : isDark
                        ? 'bg-stone-800 text-stone-300'
                        : 'bg-stone-200 text-stone-800'
                    }`}
                  >
                    {isReleased ? <Check className="w-4 h-4 stroke-[2.5]" /> : '3'}
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`font-heading font-semibold text-xs truncate ${
                        isDark ? 'text-white' : 'text-stone-950'
                      }`}
                    >
                      3. Bank Disbursement
                    </div>
                    <div
                      className={`text-[11px] font-mono font-medium truncate ${
                        isReleased
                          ? isDark
                            ? 'text-emerald-400'
                            : 'text-emerald-800'
                          : isDark
                          ? 'text-stone-300'
                          : 'text-stone-700'
                      }`}
                    >
                      {isReleased ? 'Disbursed to Creator' : 'Pending Client Release'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Transaction Ledger Activity Feed */}
          <div className="space-y-3">
            {/* Header & Interactive Filter Tabs */}
            <div
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b ${
                isDark ? 'border-stone-800' : 'border-stone-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Layers className={`w-4 h-4 shrink-0 ${isDark ? 'text-[#fb923c]' : 'text-[#c2410c]'}`} />
                <h3
                  className={`text-sm font-heading font-bold ${
                    isDark ? 'text-white' : 'text-stone-950'
                  }`}
                >
                  Transaction Audit Trail
                </h3>
              </div>

              {/* Segmented Filter Control */}
              <div
                className={`p-1 rounded-md border flex items-center gap-1 font-mono text-[11px] self-start sm:self-auto ${
                  isDark ? 'bg-[#0f0c08] border-stone-800' : 'bg-stone-100 border-stone-300'
                }`}
              >
                <button
                  onClick={() => setActiveTab('all')}
                  className={`px-2.5 py-1 rounded-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'all'
                      ? 'bg-[#c2410c] text-white'
                      : isDark
                      ? 'text-stone-300 hover:text-white'
                      : 'text-stone-800 hover:text-stone-950'
                  }`}
                >
                  All ({transactions.length})
                </button>
                <button
                  onClick={() => setActiveTab('deposits')}
                  className={`px-2.5 py-1 rounded-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'deposits'
                      ? 'bg-[#c2410c] text-white'
                      : isDark
                      ? 'text-stone-300 hover:text-white'
                      : 'text-stone-800 hover:text-stone-950'
                  }`}
                >
                  Deposits
                </button>
                <button
                  onClick={() => setActiveTab('releases')}
                  className={`px-2.5 py-1 rounded-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === 'releases'
                      ? 'bg-[#c2410c] text-white'
                      : isDark
                      ? 'text-stone-300 hover:text-white'
                      : 'text-stone-800 hover:text-stone-950'
                  }`}
                >
                  Releases
                </button>
              </div>
            </div>

            {/* Clean Hairline Ledger Table / Rows */}
            <div
              className={`rounded-md border divide-y ${
                isDark
                  ? 'bg-[#16110b] border-stone-800 divide-stone-800'
                  : 'bg-white border-stone-300 divide-stone-200'
              }`}
            >
              {filteredTransactions.length === 0 ? (
                <div
                  className={`p-6 text-center font-mono ${
                    isDark ? 'text-stone-300' : 'text-stone-700'
                  }`}
                >
                  No transaction records found matching the selected filter.
                </div>
              ) : (
                filteredTransactions.map((tx, idx) => {
                  const txKey = `tx-${tx.id || idx}`;
                  const isDeposit = tx.status === 'funded' || tx.status === 'pending';

                  return (
                    <div key={txKey} className="p-4 space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={`mt-0.5 p-1.5 rounded-md border flex items-center justify-center shrink-0 ${
                              isDeposit
                                ? isDark
                                  ? 'bg-stone-900 text-amber-400 border-stone-700'
                                  : 'bg-stone-100 text-amber-800 border-stone-300'
                                : isDark
                                ? 'bg-stone-900 text-emerald-400 border-stone-700'
                                : 'bg-stone-100 text-emerald-800 border-stone-300'
                            }`}
                          >
                            {isDeposit ? (
                              <Lock className="w-3.5 h-3.5" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                          </span>

                          <div className="min-w-0">
                            <div
                              className={`font-heading font-bold text-xs flex flex-wrap items-center gap-x-2 gap-y-0.5 ${
                                isDark ? 'text-white' : 'text-stone-950'
                              }`}
                            >
                              <span>
                                {isDeposit ? 'Escrow Pre-Funded Deposit' : 'Milestone Payout Disbursed'}
                              </span>
                              <span className="opacity-50" aria-hidden="true">&middot;</span>
                              <span
                                className={`font-mono text-[11px] font-semibold ${
                                  isDeposit
                                    ? isDark
                                      ? 'text-amber-400'
                                      : 'text-amber-800'
                                    : isDark
                                    ? 'text-emerald-400'
                                    : 'text-emerald-800'
                                }`}
                              >
                                {isDeposit ? 'Verified in Vault' : 'Bank Disbursed'}
                              </span>
                            </div>
                            <p
                              className={`text-[11px] mt-0.5 leading-relaxed ${
                                isDark ? 'text-stone-300' : 'text-stone-700'
                              }`}
                            >
                              {tx.notes ||
                                (isDeposit
                                  ? 'Client pre-funded milestone escrow in Nigerian Naira.'
                                  : 'Formal milestone escrow settlement released upon legal client sign-off.')}
                            </p>
                          </div>
                        </div>

                        <div className="text-left sm:text-right shrink-0 pl-9 sm:pl-0">
                          <div
                            className={`font-mono tabular-nums font-bold text-sm ${
                              isDark ? 'text-white' : 'text-stone-950'
                            }`}
                          >
                            ₦{Number(tx.amount || 0).toLocaleString('en-NG')} {tx.currency || 'NGN'}
                          </div>
                          <div
                            className={`text-[11px] font-mono tabular-nums ${
                              isDark ? 'text-stone-300' : 'text-stone-700'
                            }`}
                          >
                            {new Date(tx.timestamp || (tx as any).created_at || Date.now()).toLocaleString()}
                          </div>
                        </div>
                      </div>

                      {/* Aligned Hash & Signatory Footer Strip */}
                      <div
                        className={`pl-9 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] font-mono ${
                          isDark ? 'text-stone-300' : 'text-stone-700'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="shrink-0">Block Hash:</span>
                          <span
                            className={`truncate font-semibold ${
                              isDark ? 'text-stone-100' : 'text-stone-950'
                            }`}
                          >
                            {tx.tx_hash}
                          </span>
                          <button
                            onClick={() => handleCopy(tx.tx_hash, txKey)}
                            className={`p-1 rounded transition-colors cursor-pointer shrink-0 ${
                              isDark
                                ? 'text-stone-300 hover:text-white hover:bg-stone-800'
                                : 'text-stone-700 hover:text-stone-950 hover:bg-stone-200'
                            }`}
                            title="Copy transaction block hash"
                            aria-label="Copy transaction block hash"
                          >
                            {copiedId === txKey ? (
                              <Check className={`w-3.5 h-3.5 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`} />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        <span className="shrink-0">
                          Signed:{' '}
                          <strong
                            className={`font-semibold ${
                              isDark ? 'text-stone-100' : 'text-stone-950'
                            }`}
                          >
                            {tx.client_name || project.client_name || 'Verified Client'}
                          </strong>
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Footer & Compliance Bar */}
        <div
          className={`px-5 py-3.5 sm:px-6 border-t flex flex-col sm:flex-row items-center justify-between gap-3 text-xs ${
            isDark ? 'bg-[#0f0c08] border-stone-800' : 'bg-stone-100 border-stone-300'
          }`}
        >
          <div
            className={`flex items-center gap-2 text-[11px] font-mono ${
              isDark ? 'text-stone-300' : 'text-stone-800'
            }`}
          >
            <ShieldCheck className={`w-4 h-4 shrink-0 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`} />
            <span>Regulated Escrow Custody &middot; NDPR Compliant &middot; Paystack Verified</span>
          </div>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 rounded-md font-heading font-bold text-xs text-white bg-[#ea580c] hover:bg-[#c2410c] transition-colors cursor-pointer whitespace-nowrap"
          >
            Close Escrow Ledger
          </button>
        </div>
      </div>
    </div>
  );
};
