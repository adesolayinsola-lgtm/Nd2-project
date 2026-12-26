import React, { useState } from 'react';
import { X, Plus, UploadCloud, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { User } from '../server/types';
import { Theme } from '../types/theme';
import { prepareImageDataUrl } from '../utils/imageUpload';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  theme?: Theme;
  onCreateProject: (data: {
    title: string;
    category?: string;
    client_name: string;
    client_email: string;
    client_company?: string;
    client_phone?: string;
    client_whatsapp?: string;
    escrow_amount: number;
    deadline?: string;
    brief?: string;
    initial_file_url?: string;
    initial_file_name?: string;
    auto_send_whatsapp?: boolean;
  }) => void;
}

// Clean preset vector asset when user tests with a sample design
const RAW_LUMINA_LOGO_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 750" width="1100" height="750">
  <defs>
    <filter id="cardShadowNew" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="12" stdDeviation="24" flood-color="#000000" flood-opacity="0.06" />
    </filter>
    <linearGradient id="presetGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4f46e5" />
      <stop offset="50%" stop-color="#06b6d4" />
      <stop offset="100%" stop-color="#10b981" />
    </linearGradient>
    <linearGradient id="presetGrad2" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#f97316" />
      <stop offset="100%" stop-color="#ec4899" />
    </linearGradient>
  </defs>
  <rect width="1100" height="750" fill="#ffffff" />
  <rect x="50" y="50" width="1000" height="650" rx="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5" filter="url(#cardShadowNew)" />
  <text x="80" y="90" fill="#94a3b8" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="600" letter-spacing="2">LUMINA DYNAMICS &#8226; MASTER BRAND SPECIFICATION &#8226; v1.0</text>
  <line x1="80" y1="110" x2="1020" y2="110" stroke="#f1f5f9" stroke-width="1.5" />
  <g transform="translate(320, 210)">
    <path d="M 60 20 L 140 20 L 180 80 L 100 80 Z" fill="url(#presetGrad1)" />
    <path d="M 140 20 L 180 80 L 140 140 L 100 80 Z" fill="url(#presetGrad2)" opacity="0.9" />
    <path d="M 60 20 L 100 80 L 60 140 L 20 80 Z" fill="#312e81" opacity="0.8" />
    <circle cx="100" cy="80" r="14" fill="#ffffff" />
    <text x="210" y="74" fill="#0f172a" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="44" font-weight="900" letter-spacing="4">LUMINA</text>
    <text x="214" y="106" fill="#f97316" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" font-weight="800" letter-spacing="8">DYNAMICS LAB</text>
  </g>
  <rect x="240" y="180" width="620" height="220" fill="none" stroke="#38bdf8" stroke-width="1" stroke-dasharray="6,6" opacity="0.6" />
  <text x="250" y="170" fill="#38bdf8" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="11" font-weight="600">SAFE CLEARSPACE BOUNDING BOX &#8226; 4X MINIMUM PADDING</text>
