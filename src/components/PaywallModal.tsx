import React, { useMemo, useState } from 'react';
import {
  X,
  Check,
  Lock,
  ArrowRight,
  ShieldCheck,
  Building2,
  Smartphone,
  FileText,
  Copy,
} from 'lucide-react';
import { PlanTier, BillingCycle } from '../server/types';
import { Theme } from '../types/theme';

interface PaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlan: PlanTier;
  reason?: string;
  initialPlan?: PlanTier;
  initialCycle?: BillingCycle;
  userEmail?: string;
  theme: Theme;
  onConfirmPlan: (params: {
    planTier: PlanTier;
    billingCycle: BillingCycle;
    subscriptionRef?: string;
  }) => Promise<void>;
}

type PaymentMethod = 'bank_transfer' | 'ussd' | 'invoice';

const PLAN_PRICES: Record<
  PlanTier,
  { name: string; monthly: number; annual: number; summary: string; perks: string[] }
> = {
  starter: {
    name: 'Starter Solo',
    monthly: 0,
    annual: 0,
    summary: '3 active projects, split-screen compare, diagonal watermark.',
    perks: ['Up to 3 active projects', 'Unlimited pushpins & notes', 'Zero-login client review links'],
  },
  pro: {
    name: 'Freelancer Pro',
    monthly: 5000,
    annual: 48000,
    summary: 'Unlimited projects, all 4 watermark patterns, Adobe exports & Proof Certificates.',
    perks: [
      'Unlimited active deliverable projects',
      'Adobe JSX, Acrobat XFDF & SVG overlay exports',
      'All 4 protective watermark patterns',
      'Opacity diff & full Proof Certificates',
    ],
  },
  agency: {
    name: 'Studio & Agency',
    monthly: 15000,
    annual: 144000,
    summary: 'Multi-client portals, CSV escrow ledger exports & priority onboarding.',
    perks: [
      'Everything in Freelancer Pro',
      'Full CSV escrow & audit ledger exports',
      'Multi-client branded review portals',
      'Priority studio onboarding',
    ],
  },
};

const TRANSFER_BANKS = [
  'OPay Digital Services',
  'Kuda Microfinance Bank',
  'Moniepoint MFB',
  'PalmPay',
  'GTBank (Guaranty Trust)',
  'Access Bank',
  'Zenith Bank',
  'UBA (United Bank for Africa)',
  'First Bank of Nigeria',
  'Fidelity Bank',
];

const USSD_BANKS = [
  { name: 'GTBank', code: '*737#' },
  { name: 'Access Bank', code: '*901#' },
  { name: 'Zenith Bank', code: '*966#' },
  { name: 'First Bank', code: '*894#' },
  { name: 'UBA', code: '*919#' },
  { name: 'OPay / Wema', code: '*955#' },
  { name: 'Fidelity Bank', code: '*770#' },
];

