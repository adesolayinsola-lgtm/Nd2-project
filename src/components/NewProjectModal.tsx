import React, { useState } from 'react';
import { X, Plus, UploadCloud, Check } from 'lucide-react';
import { User } from '../server/types';
import { Theme } from '../types/theme';
import { WhatsAppIcon } from './AppIcons';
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

// Authentic Lumina Dynamics preset vector asset (Lawsuit-free original creative)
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
  // Empty initial fields for designer input - not pre-filled with dummy defaults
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
  const [teamMemberName, setTeamMemberName] = useState('');
  const [teamMemberEmail, setTeamMemberEmail] = useState('');
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [sendWhatsAppOnCreate, setSendWhatsAppOnCreate] = useState(true);

  if (!isOpen) return null;
  const isDark = theme === 'dark';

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
    if (!title.trim()) {
      return;
    }

    // Default to Lumina Brand Spec if designer didn't drop a file yet
    const finalUrl = uploadedImageUrl || LUMINA_LOGO_SVG;
    const finalFileName = uploadedFileName || 'Lumina_Master_Draft_v1.0.svg';

    const safeClientName = clientName.trim() || 'Client Reviewer';
    const safeClientEmail = clientEmail.trim() || 'client@review.workspace';
    const parsedAmount = escrowAmount.trim() === '' ? 500000 : Math.max(0, parseFloat(escrowAmount) || 0);

    const initialMembers: any[] = [
      { id: 'tm_owner', name: 'Workspace Lead', email: 'lead@faustinastudio.ng', role: 'designer', status: 'online' }
    ];
    if (clientName.trim()) {
      initialMembers.push({ id: 'tm_client', name: safeClientName, email: safeClientEmail, role: 'client', status: 'online' });
    }
    if (teamMemberName.trim()) {
      initialMembers.push({
        id: `tm_${Date.now()}`,
        name: teamMemberName.trim(),
        email: teamMemberEmail.trim() || 'member@faustinastudio.ng',
        role: 'collaborator',
        status: 'online'
      });
    }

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
      teamMembers: initialMembers,
      team_members: initialMembers,
      auto_send_whatsapp: sendWhatsAppOnCreate && !!clientPhone.trim(),
    } as any);

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className={`w-full max-w-2xl border rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col transition-colors ${
          isDark ? 'bg-[#140f0a] border-stone-800 text-[#f7f2eb]' : 'bg-[#ffffff] border-stone-200 text-[#1c1611]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gray-Brown Header */}
        <div className="p-5 bg-[#3e3832] text-[#f7f5f2] border-b border-[#2d2722] flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono font-black uppercase tracking-wider text-amber-300">
              CanvrLab Creative Studio
            </span>
            <h2 className="text-lg font-heading font-black tracking-tight text-white">
              Create New Proofing Project
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg border border-[#5d544b] text-stone-300 hover:text-white transition-colors cursor-pointer"
            title="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          
          {/* Title & Category */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-heading font-bold mb-1 opacity-80">
                Project Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter project name (e.g. Okoro Ventures Rebrand)"
                className={`w-full px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                  isDark
                    ? 'bg-[#181109] border-stone-800 text-stone-100 placeholder-[#a89584]'
                    : 'bg-white border-stone-200 text-stone-900 placeholder-[#94a3b8]'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-heading font-bold mb-1 opacity-80">
                Deliverable Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                  isDark
                    ? 'bg-[#181109] border-stone-800 text-stone-100'
                    : 'bg-white border-stone-200 text-stone-900'
                }`}
              >
                <option value="Brand Identity & Vector Design">Brand Identity &amp; Vector Design</option>
                <option value="Packaging & Clearspace Specification">Packaging &amp; Clearspace Specification</option>
                <option value="UI/UX Visual Architecture">UI/UX Visual Architecture</option>
                <option value="Spatial & 3D Deliverable">Spatial &amp; 3D Deliverable</option>
              </select>
            </div>
          </div>

          {/* Client Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-heading font-bold opacity-80">
                  Client Name
                </label>
                <span className="text-[10px] text-amber-500 font-mono font-medium">(Optional for Review)</span>
              </div>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Client reviewer name (or filled on review)"
                className={`w-full px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                  isDark
                    ? 'bg-[#181109] border-stone-800 text-stone-100 placeholder-[#a89584]'
                    : 'bg-white border-stone-200 text-stone-900 placeholder-[#94a3b8]'
                }`}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-heading font-bold opacity-80">
                  Client Email
                </label>
                <span className="text-[10px] text-stone-400 font-mono">(Optional)</span>
              </div>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder="client@company.com (or filled on review)"
                className={`w-full px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                  isDark
                    ? 'bg-[#181109] border-stone-800 text-stone-100 placeholder-[#a89584]'
                    : 'bg-white border-stone-200 text-stone-900 placeholder-[#94a3b8]'
                }`}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-heading font-bold opacity-80">
                  Client Company
                </label>
                <span className="text-[10px] text-stone-400 font-mono">(Optional)</span>
              </div>
              <input
                type="text"
                value={clientCompany}
                onChange={(e) => setClientCompany(e.target.value)}
                placeholder="Company or Studio (filled on review)"
                className={`w-full px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                  isDark
                    ? 'bg-[#181109] border-stone-800 text-stone-100 placeholder-[#a89584]'
                    : 'bg-white border-stone-200 text-stone-900 placeholder-[#94a3b8]'
                }`}
              />
            </div>
          </div>

          {/* WhatsApp / Phone Option */}
          <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/10 dark:bg-emerald-950/20 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-heading font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <WhatsAppIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Client WhatsApp Link Delivery</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium">
                <input
                  type="checkbox"
                  checked={sendWhatsAppOnCreate}
                  onChange={(e) => setSendWhatsAppOnCreate(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="opacity-80">Enable WhatsApp Dispatch</span>
              </label>
            </div>

            <div className="relative flex items-center">
              <span className="absolute left-3 flex items-center pointer-events-none">
                <WhatsAppIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </span>
              <input
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="+234 801 234 5678 (WhatsApp number with country code)"
                className={`w-full pl-11 pr-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                  isDark
                    ? 'bg-[#181109] border-stone-800 text-stone-100 placeholder-[#a89584]'
                    : 'bg-white border-stone-200 text-stone-900 placeholder-[#94a3b8]'
                }`}
              />
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              When enabled, a one-click WhatsApp message will be prepared with the cryptographic guest review link and milestone escrow details to send directly to the client.
            </p>
          </div>

          {/* Team Collaborator Option */}
          <div className={`p-4 rounded-2xl border space-y-2.5 ${
            isDark ? 'bg-[#181109] border-stone-800' : 'bg-stone-50 border-stone-200'
          }`}>
            <div className="flex items-center justify-between">
              <label className="text-xs font-heading font-bold flex items-center gap-1.5 text-[#f97316]">
                <Plus className="w-4 h-4 shrink-0" />
                <span>Invite Team Collaborator</span>
              </label>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-[3px] bg-amber-500/15 text-amber-500 font-bold">
                Multi-User Workspace
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Team member name (e.g. Jaga Kelvin)"
                value={teamMemberName}
                onChange={(e) => setTeamMemberName(e.target.value)}
                className={`px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                  isDark ? 'bg-[#0f0b07] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
                }`}
              />
              <input
                type="email"
                placeholder="jaga@faustinastudio.ng"
                value={teamMemberEmail}
                onChange={(e) => setTeamMemberEmail(e.target.value)}
                className={`px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                  isDark ? 'bg-[#0f0b07] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
                }`}
              />
            </div>
            <p className="text-[10px] opacity-60">
              Team members get full workspace access to collaborate, drop pins, and review updates in real time.
            </p>
          </div>

          {/* Escrow Amount & Target Deadline */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-heading font-bold opacity-80">
                  Custom Milestone Escrow Fee (₦ NGN)
                </label>
                <span className="text-[10px] text-emerald-500 font-mono font-medium">Custom Amount</span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-2 font-mono font-bold text-xs opacity-75">
                  ₦ NGN
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={escrowAmount}
                  onChange={(e) => setEscrowAmount(e.target.value)}
                  placeholder="Enter custom fee (e.g. 250000)"
                  className={`w-full pl-18 pr-3 py-2 rounded-xl text-xs font-mono font-black border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                    isDark
                      ? 'bg-[#181109] border-stone-800 text-stone-100'
                      : 'bg-white border-stone-200 text-stone-900'
                  }`}
                />
              </div>

              {/* Quick Preset Fee Buttons */}
              <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                <span className="text-[10px] font-mono opacity-60">Quick amounts:</span>
                {[
                  { label: '₦100k', val: '100000' },
                  { label: '₦250k', val: '250000' },
                  { label: '₦500k', val: '500000' },
                  { label: '₦1M', val: '1000000' },
                  { label: '₦2.5M', val: '2500000' },
                ].map((preset) => (
                  <button
                    key={preset.val}
                    type="button"
                    onClick={() => setEscrowAmount(preset.val)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold transition-all border ${
                      escrowAmount === preset.val
                        ? 'bg-[#f97316] text-white border-[#f97316]'
                        : isDark
                        ? 'bg-[#1e1710] border-stone-800 text-stone-300 hover:text-white'
                        : 'bg-stone-100 border-stone-200 text-stone-700 hover:text-stone-900'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] opacity-60 mt-1">Specify any custom amount for this deliverable milestone.</p>
            </div>

            <div>
              <label className="block text-xs font-heading font-bold mb-1 opacity-80">
                <span>Target Sign-off Deadline</span>
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl text-xs font-bold border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                  isDark
                    ? 'bg-[#181109] border-stone-800 text-stone-100'
                    : 'bg-white border-stone-200 text-stone-900'
                }`}
              />
            </div>
          </div>

          {/* Project Brief */}
          <div>
            <label className="block text-xs font-heading font-bold mb-1 opacity-80">
              <span>Project Brief &amp; Scope Overview</span>
            </label>
            <textarea
              rows={2}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Describe deliverables, color standards, optical specifications, and required client feedback."
              className={`w-full px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                isDark
                  ? 'bg-[#181109] border-stone-800 text-stone-100 placeholder-[#a89584]'
                  : 'bg-white border-stone-200 text-stone-900 placeholder-[#94a3b8]'
              }`}
            />
          </div>

          {/* File Upload Stage */}
          <div>
            <label className="block text-xs font-heading font-bold mb-1.5 opacity-80">
              Initial Master Deliverable Asset
            </label>
            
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
              className={`p-5 rounded-2xl border-2 border-dashed text-center transition-all cursor-pointer ${
                isDraggingFile
                  ? 'border-[#f97316] bg-orange-500/10'
                  : isDark
                  ? 'border-stone-800 bg-[#181109] hover:border-stone-700'
                  : 'border-stone-300 bg-stone-50 hover:border-stone-400'
              }`}
            >
              <input
                type="file"
                id="file-upload"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    handleFileUpload(e.target.files[0]);
                  }
                }}
              />
              <label htmlFor="file-upload" className="cursor-pointer block">
                <div className="flex items-center justify-center gap-2 font-heading text-sm font-bold text-[#f97316] mb-1">
                  <UploadCloud className="w-4 h-4" />
                  <span>Upload Design Asset</span>
                </div>
                <p className="text-xs font-bold">
                  {uploadedFileName ? `Attached: ${uploadedFileName}` : 'Drag & drop your design file or browse'}
                </p>
                <p className="text-[11px] opacity-60 mt-0.5 font-mono">
                  High-res SVG, PNG, WebP supported for coordinate pushpin placement
                </p>
              </label>
            </div>
            {uploadError && (
              <p className="mt-1.5 text-xs font-medium text-rose-500">{uploadError}</p>
            )}
          </div>

          {/* Quick Preset: Lumina Brand Identity */}
          <div className="pt-1 flex items-center justify-between gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setTitle('Lumina Dynamics - Visual Identity & Master Vector System');
                setCategory('Brand Identity & Vector Design');
                setClientName('Steven Okoro');
                setClientEmail('steven@okoromedia.ng');
                setClientCompany('Okoro Ventures & Media');
                setClientPhone('+234 802 345 6789');
                setUploadedImageUrl(LUMINA_LOGO_SVG);
                setUploadedFileName('Lumina_Brand_Master_Spec_v1.0.svg');
                setEscrowAmount('100000');
                setBrief('Optical kerning review and clearspace verification for official Lumina vector master mark.');
              }}
              className="text-xs font-heading font-bold px-3.5 py-2 rounded-xl transition-all bg-stone-700 hover:bg-stone-600 text-white shadow-xs cursor-pointer"
            >
              <span>Auto-fill Lumina Demo (₦100,000)</span>
            </button>
            {uploadedImageUrl && (
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 font-heading">
                <Check className="w-3.5 h-3.5" />
                Asset Attached
              </span>
            )}
          </div>

          {/* Footer Actions: Warm Orange Submit Button */}
          <div className="flex justify-end gap-3 pt-3 border-t border-stone-200 dark:border-stone-800">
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
              className="px-6 py-2.5 rounded-2xl font-heading font-black text-xs text-white bg-[#f97316] hover:bg-[#ea580c] shadow-md transition-all active:scale-95 flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Project &amp; Setup Escrow</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