</svg>
`;

const LUMINA_LOGO_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(RAW_LUMINA_LOGO_SVG.trim())}`;

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  theme = 'light',
  onCreateProject,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Brand Identity & Vector Design');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientCompany, setClientCompany] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [escrowAmount, setEscrowAmount] = useState('');
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [brief, setBrief] = useState('');
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [sendWhatsAppOnCreate, setSendWhatsAppOnCreate] = useState(true);

  if (!isOpen) return null;
  const isDark = theme === 'dark';

  const resetForm = () => {
    setTitle('');
    setCategory('Brand Identity & Vector Design');
    setClientName('');
    setClientEmail('');
    setClientCompany('');
    setClientPhone('');
    setEscrowAmount('');
    setDeadline(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    setBrief('');
    setUploadedImageUrl('');
    setUploadedFileName('');
    setUploadError(null);
    setShowMoreOptions(false);
  };

  const handleFileUpload = async (file: File) => {
    setUploadError(null);
    try {
      const prepared = await prepareImageDataUrl(file);
      setUploadedImageUrl(prepared);
      setUploadedFileName(file.name);
    } catch (err: any) {
      setUploadError(err?.message || 'Unable to process design file.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const finalUrl = uploadedImageUrl || LUMINA_LOGO_SVG;
    const finalFileName = uploadedFileName || 'Design_Draft_v1.0.svg';
    const safeClientName = clientName.trim() || 'Client Reviewer';
    const safeClientEmail = clientEmail.trim() || 'client@review.workspace';
    const parsedAmount =
      escrowAmount.trim() === '' ? 500000 : Math.max(0, parseFloat(escrowAmount) || 0);

    onCreateProject({
      title: title.trim(),
      category,
      client_name: safeClientName,
      client_email: safeClientEmail,
      client_company: clientCompany.trim(),
      client_phone: clientPhone.trim(),
      client_whatsapp: clientPhone.trim(),
      escrow_amount: parsedAmount,
      deadline,
      brief: brief.trim(),
      initial_file_url: finalUrl,
      initial_file_name: finalFileName,
      teamMembers: [],
      team_members: [],
      auto_send_whatsapp: sendWhatsAppOnCreate && !!clientPhone.trim(),
    } as any);

    resetForm();
    onClose();
  };

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border transition-colors focus:outline-none focus:ring-2 focus:ring-[#f97316]/25 focus:border-[#f97316] ${
    isDark
      ? 'bg-[#211812] border-[#6b4d37]/50 text-[#f8f3ee] placeholder-[#a99280] hover:border-[#9e7454]'
      : 'bg-white border-[#8b5e3c]/35 text-[#3b2618] placeholder-[#9c8270] hover:border-[#f97316]/60'
  }`;

  const labelClass = `block text-xs font-heading font-bold mb-1.5 ${
    isDark ? 'text-[#e8dcd2]' : 'text-[#4a301f]'
  }`;

  const hintClass = `text-[11px] font-normal ${
    isDark ? 'text-[#a99280]' : 'text-[#8a6d59]'
  }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-xl rounded-3xl border shadow-2xl overflow-hidden max-h-[90vh] flex flex-col transition-colors ${
          isDark
            ? 'bg-[#17100b] border-[#6b4d37]/50 text-[#f8f3ee]'
            : 'bg-white border-[#8b5e3c]/40 text-[#3b2618]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Crisp Orange Accent Line */}
        <div className="h-1 w-full bg-[#f97316] shrink-0" />

        {/* Clean Header */}
        <div
          className={`px-6 py-4 border-b flex items-center justify-between shrink-0 ${
            isDark ? 'bg-[#1e150f] border-[#6b4d37]/35' : 'bg-white border-[#8b5e3c]/20'
          }`}
        >
          <div>
            <h2
              className={`text-base sm:text-lg font-heading font-black tracking-tight ${
                isDark ? 'text-[#f8f3ee]' : 'text-[#3b2618]'
              }`}
            >
              Create New Project
            </h2>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-[#bca797]' : 'text-[#7b5c46]'}`}>
              Upload your design and fill in the essentials to start client proofing.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              isDark
                ? 'border-[#6b4d37]/50 text-[#bca797] hover:text-white hover:border-[#f97316]'
                : 'border-[#8b5e3c]/30 text-[#7b5c46] hover:text-[#3b2618] hover:border-[#f97316]'
            }`}
            aria-label="Close modal"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Simplified Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* 1. Design Upload Zone */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={`text-xs font-heading font-bold ${isDark ? 'text-[#e8dcd2]' : 'text-[#4a301f]'}`}>
                Design Artwork <span className={hintClass}>(PNG, JPG, SVG, WebP)</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  setUploadedImageUrl(LUMINA_LOGO_SVG);
                  setUploadedFileName('Lumina_Sample_Spec_v1.0.svg');
                  if (!title.trim()) setTitle('Brand Identity Review');
                  if (!escrowAmount) setEscrowAmount('100000');
                }}
                className="text-[11px] font-heading font-bold text-[#f97316] hover:underline cursor-pointer"
              >
                Use sample design
              </button>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingFile(false);
                if (e.dataTransfer.files?.[0]) {
                  handleFileUpload(e.dataTransfer.files[0]);
                }
              }}
              className={`rounded-2xl border-2 border-dashed p-4 transition-all cursor-pointer ${
                isDraggingFile || uploadedImageUrl
                  ? 'border-[#f97316] bg-[#f97316]/[0.04]'
                  : isDark
                  ? 'border-[#6b4d37]/60 bg-[#211812] hover:border-[#f97316]'
                  : 'border-[#8b5e3c]/40 bg-white hover:border-[#f97316]'
              }`}
            >
              <input
                type="file"
                id="new-project-file-upload"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    handleFileUpload(e.target.files[0]);
                  }
                }}
              />
              <label htmlFor="new-project-file-upload" className="cursor-pointer flex items-center gap-4">
                {uploadedImageUrl ? (
                  <img
                    src={uploadedImageUrl}
                    alt="Uploaded design preview"
                    className={`w-14 h-14 rounded-xl object-cover border shrink-0 ${
                      isDark ? 'border-[#6b4d37]/60 bg-[#17100b]' : 'border-[#8b5e3c]/30 bg-white'
                    }`}
                  />
                ) : (
                  <div
                    className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${
                      isDark
                        ? 'border-[#f97316]/50 bg-[#17100b] text-[#f97316]'
                        : 'border-[#f97316]/50 bg-white text-[#f97316]'
                    }`}
                  >
                    <UploadCloud className="w-5 h-5" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="text-xs font-heading font-bold flex items-center gap-1.5">
                    {uploadedFileName ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#f97316] shrink-0" />
                        <span className="truncate">{uploadedFileName}</span>
                      </>
                    ) : (
                      <span>Click to upload or drag and drop your design</span>
                    )}
                  </div>
                  <p className={`text-[11px] mt-0.5 ${isDark ? 'text-[#a99280]' : 'text-[#8a6d59]'}`}>
                    {uploadedFileName
                      ? 'Click or drop another file to replace it'
                      : 'Clients will be able to place pins directly on this artwork'}
                  </p>
                </div>
              </label>
            </div>
            {uploadError && (
              <p className="mt-1.5 text-xs font-medium text-rose-500">{uploadError}</p>
            )}
          </div>

          {/* 2. Project Name & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="np-title" className={labelClass}>
                Project Name <span className="text-[#f97316]">*</span>
              </label>
              <input
                id="np-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Okoro Ventures Rebrand"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="np-category" className={labelClass}>
                Category
              </label>
              <select
                id="np-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                <option value="Brand Identity & Vector Design">Brand Identity &amp; Logo</option>
                <option value="Packaging & Clearspace Specification">Packaging Design</option>
                <option value="UI/UX Visual Architecture">UI / Web Design</option>
                <option value="Spatial & 3D Deliverable">3D &amp; Illustration</option>
              </select>
            </div>
          </div>

          {/* 3. Milestone Fee & Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="np-fee" className={labelClass}>
                Project Fee (₦ NGN)
              </label>
              <div className="relative">
                <span
                  className={`absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-bold text-xs ${
                    isDark ? 'text-[#cba88d]' : 'text-[#6e4a32]'
                  }`}
                >
                  ₦
                </span>
                <input
                  id="np-fee"
                  type="number"
                  min="0"
                  step="any"
                  value={escrowAmount}
                  onChange={(e) => setEscrowAmount(e.target.value)}
                  placeholder="250000"
                  className={`${inputClass} pl-8 font-mono font-bold tabular-nums`}
                />
              </div>
              <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                {[
                  { label: '₦100k', val: '100000' },
                  { label: '₦250k', val: '250000' },
                  { label: '₦500k', val: '500000' },
                  { label: '₦1M', val: '1000000' },
                ].map((preset) => (
                  <button
                    key={preset.val}
                    type="button"
                    onClick={() => setEscrowAmount(preset.val)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-colors cursor-pointer ${
                      escrowAmount === preset.val
                        ? 'bg-[#f97316] border-[#f97316] text-white'
                        : isDark
                        ? 'bg-[#211812] border-[#6b4d37]/50 text-[#e8dcd2] hover:border-[#f97316]'
                        : 'bg-white border-[#8b5e3c]/35 text-[#4a301f] hover:border-[#f97316] hover:text-[#ea580c]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="np-deadline" className={labelClass}>
                Due Date
              </label>
              <input
                id="np-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* 4. Client Name & Email */}
          <div
            className={`pt-4 border-t grid grid-cols-1 sm:grid-cols-2 gap-4 ${
              isDark ? 'border-[#6b4d37]/30' : 'border-[#8b5e3c]/20'
            }`}
          >
            <div>
              <label htmlFor="np-client-name" className={labelClass}>
                Client Name <span className={hintClass}>(Optional)</span>
              </label>
              <input
                id="np-client-name"
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Steven Okoro"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="np-client-email" className={labelClass}>
                Client Email <span className={hintClass}>(Optional)</span>
              </label>
              <input
                id="np-client-email"
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="client@company.com"
                className={inputClass}
              />
            </div>
          </div>

          {/* 5. Short Brief / Notes */}
          <div>
            <label htmlFor="np-brief" className={labelClass}>
              Notes for Client <span className={hintClass}>(Optional)</span>
            </label>
            <textarea
              id="np-brief"
              rows={2}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="What should the client pay attention to during review?"
              className={`${inputClass} resize-none`}
            />
          </div>

          {/* Optional Extra Client Details (WhatsApp & Company) */}
          <div>
            <button
              type="button"
              onClick={() => setShowMoreOptions((prev) => !prev)}
              className={`text-xs font-heading font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                isDark ? 'text-[#cba88d] hover:text-[#f97316]' : 'text-[#6e4a32] hover:text-[#f97316]'
              }`}
            >
              {showMoreOptions ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              <span>Add WhatsApp link or company name (optional)</span>
            </button>

            {showMoreOptions && (
              <div
                className={`mt-3 p-4 rounded-2xl border grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in ${
                  isDark
                    ? 'bg-[#211812] border-[#6b4d37]/45'
                    : 'bg-white border-[#8b5e3c]/30'
                }`}
              >
                <div>
                  <label htmlFor="np-company" className={labelClass}>
                    Client Company
                  </label>
                  <input
                    id="np-company"
                    type="text"
                    value={clientCompany}
                    onChange={(e) => setClientCompany(e.target.value)}
                    placeholder="Company or studio name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="np-whatsapp" className={labelClass}>
                    Client WhatsApp
                  </label>
                  <input
                    id="np-whatsapp"
                    type="tel"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="+234 801 234 5678"
                    className={inputClass}
                  />
                  {clientPhone.trim() && (
                    <label className="mt-2 flex items-center gap-2 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sendWhatsAppOnCreate}
                        onChange={(e) => setSendWhatsAppOnCreate(e.target.checked)}
                        className="accent-[#f97316]"
                      />
                      <span>Open WhatsApp review message after creating</span>
                    </label>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div
            className={`flex items-center justify-end gap-3 pt-4 border-t ${
              isDark ? 'border-[#6b4d37]/35' : 'border-[#8b5e3c]/20'
            }`}
          >
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2.5 rounded-xl text-xs font-heading font-bold border transition-colors cursor-pointer ${
                isDark
                  ? 'bg-[#211812] border-[#6b4d37]/50 text-[#e8dcd2] hover:border-[#f97316]'
                  : 'bg-white border-[#8b5e3c]/35 text-[#4a301f] hover:border-[#f97316] hover:text-[#c2410c]'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl font-heading font-black text-xs text-white bg-[#f97316] hover:bg-[#ea580c] border border-[#c2410c]/30 shadow-sm transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Project</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