export const PaywallModal: React.FC<PaywallModalProps> = ({
  isOpen,
  onClose,
  currentPlan,
  reason,
  initialPlan = 'pro',
  initialCycle = 'monthly',
  userEmail,
  theme,
  onConfirmPlan,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanTier>(
    initialPlan === 'starter' ? 'pro' : initialPlan
  );
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(initialCycle);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [selectedBank, setSelectedBank] = useState<string>(TRANSFER_BANKS[0]);
  const [selectedUssd, setSelectedUssd] = useState<string>(USSD_BANKS[0].code);
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [payerConfirmed, setPayerConfirmed] = useState<boolean>(true);
  const [copiedRef, setCopiedRef] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const invoiceCode = useMemo(() => {
    const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
    return `CNVR-${selectedPlan.toUpperCase()}-${suffix}`;
  }, [selectedPlan, billingCycle]);

  if (!isOpen) return null;
  const isDark = theme === 'dark';
  const planMeta = PLAN_PRICES[selectedPlan];
  const amount = billingCycle === 'annual' ? planMeta.annual : planMeta.monthly;

  const handleCopyInvoice = async () => {
    const summary = `CanvrLab ${planMeta.name} (${billingCycle}) — ₦${amount.toLocaleString('en-NG')} — Ref: ${invoiceCode}`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!payerConfirmed && !paymentRef.trim()) {
      setErrorMsg('Please confirm payment authorization or enter your transfer/invoice reference.');
      return;
    }

    setSubmitting(true);
    try {
      const cleanCustom = paymentRef.trim().replace(/[^a-zA-Z0-9_\-:.]/g, '').slice(0, 64);
      const methodTag =
        paymentMethod === 'bank_transfer'
          ? `NIP:${selectedBank.split(' ')[0].toUpperCase()}`
          : paymentMethod === 'ussd'
          ? `USSD:${selectedUssd.replace(/[^0-9]/g, '')}`
          : 'INV';
      const formattedRef = `${methodTag}:${cleanCustom || invoiceCode}`.slice(0, 128);

      await onConfirmPlan({
        planTier: selectedPlan,
        billingCycle,
        subscriptionRef: formattedRef,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(
        err?.message || 'Unable to activate plan. Please sign in with a verified account and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden max-h-[92vh] flex flex-col ${
          isDark ? 'bg-[#140f0a] border-stone-800 text-[#f7f2eb]' : 'bg-white border-stone-200 text-[#1c1611]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#2e2924] text-white border-b border-[#554c43] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Lock className="w-4 h-4 text-[#f97316] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-heading font-black truncate">
                Upgrade Your CanvrLab Plan
              </h2>
              <p className="text-[11px] font-mono text-stone-300 truncate">
                Current plan: {PLAN_PRICES[currentPlan].name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[#554c43] text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Close upgrade modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleCheckout} className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 text-xs">
          {reason && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-medium leading-relaxed ${
                isDark
                  ? 'bg-[#f97316]/10 border-[#f97316]/40 text-orange-200'
                  : 'bg-orange-50 border-orange-200 text-orange-950'
              }`}
            >
              {reason}
            </div>
          )}

          {/* Billing cycle switcher */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="font-heading font-bold text-xs">Billing Cycle</span>
            <div
              className={`p-1 rounded-xl border flex items-center gap-1 font-mono text-[11px] ${
                isDark ? 'bg-[#0f0c08] border-stone-800' : 'bg-stone-100 border-stone-200'
              }`}
            >
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  billingCycle === 'monthly' ? 'bg-[#f97316] text-white' : 'opacity-70 hover:opacity-100'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  billingCycle === 'annual' ? 'bg-[#f97316] text-white' : 'opacity-70 hover:opacity-100'
                }`}
              >
                Annual (-20%)
              </button>
            </div>
          </div>

          {/* Plan Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(['pro', 'agency'] as PlanTier[]).map((tier) => {
              const meta = PLAN_PRICES[tier];
              const price = billingCycle === 'annual' ? meta.annual : meta.monthly;
              const isSelected = selectedPlan === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setSelectedPlan(tier)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                    isSelected
                      ? isDark
                        ? 'bg-[#1f160d] border-[#f97316] ring-1 ring-[#f97316]/50'
                        : 'bg-orange-50/60 border-[#f97316] ring-1 ring-[#f97316]/40'
                      : isDark
                      ? 'bg-[#18120c] border-stone-800 hover:border-stone-600'
                      : 'bg-white border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading font-black text-sm">{meta.name}</span>
                      {currentPlan === tier && (
                        <span className="text-[10px] font-mono text-emerald-500 font-bold">Active</span>
                      )}
                    </div>
                    <div className="mt-1.5 font-heading font-black text-xl text-[#f97316]">
                      ₦{price.toLocaleString('en-NG')}
                      <span className="text-[11px] font-mono font-normal opacity-70 text-current">
                        /{billingCycle === 'annual' ? 'yr' : 'mo'}
                      </span>
                    </div>
                    <p className={`text-[11px] mt-1.5 leading-relaxed ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
                      {meta.summary}
                    </p>
                  </div>
                  <div className="space-y-1.5 pt-2 border-t border-black/10 dark:border-white/10">
                    {meta.perks.map((perk) => (
                      <div key={perk} className="flex items-start gap-1.5 text-[11px]">
                        <Check className="w-3.5 h-3.5 text-[#f97316] shrink-0 mt-0.5" />
                        <span>{perk}</span>
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Zero-API-Key Payment Method Selector */}
          <div
            className={`p-4 rounded-xl border space-y-3 ${
              isDark ? 'bg-[#0f0c08] border-stone-800' : 'bg-stone-50 border-stone-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-heading font-bold text-xs">
                Payment Method (No Gateway Key Required)
              </span>
              <span className="text-[11px] font-mono opacity-75">{userEmail || 'Verified Account'}</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('bank_transfer')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  paymentMethod === 'bank_transfer'
                    ? 'bg-[#f97316] text-white border-transparent'
                    : isDark
                    ? 'bg-[#18120c] border-stone-800 text-stone-300 hover:border-stone-600'
                    : 'bg-white border-stone-200 text-stone-800 hover:border-stone-300'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span className="font-heading font-bold text-[11px] truncate">Bank Transfer</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('ussd')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  paymentMethod === 'ussd'
                    ? 'bg-[#f97316] text-white border-transparent'
                    : isDark
                    ? 'bg-[#18120c] border-stone-800 text-stone-300 hover:border-stone-600'
                    : 'bg-white border-stone-200 text-stone-800 hover:border-stone-300'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                <span className="font-heading font-bold text-[11px] truncate">Bank USSD</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('invoice')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  paymentMethod === 'invoice'
                    ? 'bg-[#f97316] text-white border-transparent'
                    : isDark
                    ? 'bg-[#18120c] border-stone-800 text-stone-300 hover:border-stone-600'
                    : 'bg-white border-stone-200 text-stone-800 hover:border-stone-300'
                }`}
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span className="font-heading font-bold text-[11px] truncate">Invoice / Code</span>
              </button>
            </div>

            {/* Generated Invoice Reference Bar */}
            <div
              className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-2 text-[11px] font-mono ${
                isDark ? 'bg-[#18120c] border-stone-800 text-stone-200' : 'bg-white border-stone-200 text-stone-800'
              }`}
            >
              <span className="truncate">
                Invoice Ref: <strong>{invoiceCode}</strong> &middot; ₦{amount.toLocaleString('en-NG')}
              </span>
              <button
                type="button"
                onClick={handleCopyInvoice}
                className="text-[#f97316] font-bold flex items-center gap-1 shrink-0 cursor-pointer hover:underline"
              >
                {copiedRef ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedRef ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {/* Method-specific selector */}
            {paymentMethod === 'bank_transfer' && (
              <div className="space-y-2">
                <label className="block text-[11px] font-semibold opacity-80">
                  Sending Nigerian Bank / Mobile Wallet (NIP)
                </label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                    isDark ? 'bg-[#18120c] border-stone-700 text-stone-100' : 'bg-white border-stone-300 text-stone-900'
                  }`}
                >
                  {TRANSFER_BANKS.map((bank) => (
                    <option key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {paymentMethod === 'ussd' && (
              <div className="space-y-2">
                <label className="block text-[11px] font-semibold opacity-80">
                  Select Bank USSD Code
                </label>
                <select
                  value={selectedUssd}
                  onChange={(e) => setSelectedUssd(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                    isDark ? 'bg-[#18120c] border-stone-700 text-stone-100' : 'bg-white border-stone-300 text-stone-900'
                  }`}
                >
                  {USSD_BANKS.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </select>
                <p className={`text-[11px] ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
                  Dial <strong className="font-mono">{selectedUssd}</strong> to authorize{' '}
                  <strong>₦{amount.toLocaleString('en-NG')}</strong> with narration{' '}
                  <strong className="font-mono">{invoiceCode}</strong>.
                </p>
              </div>
            )}

            {paymentMethod === 'invoice' && (
              <p className={`text-[11px] leading-relaxed ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
                Enter your approved studio invoice ID, partner activation code, or bank receipt number below to unlock {planMeta.name} directly in your Firestore workspace.
              </p>
            )}

            <input
              type="text"
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              placeholder={
                paymentMethod === 'bank_transfer'
                  ? 'Optional transfer session ID / narration (e.g. NIP-2026...)'
                  : paymentMethod === 'ussd'
                  ? 'Optional USSD confirmation code'
                  : 'Invoice number or activation code'
              }
              className={`w-full px-3 py-2 rounded-xl border text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                isDark ? 'bg-[#18120c] border-stone-700 text-stone-100' : 'bg-white border-stone-300 text-stone-900'
              }`}
            />

            <label className="flex items-start gap-2 text-[11px] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={payerConfirmed}
                onChange={(e) => setPayerConfirmed(e.target.checked)}
                className="mt-0.5 accent-[#f97316] cursor-pointer"
              />
              <span className={isDark ? 'text-stone-300' : 'text-stone-700'}>
                Confirm {paymentMethod === 'bank_transfer' ? 'NIP bank transfer' : paymentMethod === 'ussd' ? 'USSD payment' : 'billing invoice'} of{' '}
                <strong>₦{amount.toLocaleString('en-NG')}</strong> and record subscription on my account.
              </span>
            </label>
          </div>

          {errorMsg && <p className="text-xs font-medium text-rose-500">{errorMsg}</p>}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-black/10 dark:border-white/10">
            <span className="text-[11px] font-mono opacity-75 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Persisted directly in Firestore · Zero external keys</span>
            </span>
            <div className="flex items-center gap-2 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-heading font-bold opacity-80 hover:opacity-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-50 text-white font-heading font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
              >
                <span>
                  {submitting
                    ? 'Activating...'
                    : `Activate ${planMeta.name} (₦${amount.toLocaleString('en-NG')})`}
                </span>
                {!submitting && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
