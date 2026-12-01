import React from 'react';
import { Theme } from '../types/theme';

interface CanvasRulerProps {
  width: number;
  height: number;
  showRulers: boolean;
  showGridLines: boolean;
  theme: Theme;
  cursorPos?: { x: number; y: number } | null;
}

export const CanvasRuler: React.FC<CanvasRulerProps> = ({
  width,
  height,
  showRulers,
  showGridLines,
  theme,
  cursorPos,
}) => {
  if (!showRulers && !showGridLines) return null;
  const isDark = theme === 'dark';

  // Major step of 100px, minor step of 50px
  const horizontalTicks: number[] = [];
  for (let x = 0; x <= width; x += 50) {
    horizontalTicks.push(x);
  }

  const verticalTicks: number[] = [];
  for (let y = 0; y <= height; y += 50) {
    verticalTicks.push(y);
  }

  return (
    <>
      {/* 1. Top Horizontal Ruler (Width in Pixels) */}
      {showRulers && (
        <div
          className={`absolute -top-7 left-0 right-0 h-6 border-b flex items-end select-none pointer-events-none transition-colors ${
            isDark
              ? 'bg-[#120d08]/90 border-[#382417] text-[#a38d7a]'
              : 'bg-[#faf4ec]/90 border-[#e2cbaf] text-[#735133]'
          }`}
          style={{ width: '100%' }}
        >
          {horizontalTicks.map((tick) => {
            const isMajor = tick % 100 === 0;
            const leftPercent = (tick / width) * 100;
            if (leftPercent > 100) return null;

            return (
              <div
                key={`h-${tick}`}
                className="absolute flex flex-col items-center"
                style={{ left: `${leftPercent}%` }}
              >
                {isMajor && (
                  <span className="text-[9px] font-mono leading-none mb-0.5 -translate-x-1/2">
                    {tick}
                  </span>
                )}
                <div
                  className={`w-[1px] ${
                    isMajor
                      ? isDark
                        ? 'h-2.5 bg-amber-500/70'
                        : 'h-2.5 bg-[#a86224]'
                      : isDark
                      ? 'h-1.5 bg-[#442c1b]'
                      : 'h-1.5 bg-[#d9ba9b]'
                  }`}
                />
              </div>
            );
          })}

          {/* Width Dimension Indicator Tag */}
          <div className="absolute right-1 -top-5 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border border-amber-500/40 bg-amber-500/10 text-amber-500">
            W: {width}px
          </div>
        </div>
      )}

      {/* 2. Left Vertical Ruler (Height in Pixels) */}
      {showRulers && (
        <div
          className={`absolute top-0 -left-9 bottom-0 w-8 border-r flex flex-col items-end select-none pointer-events-none transition-colors ${
            isDark
              ? 'bg-[#120d08]/90 border-[#382417] text-[#a38d7a]'
              : 'bg-[#faf4ec]/90 border-[#e2cbaf] text-[#735133]'
          }`}
          style={{ height: '100%' }}
        >
          {verticalTicks.map((tick) => {
            const isMajor = tick % 100 === 0;
            const topPercent = (tick / height) * 100;
            if (topPercent > 100) return null;

            return (
              <div
                key={`v-${tick}`}
                className="absolute flex items-center justify-end"
                style={{ top: `${topPercent}%`, right: 0 }}
              >
                {isMajor && (
                  <span className="text-[9px] font-mono leading-none mr-1 -translate-y-1/2">
                    {tick}
                  </span>
                )}
                <div
                  className={`h-[1px] ${
                    isMajor
                      ? isDark
                        ? 'w-2.5 bg-amber-500/70'
                        : 'w-2.5 bg-[#a86224]'
                      : isDark
                      ? 'w-1.5 bg-[#442c1b]'
                      : 'w-1.5 bg-[#d9ba9b]'
                  }`}
                />
              </div>
            );
          })}

          {/* Height Dimension Indicator Tag */}
          <div className="absolute -left-2 -bottom-5 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border border-amber-500/40 bg-amber-500/10 text-amber-500">
            H: {height}px
          </div>
        </div>
      )}

      {/* 3. Subtle Dimension Sizing Grid Lines across image */}
      {showGridLines && (
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-45 rounded-2xl z-10"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id="sizing-subgrid"
              width="50"
              height="50"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 50 0 L 0 0 0 50"
                fill="none"
                stroke={isDark ? '#f97316' : '#ea580c'}
                strokeWidth="0.8"
                strokeDasharray="2 2"
              />
            </pattern>
            <pattern
              id="sizing-majorgrid"
              width="100"
              height="100"
              patternUnits="userSpaceOnUse"
            >
              <rect width="100" height="100" fill="url(#sizing-subgrid)" />
              <path
                d="M 100 0 L 0 0 0 100"
                fill="none"
                stroke={isDark ? '#fb923c' : '#c2410c'}
                strokeWidth="1.2"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#sizing-majorgrid)" />
        </svg>
      )}
    </>
  );
};
