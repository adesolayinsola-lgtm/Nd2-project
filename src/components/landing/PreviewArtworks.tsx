import React from 'react';

/**
 * Self-contained procedural vector artwork boards and live collaborator cursor cues
 * used strictly inside non-interactive landing page feature previews.
 */

export const CollaboratorCursor: React.FC<{
  name: string;
  xPercent: number;
  yPercent: number;
  color?: string;
}> = ({ name, xPercent, yPercent, color = '#0284c7' }) => (
  <div
    className="absolute z-40 pointer-events-none select-none"
    style={{ left: `${xPercent}%`, top: `${yPercent}%` }}
  >
    <svg
      width="16"
      height="18"
      viewBox="0 0 16 18"
      fill="none"
      className="drop-shadow-md -translate-x-0.5 -translate-y-0.5"
    >
      <path
        d="M1 1L6.2 15.8L8.4 9.6L14.5 7.4L1 1Z"
        fill={color}
        stroke="#ffffff"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
    <div
      className="ml-3 -mt-1 px-2 py-0.5 rounded-[3px] text-[9px] font-heading font-bold text-white shadow-md whitespace-nowrap border border-white/25 flex items-center gap-1"
      style={{ backgroundColor: color }}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" />
      <span>{name}</span>
    </div>
  </div>
);

export const PreviewPushPin: React.FC<{
  pinNumber: number;
  status: 'unresolved' | 'in_progress' | 'resolved';
  xPercent: number;
  yPercent: number;
  isSelected?: boolean;
}> = ({ pinNumber, status, xPercent, yPercent, isSelected = false }) => {
  const isResolved = status === 'resolved';
  const isInProgress = status === 'in_progress';
  const primaryColor = isResolved ? '#10b981' : isInProgress ? '#f59e0b' : '#ea580c';
  const darkColor = isResolved ? '#047857' : isInProgress ? '#b45309' : '#9a3412';
  const highlightColor = isResolved ? '#6ee7b7' : isInProgress ? '#fde68a' : '#fdba74';

  return (
    <div
      className={`absolute pointer-events-none select-none ${isSelected ? 'z-30 scale-110' : 'z-20'}`}
      style={{
        left: `${xPercent}%`,
        top: `${yPercent}%`,
      }}
    >
      <div
        className="relative"
        style={{
          left: '-14px',
          top: '-32px',
          width: '28px',
          height: '34px',
        }}
      >
        <div
          className="absolute w-1.5 h-1.5 rounded-full border border-black/50 bg-black/30"
          style={{ left: '14px', top: '32px', transform: 'translate(-50%, -50%)' }}
        />
        <svg viewBox="0 0 40 48" width="28" height="34" fill="none">
          <path d="M 18.5 28 L 20 46 L 21.5 28 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="0.6" />
          <ellipse cx="20" cy="27" rx="6" ry="2.2" fill={darkColor} />
          <path
            d="M 14.5 25 C 14.5 21, 16 17, 16 15 L 24 15 C 24 17, 25.5 21, 25.5 25 Z"
            fill={primaryColor}
            stroke="#1c1917"
            strokeWidth="0.6"
          />
          <circle cx="20" cy="11" r="9.5" fill={primaryColor} stroke="#1c1917" strokeWidth="0.7" />
          <ellipse cx="17.5" cy="7.5" rx="4" ry="2" fill={highlightColor} opacity="0.65" />
          <text
            x="20"
            y={isResolved ? '14.5' : '14'}
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="monospace"
            fontSize="9"
            fontWeight="900"
          >
            {isResolved ? '✓' : pinNumber}
          </text>
        </svg>
      </div>
    </div>
  );
};

