'use client';

import type { PassId } from '@/lib/config/passes';

/**
 * Bespoke original 2:3 vertical artwork scenes per Saga Pass tier (brand-kit §8).
 * - Day: night Jodhpur skyline
 * - Two-Day: dawn sky bridge over sandstone fort
 * - Competitor: lone generic silhouette on ramparts, back to camera (no cape, mask, or armour)
 * - Multi-Event: six zone discipline medallions arranged in a ring (NO six coloured gems)
 */
export function PassCardArtwork({ passId }: { passId: PassId }) {
  if (passId === 'day') {
    return (
      <svg viewBox="0 0 240 360" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="day-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#030806" />
            <stop offset="65%" stopColor="#0b1f17" />
            <stop offset="100%" stopColor="#102b22" />
          </linearGradient>
        </defs>
        <rect width="240" height="360" fill="url(#day-sky)" />
        {/* Crescent & night stars */}
        <circle cx="180" cy="70" r="18" fill="#c7b484" opacity="0.2" />
        <circle cx="52" cy="58" r="1.5" fill="#f3e6c7" />
        <circle cx="110" cy="42" r="1.5" fill="#2ee06f" />
        <circle cx="204" cy="112" r="1.5" fill="#f3e6c7" />
        {/* Night Jodhpur clocktower & stepwell skyline silhouettes */}
        <path
          d="M0 290 L30 290 L30 245 L58 245 L58 265 L95 265 L106 185 L120 155 L134 185 L145 265 L182 265 L182 232 L212 232 L212 290 L240 290 L240 360 L0 360 Z"
          fill="#07120e"
          stroke="#c7b484"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <line x1="20" y1="312" x2="220" y2="312" stroke="#1fb85a" strokeOpacity="0.45" strokeWidth="1.2" />
      </svg>
    );
  }

  if (passId === 'two_day') {
    return (
      <svg viewBox="0 0 240 360" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="dawn-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#07120e" />
            <stop offset="50%" stopColor="#0b4936" />
            <stop offset="100%" stopColor="#030806" />
          </linearGradient>
        </defs>
        <rect width="240" height="360" fill="url(#dawn-sky)" />
        {/* Dawn sky bridge of light over Mehrangarh ramparts */}
        <path
          d="M12 245 Q120 85 228 245"
          fill="none"
          stroke="#2ee06f"
          strokeWidth="4"
          strokeOpacity="0.8"
        />
        <path
          d="M24 252 Q120 108 216 252"
          fill="none"
          stroke="#c7b484"
          strokeWidth="1.6"
          strokeOpacity="0.7"
        />
        <path
          d="M0 285 L44 285 L55 245 L185 245 L196 285 L240 285 L240 360 L0 360 Z"
          fill="#07120e"
          stroke="#c7b484"
          strokeOpacity="0.55"
          strokeWidth="1.4"
        />
      </svg>
    );
  }

  if (passId === 'competitor') {
    return (
      <svg viewBox="0 0 240 360" className="h-full w-full" aria-hidden="true">
        <rect width="240" height="360" fill="#07120e" />
        {/* Gothic-Rajput lancet archway frame */}
        <path
          d="M45 310 L45 140 Q45 70 120 45 Q195 70 195 140 L195 310"
          fill="#0b4936"
          fillOpacity="0.35"
          stroke="#c7b484"
          strokeWidth="1.6"
        />
        {/* Rampart wall */}
        <rect x="0" y="275" width="240" height="85" fill="#030806" stroke="#c7b484" strokeOpacity="0.4" />
        {/* Generic hooded-free lone figure silhouette back to camera in everyday jacket */}
        <circle cx="120" cy="195" r="13" fill="#030806" stroke="#c7b484" strokeWidth="1.4" />
        <path
          d="M96 275 L102 222 Q120 212 138 222 L144 275 Z"
          fill="#030806"
          stroke="#c7b484"
          strokeWidth="1.4"
        />
      </svg>
    );
  }

  // Multi-Event: Six discipline architectural medallions in a ring (NOT six coloured gems)
  const angles = [0, 60, 120, 180, 240, 300];
  return (
    <svg viewBox="0 0 240 360" className="h-full w-full" aria-hidden="true">
      <rect width="240" height="360" fill="#07120e" />
      <circle cx="120" cy="175" r="68" fill="none" stroke="#c7b484" strokeWidth="1.5" strokeDasharray="4 4" />
      <circle cx="120" cy="175" r="34" fill="#0b4936" fillOpacity="0.45" stroke="#2ee06f" strokeWidth="1.4" />
      {angles.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const cx = Number((120 + Math.cos(rad) * 68).toFixed(2));
        const cy = Number((175 + Math.sin(rad) * 68).toFixed(2));
        return (
          <g key={deg}>
            <circle cx={cx} cy={cy} r="14" fill="#030806" stroke="#c7b484" strokeWidth="1.5" />
            <circle cx={cx} cy={cy} r="6" fill="none" stroke="#2ee06f" strokeWidth="1.2" />
          </g>
        );
      })}
    </svg>
  );
}
