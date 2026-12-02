import React, { useState } from 'react';
import { X, UploadCloud } from 'lucide-react';
import { Project, User } from '../server/types';
import { Theme } from '../types/theme';
import { prepareImageDataUrl } from '../utils/imageUpload';

interface UploadVersionModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  currentUser?: User;
  theme?: Theme;
  onSaveNewVersion: (url: string, fileName: string, changelog: string) => void;
}

export const UploadVersionModal: React.FC<UploadVersionModalProps> = ({
  isOpen,
  onClose,
  project,
  theme = 'light',
  onSaveNewVersion,
}) => {
  const [imageUrl, setImageUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [changelog, setChangelog] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  if (!isOpen) return null;
  const isDark = theme === 'dark';

  const nextVerNumber = (project.assets || []).length + 1;

  const handleFileUpload = async (file: File) => {
    setUploadError(null);
    try {
      const prepared = await prepareImageDataUrl(file);
      setImageUrl(prepared);
      setFileName(file.name);
    } catch (err: any) {
      setUploadError(err?.message || 'Please upload a valid image or SVG file.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl) return;

    onSaveNewVersion(
      imageUrl,
      fileName || `${project.title.replace(/\s+/g, '_')}_v${nextVerNumber}.0.svg`,
      changelog.trim() || `Revision v${nextVerNumber}.0 addressing client red pin feedback.`
    );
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
        <div className="p-5 bg-[#3e3832] text-[#f7f5f2] border-b border-[#2d2722] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div>
              <h2 className="text-base font-heading font-black text-white">
                Upload Iterative Revision (v{nextVerNumber}.0)
              </h2>
              <p className="text-xs font-medium text-[#d6cec5]">
                Attach updated draft without overwriting previous versions.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[#5d544b] text-stone-300 hover:text-white transition-colors cursor-pointer"
            title="Close"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {/* File Upload Drop Area */}
          <div>
            <label className="block text-xs font-heading font-bold mb-1.5 opacity-80">
              Design Draft File <span className="text-rose-500">*</span>
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files?.[0]) {
                  handleFileUpload(e.dataTransfer.files[0]);
                }
              }}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-[#f97316] bg-orange-500/10'
                  : isDark
                  ? 'border-stone-800 bg-[#120b05]'
                  : 'border-stone-300 bg-stone-50'
              }`}
            >
              <input
                type="file"
                id="version-file-upload"
                accept="image/*,.svg"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    handleFileUpload(e.target.files[0]);
                  }
                }}
              />
              <label htmlFor="version-file-upload" className="cursor-pointer block">
                <div className="flex items-center justify-center gap-2 font-heading text-sm font-bold text-[#f97316] mb-1.5">
                  <UploadCloud className="w-4 h-4" />
                  <span>Upload Design File</span>
                </div>
                <p className="text-xs font-heading font-bold">
                  {fileName ? `Attached: ${fileName}` : 'Click to browse or drop new version image/SVG'}
                </p>
                <p className="text-[11px] opacity-70 mt-1 font-medium font-mono">
                  SVG, PNG, WebP supported with coordinate precision
                </p>
              </label>
            </div>
            {uploadError && (
              <p className="mt-1.5 text-xs font-medium text-rose-500">{uploadError}</p>
            )}
          </div>

          {/* Changelog Notes */}
          <div>
            <label className="block text-xs font-heading font-bold mb-1 opacity-80">
              Revision Changelog / Designer Notes
            </label>
            <textarea
              rows={3}
              value={changelog}
              onChange={(e) => setChangelog(e.target.value)}
              placeholder={`Describe changes in v${nextVerNumber}.0 (e.g. Adjusted letter kerning by +4px per client pin #1 feedback)`}
              className={`w-full px-3 py-2 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                isDark ? 'bg-[#120b05] border-stone-800 text-stone-100 placeholder-[#a89584]' : 'bg-white border-stone-200 text-stone-900 placeholder-[#94a3b8]'
              }`}
            />
          </div>

          {/* Quick Preset: Kerning Revision */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                setImageUrl((project.assets || [])[0]?.preview_url || '');
                setFileName(`Lumina_Brand_Master_Spec_v${nextVerNumber}.0_calibrated.svg`);
                setChangelog(`Revision v${nextVerNumber}.0 calibrated +4px kerning spacing addressing pin #1 feedback.`);
              }}
              className="text-xs font-heading font-bold flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white shadow-xs transition-colors cursor-pointer"
            >
              <span>Auto-fill v{nextVerNumber}.0 Calibrated Kerning Sample</span>
            </button>
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3 pt-3 border-t border-stone-200 dark:border-stone-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-heading font-bold opacity-80 hover:opacity-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!imageUrl}
              className="px-5 py-2.5 rounded-2xl font-heading font-bold text-xs text-white bg-[#f97316] hover:bg-[#ea580c] shadow-xs disabled:opacity-50 transition-all active:scale-95"
            >
              Ingest Version v{nextVerNumber}.0 &rarr;
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
