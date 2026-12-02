import React, { useState } from 'react';
import { X } from 'lucide-react';
import { User, Role } from '../server/types';
import { Theme } from '../types/theme';

interface RoleSwitcherModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: User | null;
  currentRole: Role;
  designerUser?: User | null;
  clientUser?: User | null;
  theme?: Theme;
  onSelectRole: (role: Role) => void;
  onUpdateProfiles: (designer: User, client: User) => void;
}

const DEFAULT_DESIGNER: User = {
  id: 'designer-1',
  name: 'Otuyelu Adeyiyinsola',
  email: 'adesola@canvrlab.com',
  company: 'CanvrLab Creative Studio',
  role: 'designer',
  avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
};

const DEFAULT_CLIENT: User = {
  id: 'client-1',
  name: 'Tunde Ednut',
  email: 'tunde@ednutmedia.ng',
  company: 'Okoro Ventures & Media',
  role: 'client',
  avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
};

export const RoleSwitcherModal: React.FC<RoleSwitcherModalProps> = ({
  isOpen,
  onClose,
  currentRole,
  designerUser,
  clientUser,
  theme = 'light',
  onSelectRole,
  onUpdateProfiles,
}) => {
  const activeDesigner = designerUser || DEFAULT_DESIGNER;
  const activeClient = clientUser || DEFAULT_CLIENT;

  const [designerName, setDesignerName] = useState(activeDesigner.name || '');
  const [designerCompany, setDesignerCompany] = useState(activeDesigner.company || '');
  const [designerEmail, setDesignerEmail] = useState(activeDesigner.email || '');

  const [clientName, setClientName] = useState(activeClient.name || '');
  const [clientCompany, setClientCompany] = useState(activeClient.company || '');
  const [clientEmail, setClientEmail] = useState(activeClient.email || '');

  // Sync state when props change
  React.useEffect(() => {
    if (designerUser) {
      setDesignerName(designerUser.name || '');
      setDesignerCompany(designerUser.company || '');
      setDesignerEmail(designerUser.email || '');
    }
    if (clientUser) {
      setClientName(clientUser.name || '');
      setClientCompany(clientUser.company || '');
      setClientEmail(clientUser.email || '');
    }
  }, [designerUser, clientUser]);

  if (!isOpen) return null;
  const isDark = theme === 'dark';

  const handleSaveAndSelect = (targetRole: Role) => {
    const updatedDesigner: User = {
      ...DEFAULT_DESIGNER,
      ...activeDesigner,
      id: activeDesigner.id || DEFAULT_DESIGNER.id,
      role: 'designer',
      name: designerName.trim() || DEFAULT_DESIGNER.name,
      company: designerCompany.trim() || DEFAULT_DESIGNER.company,
      email: designerEmail.trim() || DEFAULT_DESIGNER.email,
    };
    const updatedClient: User = {
      ...DEFAULT_CLIENT,
      ...activeClient,
      id: activeClient.id || DEFAULT_CLIENT.id,
      role: 'client',
      name: clientName.trim() || DEFAULT_CLIENT.name,
      company: clientCompany.trim() || DEFAULT_CLIENT.company,
      email: clientEmail.trim() || DEFAULT_CLIENT.email,
    };

    onUpdateProfiles(updatedDesigner, updatedClient);
    onSelectRole(targetRole);
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
    >
      <div 
        className={`w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden transition-all animate-in zoom-in-95 ${
          isDark 
            ? 'bg-[#140f0a] border-stone-800 text-stone-100' 
            : 'bg-white border-stone-200 text-stone-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-6 border-b border-black/10 dark:border-white/10 flex items-center justify-between bg-[#3e3832] text-white">
          <div className="space-y-1">
            <h2 className="font-heading font-black text-lg tracking-tight">
              Switch Workspace Identity
            </h2>
            <p className="text-xs opacity-75 font-mono">
              Toggle between Creative Designer mode and Commercial Client Reviewer portal.
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[#5d544b] hover:bg-white/10 text-stone-300 hover:text-white transition-colors cursor-pointer"
            title="Close"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Designer Card */}
          <div className={`p-5 rounded-2xl border transition-all ${
            currentRole === 'designer' 
              ? isDark
                ? 'bg-[#1e140a] border-amber-600/50 ring-1 ring-amber-500'
                : 'bg-stone-50 border-stone-300 ring-1 ring-[#f97316]'
              : isDark
              ? 'bg-[#120b05] border-stone-800'
              : 'bg-white border-stone-200'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#f97316] text-white flex items-center justify-center font-heading font-black">
                  D
                </div>
                <div>
                  <h3 className="font-heading font-black text-sm">
                    Designer Mode
                  </h3>
                  <span className="text-[11px] font-medium opacity-75">Freelance Creative Studio</span>
                </div>
              </div>

              {currentRole === 'designer' && (
                <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full bg-[#f97316] text-white">
                  ACTIVE
                </span>
              )}
            </div>

            <div className="space-y-3 text-xs mb-5">
              <div>
                <label className="block text-[11px] font-heading font-bold opacity-80 mb-1">Full Name</label>
                <input
                  type="text"
                  value={designerName}
                  onChange={(e) => setDesignerName(e.target.value)}
                  className={`w-full px-3 py-1.5 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                    isDark ? 'bg-[#0e0b08] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-heading font-bold opacity-80 mb-1">Studio Name</label>
                <input
                  type="text"
                  value={designerCompany}
                  onChange={(e) => setDesignerCompany(e.target.value)}
                  className={`w-full px-3 py-1.5 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                    isDark ? 'bg-[#0e0b08] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-heading font-bold opacity-80 mb-1">Email</label>
                <input
                  type="email"
                  value={designerEmail}
                  onChange={(e) => setDesignerEmail(e.target.value)}
                  className={`w-full px-3 py-1.5 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                    isDark ? 'bg-[#0e0b08] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
                  }`}
                />
              </div>
            </div>

            <button
              onClick={() => handleSaveAndSelect('designer')}
              className="w-full py-2.5 rounded-xl text-xs font-heading font-bold text-white bg-[#f97316] hover:bg-[#ea580c] shadow-xs transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Switch to Designer Mode
            </button>
          </div>

          {/* Client Card */}
          <div className={`p-5 rounded-2xl border transition-all ${
            currentRole === 'client' 
              ? isDark
                ? 'bg-[#1e140a] border-amber-600/50 ring-1 ring-amber-500'
                : 'bg-stone-50 border-stone-300 ring-1 ring-[#f97316]'
              : isDark
              ? 'bg-[#120b05] border-stone-800'
              : 'bg-white border-stone-200'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#f97316] text-white flex items-center justify-center font-heading font-black">
                  C
                </div>
                <div>
                  <h3 className="font-heading font-black text-sm">
                    Client Portal Mode
                  </h3>
                  <span className="text-[11px] font-medium opacity-75">Commercial Client Approver</span>
                </div>
              </div>

              {currentRole === 'client' && (
                <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full bg-[#f97316] text-white">
                  ACTIVE
                </span>
              )}
            </div>

            <div className="space-y-3 text-xs mb-5">
              <div>
                <label className="block text-[11px] font-heading font-bold opacity-80 mb-1">Full Name</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className={`w-full px-3 py-1.5 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                    isDark ? 'bg-[#0e0b08] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-heading font-bold opacity-80 mb-1">Company / Firm</label>
                <input
                  type="text"
                  value={clientCompany}
                  onChange={(e) => setClientCompany(e.target.value)}
                  className={`w-full px-3 py-1.5 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                    isDark ? 'bg-[#0e0b08] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-heading font-bold opacity-80 mb-1">Email</label>
                <input
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  className={`w-full px-3 py-1.5 rounded-xl border font-medium focus:outline-none focus:ring-2 focus:ring-[#f97316] ${
                    isDark ? 'bg-[#0e0b08] border-stone-800 text-stone-100' : 'bg-white border-stone-200 text-stone-900'
                  }`}
                />
              </div>
            </div>

            <button
              onClick={() => handleSaveAndSelect('client')}
              className="w-full py-2.5 rounded-xl text-xs font-heading font-bold text-white bg-[#f97316] hover:bg-[#ea580c] shadow-xs transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Switch to Client Mode
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
