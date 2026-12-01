import React, { useState, useEffect } from 'react';
import { X, ArrowRight, Sun, Moon } from 'lucide-react';
import { Theme } from '../types/theme';
import { Role } from '../server/types';
import { AppView } from './Header';

interface StudioMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  theme: Theme;
  onToggleTheme: () => void;
  currentRole: Role;
  onSelectRole: (role: Role) => void;
  onNavigate: (view: AppView) => void;
  activeView: AppView;
  onOpenHelp?: () => void;
  onOpenProfile?: () => void;
}

export const StudioMenuDrawer: React.FC<StudioMenuDrawerProps> = ({
  isOpen,
  onClose,
  theme,
  onToggleTheme,
  currentRole,
  onSelectRole,
  onNavigate,
  activeView,
}) => {
  const [isMounted, setIsMounted] = useState(isOpen);
  const [isSlidIn, setIsSlidIn] = useState(false);
  const isDark = theme === 'dark';

  // Coordinate mounting and slide animation
  useEffect(() => {
    let timer: any;
    if (isOpen) {
      setIsMounted(true);
      timer = setTimeout(() => {
        setIsSlidIn(true);
      }, 20);
    } else {
      setIsSlidIn(false);
      timer = setTimeout(() => {
        setIsMounted(false);
      }, 300);
    }
    return () => clearTimeout(timer);
  }, [isOpen]);

  // Handle ESC key close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isMounted) return null;

  return (
    <div 
      className={`fixed inset-0 z-50 overflow-hidden flex justify-start transition-opacity duration-300 ease-out select-none ${
        isSlidIn 
          ? 'bg-black/60 backdrop-blur-sm opacity-100 pointer-events-auto' 
          : 'bg-black/0 backdrop-blur-none opacity-0 pointer-events-none'
      }`}
      onClick={onClose}
    >
      <div 
        className={`w-full max-w-sm sm:max-w-md h-full shadow-2xl flex flex-col justify-between border-r transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] transform ${
          isSlidIn ? 'translate-x-0' : '-translate-x-full'
        } ${
          isDark 
            ? 'bg-[#140f0a] border-stone-800 text-stone-100' 
            : 'bg-white border-stone-200 text-stone-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between bg-[#3e3832] text-white">
          <div className="space-y-0.5">
            <h2 className="font-heading font-black text-sm tracking-tight text-white">
              STUDIO MENU
            </h2>
            <p className="text-[11px] font-mono text-stone-300">
              Workspace Navigation
            </p>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[#5d544b] hover:bg-white/10 text-stone-200 hover:text-white transition-all active:scale-95 cursor-pointer"
            title="Close menu"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          
          {/* 1. Core Navigation Links: Clean, Short, Understandable Names */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-500">
              Navigation
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'dashboard', label: 'Dashboard' },
                { id: 'portfolio', label: 'Inspiration' },
                { id: 'statistics', label: 'Statistics' },
                { id: 'pricing', label: 'Pricing' },
                { id: 'docs', label: 'Guide & Tips' },
                { id: 'security', label: 'Security' },
                { id: 'about', label: 'About Project' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    onNavigate(item.id as AppView);
                    onClose();
                  }}
                  className={`p-3 rounded-xl border font-heading font-bold text-left transition-all cursor-pointer ${
                    activeView === item.id
                      ? 'bg-[#f97316] text-white border-transparent shadow-xs'
                      : isDark ? 'bg-[#1c1610] border-stone-800 text-stone-200 hover:bg-[#251d15]' : 'bg-stone-50 border-stone-200 text-stone-800 hover:bg-stone-100'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              ))}

              <button
                onClick={() => {
                  onNavigate('landing');
                  onClose();
                }}
                className={`p-3 rounded-xl border font-heading font-bold text-left transition-all cursor-pointer ${
                  activeView === 'landing'
                    ? 'bg-[#f97316] text-white border-transparent shadow-xs'
                    : isDark ? 'bg-[#1c1610] border-stone-800 text-stone-200 hover:bg-[#251d15]' : 'bg-stone-50 border-stone-200 text-stone-800 hover:bg-stone-100'
                }`}
              >
                <span>Product Tour</span>
              </button>
            </div>
          </div>

          {/* 2. Theme Mode: Light Mode & Noir Mode */}
          <div className="space-y-2 pt-2 border-t border-black/10 dark:border-white/10">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-500">
              Workspace Appearance
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  if (theme !== 'light') onToggleTheme();
                }}
                className={`p-3 rounded-2xl border font-heading font-bold flex items-center gap-2.5 transition-all cursor-pointer ${
                  theme === 'light'
                    ? 'bg-amber-500 text-white border-amber-600 shadow-md ring-2 ring-amber-400/40'
                    : isDark ? 'bg-[#1a140d] border-stone-800 text-stone-300 hover:bg-[#241c13]' : 'bg-stone-100 border-stone-200 text-stone-700'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-300" />
                <span>Light Mode</span>
              </button>

              <button
                onClick={() => {
                  if (theme !== 'dark') onToggleTheme();
                }}
                className={`p-3 rounded-2xl border font-heading font-bold flex items-center gap-2.5 transition-all cursor-pointer ${
                  theme === 'dark'
                    ? 'bg-stone-900 text-white border-stone-700 shadow-md ring-2 ring-stone-600'
                    : 'bg-white border-stone-200 text-stone-800 hover:bg-stone-100'
                }`}
              >
                <Moon className="w-4 h-4 text-cyan-400" />
                <span>Noir Mode</span>
              </button>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-black/10 dark:border-white/10 flex items-center justify-between bg-black/10 dark:bg-black/20 text-xs font-mono">
          <span className="opacity-60">CANVRLAB STUDIO</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#4d453e] hover:bg-[#585048] text-[#f7f5f2] border border-[#5d544b] font-heading font-bold text-xs transition-all shadow-xs cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