export const LuminaArtworkBoard: React.FC<{ variant?: 'brand' | 'ui' | 'editorial' | 'packaging'; compact?: boolean }> = ({
  variant = 'brand',
  compact = false,
}) => {
  if (variant === 'ui') {
    return (
      <svg viewBox="0 0 480 280" className="w-full h-full block rounded-[3px] shadow-md bg-[#120e0a]">
        <rect width="480" height="280" fill="#120e0a" />
        <rect x="20" y="20" width="440" height="28" rx="4" fill="#1e1711" stroke="#3a2f25" />
        <circle cx="36" cy="34" r="5" fill="#f97316" />
        <rect x="50" y="30" width="76" height="8" rx="2" fill="#f5efe8" opacity="0.85" />
        <rect x="370" y="28" width="74" height="12" rx="3" fill="#f97316" />
        <rect x="20" y="62" width="136" height="196" rx="4" fill="#1a140f" stroke="#332920" />
        <rect x="34" y="78" width="60" height="7" rx="2" fill="#a89584" />
        <text x="34" y="108" fill="#f5efe8" fontSize="18" fontWeight="900" fontFamily="monospace">₦14.2M</text>
        <rect x="34" y="122" width="108" height="6" rx="2" fill="#10b981" opacity="0.7" />
        <rect x="34" y="142" width="108" height="28" rx="3" fill="#261d15" />
        <rect x="34" y="178" width="108" height="28" rx="3" fill="#261d15" />
        <rect x="34" y="214" width="108" height="28" rx="3" fill="#261d15" />
        <rect x="170" y="62" width="290" height="114" rx="4" fill="#1a140f" stroke="#332920" />
        <path d="M188 150 L236 126 L284 134 L334 94 L390 106 L442 78" fill="none" stroke="#f97316" strokeWidth="3" strokeLinecap="round" />
        <circle cx="334" cy="94" r="4.5" fill="#f97316" stroke="#fff" strokeWidth="1.5" />
        <rect x="170" y="188" width="138" height="70" rx="4" fill="#1a140f" stroke="#332920" />
        <rect x="322" y="188" width="138" height="70" rx="4" fill="#1a140f" stroke="#332920" />
        <rect x="184" y="204" width="52" height="6" rx="2" fill="#a89584" />
        <text x="184" y="232" fill="#ffffff" fontSize="15" fontWeight="800" fontFamily="monospace">99.4%</text>
        <rect x="336" y="204" width="58" height="6" rx="2" fill="#a89584" />
        <text x="336" y="232" fill="#10b981" fontSize="15" fontWeight="800" fontFamily="monospace">ACTIVE</text>
      </svg>
    );
  }

  if (variant === 'editorial') {
    return (
      <svg viewBox="0 0 480 280" className="w-full h-full block rounded-[3px] shadow-md bg-[#faf6f0]">
        <rect width="480" height="280" fill="#faf6f0" />
        <rect x="22" y="22" width="200" height="236" rx="2" fill="#1c1611" />
        <circle cx="122" cy="110" r="48" fill="none" stroke="#f97316" strokeWidth="2.5" />
        <path d="M98 110 L122 76 L146 110 L122 144 Z" fill="#f97316" />
        <text x="122" y="192" textAnchor="middle" fill="#faf6f0" fontSize="16" fontWeight="900" letterSpacing="3">ATELIER</text>
        <text x="122" y="210" textAnchor="middle" fill="#a89584" fontSize="8" fontFamily="monospace">EDITION 04 • SPEC</text>
        <rect x="242" y="22" width="216" height="108" rx="2" fill="#ffffff" stroke="#e5ddd3" />
        <text x="258" y="54" fill="#1c1611" fontSize="18" fontWeight="900">Editorial System</text>
        <rect x="258" y="68" width="170" height="6" rx="2" fill="#d6cec5" />
        <rect x="258" y="82" width="142" height="6" rx="2" fill="#d6cec5" />
        <rect x="258" y="96" width="90" height="14" rx="2" fill="#f97316" />
        <rect x="242" y="144" width="102" height="114" rx="2" fill="#f97316" />
        <rect x="356" y="144" width="102" height="114" rx="2" fill="#3e3832" />
        <text x="293" y="206" textAnchor="middle" fill="#ffffff" fontSize="11" fontFamily="monospace" fontWeight="700">#F97316</text>
        <text x="407" y="206" textAnchor="middle" fill="#ffffff" fontSize="11" fontFamily="monospace" fontWeight="700">#3E3832</text>
      </svg>
    );
  }

  if (variant === 'packaging') {
    return (
      <svg viewBox="0 0 480 280" className="w-full h-full block rounded-[3px] shadow-md bg-[#16120e]">
        <rect width="480" height="280" fill="#16120e" />
        <line x1="20" y1="20" x2="460" y2="20" stroke="#f43f5e" strokeWidth="0.8" strokeDasharray="4 4" />
        <line x1="20" y1="260" x2="460" y2="260" stroke="#f43f5e" strokeWidth="0.8" strokeDasharray="4 4" />
        <line x1="20" y1="20" x2="20" y2="260" stroke="#f43f5e" strokeWidth="0.8" strokeDasharray="4 4" />
        <line x1="460" y1="20" x2="460" y2="260" stroke="#f43f5e" strokeWidth="0.8" strokeDasharray="4 4" />
        <rect x="85" y="42" width="145" height="196" fill="#231c16" stroke="#554c43" />
        <rect x="230" y="42" width="165" height="196" fill="#2e251e" stroke="#f97316" strokeWidth="1.2" />
        <circle cx="312" cy="116" r="34" fill="#f97316" />
        <path d="M298 116 L312 96 L326 116 L312 136 Z" fill="#16120e" />
        <text x="312" y="176" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="900" letterSpacing="2">NOCTURNE</text>
        <text x="312" y="194" textAnchor="middle" fill="#fbbf24" fontSize="8" fontFamily="monospace">300 DPI • CMYK DIE-LINE</text>
        <text x="157" y="140" textAnchor="middle" fill="#a89584" fontSize="9" fontFamily="monospace">FOLD PANEL A</text>
        <text x="157" y="156" textAnchor="middle" fill="#78716c" fontSize="8" fontFamily="monospace">BLEED: 3.0mm</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 480 280" className="w-full h-full block rounded-[3px] shadow-md bg-[#ffffff]">
      <rect width="480" height="280" fill="#ffffff" />
      {/* Subtle geometric clearspace guides */}
      <rect x="28" y="24" width="424" height="232" fill="none" stroke="#e7e5e4" strokeWidth="1" />
      <line x1="28" y1="74" x2="452" y2="74" stroke="#f5f5f4" strokeWidth="1" />
      {/* Brand header strip */}
      <circle cx="56" cy="50" r="11" fill="#f97316" />
      <rect x="76" y="44" width="84" height="11" rx="2" fill="#1c1611" />
      <rect x="358" y="42" width="74" height="16" rx="3" fill="#3e3832" />
      <text x="395" y="53" textAnchor="middle" fill="#faf9f6" fontSize="8" fontFamily="monospace" fontWeight="700">SPEC v2.4</text>
      {/* Hero Logomark & Wordmark */}
      <rect x="48" y="96" width="110" height="110" rx="6" fill="#1c1611" />
      <circle cx="103" cy="151" r="32" fill="none" stroke="#f97316" strokeWidth="4" />
      <path d="M103 125 L125 151 L103 177 L81 151 Z" fill="#f97316" />
      <text x="180" y="138" fill="#1c1611" fontSize={compact ? '26' : '28'} fontWeight="900" letterSpacing="1.5">
        LUMINA
      </text>
      <text x="180" y="160" fill="#57534e" fontSize="11" fontWeight="700" fontFamily="monospace">
        BRAND IDENTITY SYSTEM
      </text>
      {/* Color Swatch Strip */}
      <rect x="180" y="176" width="62" height="30" rx="3" fill="#f97316" />
      <rect x="250" y="176" width="62" height="30" rx="3" fill="#3e3832" />
      <rect x="320" y="176" width="62" height="30" rx="3" fill="#1c1611" />
      <rect x="390" y="176" width="44" height="30" rx="3" fill="#faf9f6" stroke="#d6d3d1" />
      {/* Bottom Spec Footer */}
      <text x="48" y="236" fill="#78716c" fontSize="9" fontFamily="monospace">
        GRID: 8PX BASELINE &bull; KERNING +4PX CALIBRATED &bull; 1920x1080 SVG
      </text>
    </svg>
  );
};
