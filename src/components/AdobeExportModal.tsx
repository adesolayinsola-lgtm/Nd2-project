import React, { useState } from 'react';
import { X, Download, Copy, Check, FileCode2, FileText, Layers, FileSpreadsheet, Package, ShieldCheck } from 'lucide-react';
import { Project, Asset } from '../server/types';
import { Theme } from '../types/theme';
import {
  generateAcrobatXFDF,
  generateAdobeExtendScriptJSX,
  generateProofOverlaySVG,
  generateReviewCSV,
  generateEscrowLedgerCSV,
  generateAdobeUXPManifest,
  triggerFileDownload,
} from '../utils/adobeExport';

interface AdobeExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  asset: Asset | null;
  theme: Theme;
  onExportSuccess?: (label: string) => void;
}

export const AdobeExportModal: React.FC<AdobeExportModalProps> = ({
  isOpen,
  onClose,
  project,
  asset,
  theme,
  onExportSuccess,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadedId, setDownloadedId] = useState<string | null>(null);

  if (!isOpen || !asset) return null;
  const isDark = theme === 'dark';

  const markDownloaded = (id: string, label: string) => {
    setDownloadedId(id);
    if (onExportSuccess) onExportSuccess(label);
    setTimeout(() => setDownloadedId(null), 2000);
  };

  const handleCopy = async (id: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      if (onExportSuccess) onExportSuccess(`Copied ${label}`);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const exportItems = [
    {
      id: 'jsx',
      title: 'Photoshop & Illustrator Script (.jsx)',
      meta: 'ExtendScript · Native Layer Pins',
      desc: 'Creates a non-destructive "CanvrLab Pins" layer group inside your open .psd or .ai artboard at the exact pin coordinates.',
      icon: FileCode2,
      action: () => {
        const res = generateAdobeExtendScriptJSX(project, asset);
        triggerFileDownload(res.content, res.fileName, 'text/javascript;charset=utf-8');
        markDownloaded('jsx', 'ExtendScript (.jsx)');
      },
      copyText: () => generateAdobeExtendScriptJSX(project, asset).content,
    },
    {
      id: 'xfdf',
      title: 'Adobe Acrobat Annotations (.xfdf)',
      meta: 'PDF Comment Exchange Standard',
      desc: 'Imports all pushpins, box markups, priorities, and threaded comments straight onto the matching PDF deliverable in Acrobat.',
      icon: FileText,
      action: () => {
        const res = generateAcrobatXFDF(project, asset);
        triggerFileDownload(res.content, res.fileName, 'application/vnd.adobe.xfdf;charset=utf-8');
        markDownloaded('xfdf', 'Acrobat XFDF (.xfdf)');
      },
      copyText: () => generateAcrobatXFDF(project, asset).content,
    },
    {
      id: 'svg',
      title: 'Vector Proof Overlay (.svg)',
      meta: 'Illustrator · InDesign · XD · Figma',
      desc: 'Standalone artboard-sized vector overlay with numbered pin markers and a clean side callout legend.',
      icon: Layers,
      action: () => {
        const res = generateProofOverlaySVG(project, asset);
        triggerFileDownload(res.content, res.fileName, 'image/svg+xml;charset=utf-8');
        markDownloaded('svg', 'SVG Overlay (.svg)');
      },
      copyText: () => generateProofOverlaySVG(project, asset).content,
    },
    {
      id: 'csv',
      title: 'Review Pins Spreadsheet (.csv)',
      meta: 'Excel · Sheets · Jira Import',
      desc: 'RFC-4180 CSV export of every pin, coordinate pair, category, priority, resolution status, and note.',
      icon: FileSpreadsheet,
      action: () => {
        const res = generateReviewCSV(project, asset);
        triggerFileDownload(res.content, res.fileName, 'text/csv;charset=utf-8');
        markDownloaded('csv', 'Review Pins CSV (.csv)');
      },
      copyText: () => generateReviewCSV(project, asset).content,
    },
    {
      id: 'ledger',
      title: 'Escrow Audit Ledger (.csv)',
      meta: 'Accounting · Tax & Settlement',
      desc: 'Full Nigerian Naira milestone deposit and payout transaction history with reference hashes and signatures.',
      icon: ShieldCheck,
      action: () => {
        const res = generateEscrowLedgerCSV(project);
        triggerFileDownload(res.content, res.fileName, 'text/csv;charset=utf-8');
        markDownloaded('ledger', 'Escrow Ledger CSV (.csv)');
      },
      copyText: () => generateEscrowLedgerCSV(project).content,
    },
    {
      id: 'uxp',
      title: 'Creative Cloud UXP Manifest (.json)',
      meta: 'Adobe PS · AI · XD Plugin Starter',
      desc: 'Manifest v5 plugin configuration pre-bound to this project review URL and domain permissions.',
      icon: Package,
      action: () => {
        const res = generateAdobeUXPManifest(project, window.location.origin);
        triggerFileDownload(res.content, res.fileName, 'application/json;charset=utf-8');
        markDownloaded('uxp', 'UXP Manifest (.json)');
      },
      copyText: () => generateAdobeUXPManifest(project, window.location.origin).content,
    },
  ];

  const pinCount = asset.annotations?.length || 0;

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
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-heading font-black truncate">
              Adobe Creative Cloud &amp; Spec Exports
            </h2>
            <p className="text-[11px] font-mono text-stone-300 mt-0.5 truncate">
              {asset.file_name} &middot; {asset.version_label} &middot; {pinCount} {pinCount === 1 ? 'pin' : 'pins'} ready
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[#554c43] text-stone-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Close Adobe export modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-3 flex-1">
          {exportItems.map((item) => {
            const Icon = item.icon;
            const isDownloaded = downloadedId === item.id;
            const isCopied = copiedId === item.id;

            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  isDark
                    ? 'bg-[#1a140e] border-stone-800 hover:border-[#f97316]/40'
                    : 'bg-stone-50 border-stone-200 hover:border-[#f97316]/40'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#f97316]/15 text-[#f97316] flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-heading font-bold text-xs sm:text-sm truncate">
                      {item.title}
                    </div>
                    <div className="text-[10px] font-mono text-[#f97316] font-semibold mt-0.5">
                      {item.meta}
                    </div>
                    <p className={`text-[11px] mt-1 leading-relaxed ${isDark ? 'text-stone-400' : 'text-stone-600'}`}>
                      {item.desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleCopy(item.id, item.copyText(), item.title)}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-mono font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                      isDark
                        ? 'border-stone-700 text-stone-200 hover:bg-stone-800'
                        : 'border-stone-300 text-stone-700 hover:bg-stone-200'
                    }`}
                    title="Copy source content"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">{isCopied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={item.action}
                    className="px-3.5 py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white text-xs font-heading font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                  >
                    {isDownloaded ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                    <span>{isDownloaded ? 'Saved' : 'Download'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className={`px-5 py-3 border-t flex items-center justify-between text-[11px] font-mono ${
          isDark ? 'bg-[#0f0c08] border-stone-800 text-stone-400' : 'bg-stone-100 border-stone-200 text-stone-600'
        }`}>
          <span>Generated locally in browser · Zero server upload</span>
          <button
            type="button"
            onClick={onClose}
            className="font-heading font-bold text-xs hover:text-[#f97316] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
