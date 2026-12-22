import React, { useState, useRef } from 'react';
import { Project, Asset, PlanTier } from '../server/types';
import { Theme } from '../types/theme';

interface VersionCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  theme?: Theme;
  planTier?: PlanTier;
  onRequestUpgrade?: (reason: string) => void;
}

export const VersionCompareModal: React.FC<VersionCompareModalProps> = ({
  isOpen,
  onClose,
  project,
  theme = 'light',
  planTier = 'starter',
  onRequestUpgrade,
}) => {
  const canUseOpacity = planTier === 'pro' || planTier === 'agency';
  const [compareMode, setCompareMode] = useState<'slider' | 'opacity' | 'side-by-side'>(canUseOpacity ? 'opacity' : 'slider');
  const [sliderPosition, setSliderPosition] = useState<number>(50); // percentage for split wipe
  const [opacityValue, setOpacityValue] = useState<number>(50); // 0 to 100% for opacity overlay fade
  const assets = project.assets || [];
  const [leftVerIndex, setLeftVerIndex] = useState<number>(0);
  const [rightVerIndex, setRightVerIndex] = useState<number>(Math.min(1, Math.max(0, assets.length - 1)));

  const sliderContainerRef = useRef<HTMLDivElement>(null);
  const isDraggingSlider = useRef<boolean>(false);

  if (!isOpen || assets.length < 2) return null;
  const isDark = theme === 'dark';

  const leftVer: Asset = assets[leftVerIndex] || assets[0];
  const rightVer: Asset = assets[rightVerIndex] || assets[1];

  const handleSliderMove = (clientX: number) => {
    if (!sliderContainerRef.current) return;
    const rect = sliderContainerRef.current.getBoundingClientRect();
    const pos = ((clientX - rect.left) / rect.width) * 100;
    setSliderPosition(Math.max(5, Math.min(95, pos)));
  };

  const handleMouseDown = () => {
    isDraggingSlider.current = true;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDraggingSlider.current && compareMode === 'slider') {
      handleSliderMove(e.clientX);
    }
  };

  const handleMouseUp = () => {
    isDraggingSlider.current = false;
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200 select-none"
      onMouseUp={handleMouseUp}
      onMouseMove={handleMouseMove}
    >
      <div 
        className={`w-full max-w-6xl h-[92vh] border rounded-3xl shadow-2xl flex flex-col overflow-hidden transition-colors ${
          isDark ? 'bg-[#140f0a] border-stone-800 text-[#f7f2eb]' : 'bg-[#ffffff] border-stone-200 text-[#1c1611]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar - Gray-Brown Header */}
        <div className="p-3.5 sm:p-4 bg-[#3e3832] text-[#f7f5f2] border-b border-[#2d2722] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="px-2.5 py-1 rounded-xl bg-[#f97316] text-white flex items-center justify-center font-mono font-bold text-xs shadow-sm shrink-0">
              DIFF
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-heading font-black flex items-center gap-2 text-white truncate">
                <span className="truncate">Visual Version Comparison</span>
                <span className="hidden sm:inline text-xs px-2 py-0.5 rounded-lg border border-white/20 bg-black/25 text-amber-300 font-mono truncate max-w-[180px]">
                  {project.title}
                </span>
              </h2>
              <p className="text-[11px] mt-0.5 font-medium text-[#d6cec5] hidden sm:block">
                Inspect micro-changes between linear revisions using opacity blending or split swipe.
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            {/* Mode Toggle */}
            <div className="flex items-center p-1 rounded-xl border border-stone-600 bg-[#312b25] text-xs">
              <button
                onClick={() => {
                  if (!canUseOpacity && onRequestUpgrade) {
                    onRequestUpgrade('Opacity fade diffing is included with Freelancer Pro and Studio & Agency plans.');
                    return;
                  }
                  setCompareMode('opacity');
                }}
                className={`px-2.5 sm:px-3 py-1 rounded-lg font-heading font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  compareMode === 'opacity' 
                    ? 'bg-[#f97316] text-white shadow-xs' 
                    : 'text-[#d6cec5] hover:text-white'
                }`}
                title={canUseOpacity ? 'Fade opacity between prior draft and revised draft' : 'Pro feature — Upgrade to unlock Opacity Fade'}
              >
                Opacity {!canUseOpacity ? '· Pro' : 'Fade'}
              </button>

              <button
                onClick={() => setCompareMode('slider')}
                className={`px-3 py-1 rounded-lg font-heading font-bold transition-colors ${
                  compareMode === 'slider' 
                    ? 'bg-[#f97316] text-white shadow-xs' 
                    : 'text-[#d6cec5] hover:text-white'
                }`}
                title="Drag split-screen swipe line"
              >
                Split Swipe
              </button>

              <button
                onClick={() => setCompareMode('side-by-side')}
                className={`px-3 py-1 rounded-lg font-heading font-bold transition-colors ${
                  compareMode === 'side-by-side' 
                    ? 'bg-[#f97316] text-white shadow-xs' 
                    : 'text-[#d6cec5] hover:text-white'
                }`}
                title="Side-by-side dual screen"
              >
                Side-by-Side
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg opacity-80 hover:opacity-100 text-stone-300 hover:text-white font-mono font-bold text-xs"
            >
              [ESC / &times;]
            </button>
          </div>
        </div>

        {/* Dynamic Controls Sub-Bar */}
        <div className={`px-6 py-2.5 border-b flex flex-wrap items-center justify-between gap-4 text-xs ${
          isDark ? 'bg-[#080604] border-[#291b10]' : 'bg-[#fdfbf7] border-[#eeddc8]'
        }`}>
          {/* Version pickers */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="opacity-70 font-semibold">Prior Draft:</span>
              <select
                value={leftVerIndex}
                onChange={(e) => setLeftVerIndex(parseInt(e.target.value, 10))}
                className={`rounded-lg px-2 py-1 text-xs font-bold border ${
                  isDark ? 'bg-[#140e08] border-[#382315]' : 'bg-white border-[#e2cbaf]'
                }`}
              >
                {project.assets.map((a, i) => (
                  <option key={a.id} value={i}>
                    {a.version_label} ({a.file_name})
                  </option>
                ))}
              </select>
            </div>

            <span className="opacity-40">&harr;</span>

            <div className="flex items-center gap-1.5">
              <span className="opacity-70 font-semibold">Revised Draft:</span>
              <select
                value={rightVerIndex}
                onChange={(e) => setRightVerIndex(parseInt(e.target.value, 10))}
                className={`rounded-lg px-2 py-1 text-xs font-bold border ${
                  isDark ? 'bg-[#140e08] border-[#382315]' : 'bg-white border-[#e2cbaf]'
                }`}
              >
                {project.assets.map((a, i) => (
                  <option key={a.id} value={i}>
                    {a.version_label} ({a.file_name})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Opacity Slider Control */}
          {compareMode === 'opacity' && (
            <div className="flex items-center gap-3 flex-1 max-w-xs">
              <span className="opacity-70 font-semibold text-[11px] shrink-0">
                {leftVer.version_label}
              </span>
              <input
                type="range"
                min="0"
                max="100"
                value={opacityValue}
                onChange={(e) => setOpacityValue(parseInt(e.target.value, 10))}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <span className="opacity-70 font-semibold text-[11px] shrink-0">
                {rightVer.version_label} ({opacityValue}%)
              </span>
            </div>
          )}

          {/* Split Slider Info */}
          {compareMode === 'slider' && (
            <div className="text-[11px] opacity-70">
              Drag vertical divider to swipe between revisions
            </div>
          )}
        </div>

        {/* Viewport Review Stage: Dotted Grid Canvas */}
        <div className="flex-1 relative overflow-hidden flex items-center justify-center p-6 wan-dot-grid-canvas-white">
          {/* Mode 1: Interactive Opacity Slider */}
          {compareMode === 'opacity' && (
            <div className="relative max-h-full max-w-full flex items-center justify-center shadow-2xl rounded-2xl overflow-hidden border border-black/10 dark:border-white/10">
              {/* Base Bottom Layer: Left/Original Version */}
              <img
                src={leftVer.preview_url}
                alt={leftVer.version_label}
                className="max-h-[68vh] max-w-[85vw] object-contain rounded-2xl"
              />

              {/* Overlay Top Layer: Right/Revised Version with Dynamic Opacity */}
              <img
                src={rightVer.preview_url}
                alt={rightVer.version_label}
                style={{ opacity: opacityValue / 100 }}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none rounded-2xl transition-opacity duration-75"
              />
            </div>
          )}

          {/* Mode 2: Split Screen Swipe Line */}
          {compareMode === 'slider' && (
            <div
              ref={sliderContainerRef}
              className="relative max-h-[68vh] max-w-[85vw] w-full h-full flex items-center justify-center shadow-2xl rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 cursor-col-resize select-none"
              onMouseDown={handleMouseDown}
            >
              {/* Full Right Version Background */}
              <img
                src={rightVer.preview_url}
                alt={rightVer.version_label}
                className="absolute max-h-full max-w-full object-contain pointer-events-none"
              />

              {/* Clipped Left Version Foreground */}
              <div
                className="absolute inset-0 overflow-hidden pointer-events-none"
                style={{ width: `${sliderPosition}%` }}
              >
                <img
                  src={leftVer.preview_url}
                  alt={leftVer.version_label}
                  className="absolute inset-0 max-h-full max-w-full object-contain"
                  style={{
                    width: sliderContainerRef.current ? `${sliderContainerRef.current.clientWidth}px` : '100%',
                    maxWidth: 'none',
                  }}
                />
              </div>

              {/* Draggable Divider Bar */}
              <div
                className="absolute top-0 bottom-0 w-1 bg-amber-500 z-30 shadow-2xl"
                style={{ left: `${sliderPosition}%` }}
              >
                <div className="w-8 h-8 rounded-full bg-amber-500 text-black shadow-xl flex items-center justify-center -translate-x-1/2 absolute top-1/2 -translate-y-1/2 cursor-col-resize font-bold font-mono text-xs">
                  &harr;
                </div>
              </div>
            </div>
          )}

          {/* Mode 3: Side-by-Side Dual View */}
          {compareMode === 'side-by-side' && (
            <div className="grid grid-cols-2 gap-4 w-full h-full p-2">
              <div className={`rounded-2xl border flex flex-col items-center justify-center p-3 overflow-hidden ${
                isDark ? 'bg-[#0a0704] border-[#291b10]' : 'bg-[#faf8f5] border-[#eeddc8]'
              }`}>
                <span className="text-xs font-days mb-2 opacity-70">{leftVer.version_label} (Prior)</span>
                <img
                  src={leftVer.preview_url}
                  alt={leftVer.version_label}
                  className="max-h-[55vh] object-contain rounded-xl"
                />
              </div>

              <div className={`rounded-2xl border flex flex-col items-center justify-center p-3 overflow-hidden ${
                isDark ? 'bg-[#0a0704] border-[#291b10]' : 'bg-[#faf8f5] border-[#eeddc8]'
              }`}>
                <span className="text-xs font-days mb-2 opacity-70">{rightVer.version_label} (Revised)</span>
                <img
                  src={rightVer.preview_url}
                  alt={rightVer.version_label}
                  className="max-h-[55vh] object-contain rounded-xl"
                />
              </div>
            </div>
          )}
        </div>

        {/* Bottom Changelog Bar */}
        <div className={`p-3 border-t flex items-center justify-between text-xs px-6 ${
          isDark ? 'bg-[#0a0704] border-[#291b10]' : 'bg-[#faf3ea] border-[#eeddc8]'
        }`}>
          <div>
            <span className="font-bold mr-2 text-amber-500">{rightVer.version_label} Changelog:</span>
            <span className="opacity-80">{rightVer.changelog || 'No revision log recorded'}</span>
          </div>

          <button
            onClick={onClose}
            className={`px-4 py-1.5 rounded-xl font-bold text-xs text-white ${
              isDark ? 'bg-[#724524] hover:bg-[#8f562e]' : 'bg-[#a86224] hover:bg-[#c27835]'
            }`}
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};
