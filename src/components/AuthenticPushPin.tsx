import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { ResolutionStatus } from '../server/types';

export type PinAngle = 'auto' | 'center' | 'angled-left' | 'angled-right' | 'top-steep' | 'bottom-perspective';

interface AuthenticPushPinProps {
  pinNumber: number;
  status: ResolutionStatus;
  isSelected?: boolean;
  coordX?: number; // 0 to 100%
  coordY?: number; // 0 to 100%
  angle?: PinAngle;
  onClick?: (e: React.MouseEvent) => void;
  title?: string;
}

export const AuthenticPushPin: React.FC<AuthenticPushPinProps> = ({
  pinNumber,
  status,
  isSelected = false,
  coordX = 50,
  coordY = 50,
  angle = 'auto',
  onClick,
  title,
}) => {
  const [imgError, setImgError] = useState(false);
  const [currentImgIndex, setCurrentImgIndex] = useState(0);
  const isResolved = status === 'resolved';
  const isInProgress = status === 'in_progress';

  const pinImages = [
    '/IMG_20261006_213921.png',
    '/IMG_20261006_213948.png',
    '/IMG_20261006_214016.png',
    '/IMG_20261006_214030.png',
  ];

  const handleImgError = () => {
    if (currentImgIndex < pinImages.length - 1) {
      setCurrentImgIndex((prev) => prev + 1);
    } else {
      setImgError(true);
    }
  };

  // Determine angle based on coordinate sector
  const getResolvedAngle = (): 'center' | 'angled-left' | 'angled-right' | 'top-steep' | 'bottom-perspective' => {
    if (angle && angle !== 'auto') return angle;
    if (coordY <= 28) return 'top-steep';
    if (coordY >= 72) return 'bottom-perspective';
    if (coordX > 62) return 'angled-left';
    if (coordX < 38) return 'angled-right';
    return 'center';
  };

  const currentAngle = getResolvedAngle();

  // Color mapping based on status
  const primaryColor = isResolved ? '#10b981' : isInProgress ? '#f59e0b' : '#ea580c';
  const darkColor = isResolved ? '#047857' : isInProgress ? '#b45309' : '#9a3412';
  const highlightColor = isResolved ? '#6ee7b7' : isInProgress ? '#fde68a' : '#fdba74';

  return (
    <div
      data-pin="true"
      data-pin-number={pinNumber}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
      }}
      onTouchStart={(e) => {
        e.stopPropagation();
      }}
      title={title || `Pushpin #${pinNumber} (${isResolved ? 'Resolved' : 'Open'})`}
      className={`absolute cursor-pointer group select-none pointer-events-auto ${
        isSelected ? 'z-40 scale-115' : 'z-20 hover:scale-110'
      }`}
      style={{
        left: '-20px',
        top: '-46px',
        width: '40px',
        height: '48px',
        transformOrigin: '20px 46px',
      }}
    >
      {/* 0. Generous Hitbox Target for effortless click capture */}
      <div 
        data-pin="true"
        className="absolute -inset-3 rounded-full cursor-pointer z-10 pointer-events-auto"
        onClick={(e) => {
          e.stopPropagation();
          onClick?.(e);
        }}
        onMouseDown={(e) => {
          e.stopPropagation();
        }}
        onTouchStart={(e) => {
          e.stopPropagation();
        }}
      />

      {/* 1. Piercing Contact Ring at the needle entry point */}
      <div
        className="absolute w-2 h-2 rounded-full border border-black/50 bg-black/30 pointer-events-none"
        style={{
          left: '20px',
          top: '46px',
          transform: 'translate(-50%, -50%)',
        }}
      />

      {/* 2. Authentic Pushpin Body (PNG Pin Image with Vector Fallback) */}
      <div
        className="absolute inset-0 pointer-events-auto cursor-pointer"
        style={{
          transform: currentAngle === 'angled-left' 
            ? 'rotate(-18deg)' 
            : currentAngle === 'angled-right' 
            ? 'rotate(18deg)' 
            : currentAngle === 'top-steep' 
            ? 'rotate(-8deg) scaleY(0.92)' 
            : undefined,
          transformOrigin: '20px 46px',
        }}
      >
        {!imgError ? (
          <div className="relative w-full h-full flex items-center justify-center">
            <img
              src={pinImages[currentImgIndex]}
              onError={handleImgError}
              alt={`Pin #${pinNumber}`}
              draggable={false}
              className={`w-full h-full object-contain transition-all pointer-events-none select-none ${
                isSelected ? 'scale-110' : ''
              }`}
            />
            {/* Overlay badge with pin number / resolution check */}
            <div
              className={`absolute top-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full text-[10px] font-mono font-black flex items-center justify-center border pointer-events-none ${
                isResolved
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : isInProgress
                  ? 'bg-amber-600 text-white border-amber-400'
                  : 'bg-[#ea580c] text-white border-amber-300'
              }`}
              style={{
                minWidth: '18px',
                height: '18px',
                fontSize: pinNumber > 99 ? '8px' : '9.5px',
              }}
            >
              {isResolved ? '✓' : pinNumber}
            </div>
          </div>
        ) : (
          <svg
            viewBox="0 0 40 48"
            width="40"
            height="48"
            fill="none"
            className="transition-all"
          >
            <defs>
              <linearGradient id={`needle-grad-${pinNumber}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#94a3b8" />
                <stop offset="40%" stopColor="#f8fafc" />
                <stop offset="70%" stopColor="#cbd5e1" />
                <stop offset="100%" stopColor="#475569" />
              </linearGradient>
              <linearGradient id={`pinhead-grad-${pinNumber}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={highlightColor} />
                <stop offset="35%" stopColor={primaryColor} />
                <stop offset="85%" stopColor={darkColor} />
                <stop offset="100%" stopColor="#1e1b18" />
              </linearGradient>
              <linearGradient id={`pinbody-grad-${pinNumber}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={darkColor} />
                <stop offset="30%" stopColor={highlightColor} />
                <stop offset="70%" stopColor={primaryColor} />
                <stop offset="100%" stopColor={darkColor} />
              </linearGradient>
              <linearGradient id={`gloss-grad-${pinNumber}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M 18.5 28 L 20 46 L 21.5 28 Z"
              fill={`url(#needle-grad-${pinNumber})`}
              stroke="#334155"
              strokeWidth="0.4"
            />
            <ellipse cx="20" cy="27" rx="6" ry="2.2" fill={darkColor} />
            <ellipse cx="20" cy="26" rx="5.5" ry="1.8" fill={`url(#pinhead-grad-${pinNumber})`} />
            <path
              d="M 14.5 25 C 14.5 21, 16 17, 16 15 L 24 15 C 24 17, 25.5 21, 25.5 25 Z"
              fill={`url(#pinbody-grad-${pinNumber})`}
              stroke="#1c1917"
              strokeWidth="0.5"
            />
            <ellipse cx="20" cy="15" rx="8.5" ry="3" fill={darkColor} />
            <ellipse cx="20" cy="14" rx="8" ry="2.6" fill={`url(#pinhead-grad-${pinNumber})`} />
            <circle cx="20" cy="11" r="9.5" fill={`url(#pinhead-grad-${pinNumber})`} stroke="#1c1917" strokeWidth="0.6" />
            <ellipse cx="17.5" cy="7.5" rx="4" ry="2.2" fill={`url(#gloss-grad-${pinNumber})`} transform="rotate(-25 17.5 7.5)" />
            <text
              x="20"
              y={isResolved ? "14.5" : "14"}
              textAnchor="middle"
              fill="#ffffff"
              fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
              fontSize={pinNumber > 99 ? "7" : "8.5"}
              fontWeight="900"
              style={{
                textShadow: '0 1px 2px rgba(0,0,0,0.8)',
                pointerEvents: 'none',
                userSelect: 'none',
              }}
            >
              {isResolved ? '✓' : pinNumber}
            </text>
          </svg>
        )}
      </div>
    </div>
  );
};

