import React from 'react';
import { X } from 'lucide-react';
import { Project } from '../server/types';
import { Theme } from '../types/theme';

interface PortfolioModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  onSelectProject: (id: string) => void;
  theme: Theme;
}

export const PortfolioModal: React.FC<PortfolioModalProps> = ({
  isOpen,
  onClose,
  projects,
  onSelectProject,
  theme
}) => {
  if (!isOpen) return null;
  const isDark = theme === 'dark';

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in"
      onClick={onClose}
    >
      <div 
        className={`w-full max-w-3xl border rounded-3xl shadow-2xl overflow-hidden transition-colors max-h-[90vh] flex flex-col ${
          isDark ? 'bg-[#140f0a] border-stone-800 text-[#f7f2eb]' : 'bg-[#ffffff] border-stone-200 text-[#1c1611]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Gray-Brown background */}
        <div className="p-5 bg-[#3e3832] text-[#f7f5f2] border-b border-[#2d2722] flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base font-heading font-black tracking-tight text-white">
              Portfolio Deliverables
            </h2>
            <p className="text-xs text-[#d6cec5]">
              Browse showcase projects, client proofing milestones, and verified deliverables.
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[#5d544b] text-stone-200 hover:text-white hover:bg-white/10 transition-all active:scale-95 cursor-pointer"
            title="Close portfolio"
            aria-label="Close portfolio"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Project Showcase Grid */}
        <div className="p-6 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((proj) => {
              const activeAsset = (proj.assets || []).find((a) => a.is_active) || (proj.assets || [])[0];
              const isApproved = proj.approval_stage === 'approved';

              return (
                <div
                  key={proj.id}
                  onClick={() => {
                    onSelectProject(proj.id);
                    onClose();
                  }}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer group hover:scale-[1.01] ${
                    isDark 
                      ? 'bg-[#1a140d] border-stone-800 hover:border-amber-500/40' 
                      : 'bg-stone-50 border-stone-200 hover:border-amber-500/40'
                  }`}
                >
                  {/* Thumbnail Preview */}
                  <div className="relative h-36 rounded-xl overflow-hidden mb-3 bg-stone-900 border border-black/10 flex items-center justify-center">
                    {activeAsset?.preview_url ? (
                      <img 
                        src={activeAsset.preview_url} 
                        alt={proj.title} 
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="font-mono text-xs font-bold text-stone-600">NO ASSET</div>
                    )}

                    <div className="absolute top-2 right-2">
                      <span className={`text-[11px] font-mono font-bold drop-shadow-md ${
                        isApproved 
                          ? 'text-emerald-400' 
                          : 'text-amber-400'
                      }`}>
                        {isApproved ? 'Approved' : 'In Review'}
                      </span>
                    </div>

                    <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 backdrop-blur-sm text-white font-mono text-[10px] font-bold">
                      ₦{proj.escrow_amount.toLocaleString('en-NG')}
                    </div>
                  </div>

                  {/* Project Info */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono uppercase font-bold text-[#f97316]">
                        {proj.category}
                      </span>
                      <span className="text-[10px] opacity-70 font-mono">
                        {proj.assets.length} {proj.assets.length === 1 ? 'Asset' : 'Assets'}
                      </span>
                    </div>

                    <h3 className="font-heading font-black text-sm group-hover:text-[#f97316] transition-colors truncate">
                      {proj.title}
                    </h3>

                    <p className="text-[11px] opacity-75 truncate">
                      Client: <strong>{proj.client_name}</strong> &bull; {proj.client_company || 'Client Org'}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-[11px] font-bold text-[#f97316]">
                    <span>Open in Studio Canvas</span>
                    <span className="font-mono">&rarr;</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#3e3832] text-[#f7f5f2] border-t border-[#2d2722] flex items-center justify-between shrink-0">
          <span className="text-[11px] text-[#d6cec5] font-mono">
            {projects.length} Total Projects in Archive
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl font-heading font-bold text-xs text-white bg-[#f97316] hover:bg-[#ea580c] transition-all active:scale-95 shadow-xs"
          >
            Close Archive
          </button>
        </div>
      </div>
    </div>
  );
};
