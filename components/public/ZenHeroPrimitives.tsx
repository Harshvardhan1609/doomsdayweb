'use client';

import { useEffect, useState } from 'react';
import { useWorldStore } from '@/lib/world/store';

/**
 * ZEN-style video-filled monumental display typography strip (`aria-hidden` decorative
 * showcase paired cleanly with the accessible <h1> headline). Falls back cleanly to a subtle
 * metallic gradient under prefers-reduced-motion or Lite tier.
 */
export function VideoMaskedProtocolBanner() {
  const resolvedTier = useWorldStore((s) => s.resolvedTier);
  const [playVideo, setPlayVideo] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const id = window.setTimeout(() => {
      setPlayVideo(!reduced && resolvedTier !== 'lite');
    }, 60);
    return () => window.clearTimeout(id);
  }, [resolvedTier]);

  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden rounded-[4px] border border-gold-500/35 bg-obsidian-950/90 px-3 py-2"
    >
      <div className="relative flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.22em] text-emerald-300/90 uppercase">
        <span>PROTOCOL // 24–25 DEC 2026</span>
        <span className="text-gold-400">JODHPUR</span>
      </div>
      <div className="relative mt-1 flex items-center justify-center overflow-hidden rounded-[2px] bg-obsidian-950 py-1.5">
        {playVideo && (
          <video
            src="/worlds/throne-incursion-loop.mp4"
            poster="/worlds/throne-poster.webp"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-80 contrast-125"
          />
        )}
        <div
          className="relative z-10 w-full select-none text-center font-display text-[28px] leading-none font-bold tracking-[0.28em] uppercase sm:text-[36px]"
          style={{
            color: playVideo ? '#FFFFFF' : '#F3E6C7',
            mixBlendMode: playVideo ? 'difference' : 'normal',
            textShadow: '0 0 24px rgba(31, 184, 90, 0.35)',
          }}
        >
          INCURSION
        </div>
      </div>
    </div>
  );
}

/**
 * Dual-row opposing velocity marquee ribbon (ZEN agency style), cleanly decorative (`aria-hidden`)
 * and paused on hover or disabled under prefers-reduced-motion.
 */
const MARQUEE_ROW_A = [
  '24-HR HACKATHON',
  'LINE FOLLOWER ROBOTICS',
  'AI & IDEAS LAB',
  'VALORANT ARENA',
  'JODHPUR STEPWELL SANCTUARY',
  'COSPLAY & POP-CULTURE',
];

const MARQUEE_ROW_B = [
  '24 MARKETPLACE BAYS',
  'DOOM ARMY VOLUNTEERS',
  'SCHOOL & COLLEGE TROPHY',
  'STAGE & ACOUSTIC ARTS',
  'EMPTY THRONE PROTOCOL',
  'INSTITUTION DELEGATIONS',
];

export function DualVelocityMarquee() {
  return (
    <section
      aria-hidden="true"
      className="zen-marquee-container relative overflow-hidden border-y border-gold-500/25 bg-obsidian-950/85 py-3.5 select-none"
    >
      <div className="zen-marquee-track-left flex items-center gap-6">
        {[...MARQUEE_ROW_A, ...MARQUEE_ROW_A].map((item, i) => (
          <span
            key={`a-${i}`}
            className="inline-flex items-center gap-6 font-mono text-xs tracking-[0.22em] text-gold-300 uppercase whitespace-nowrap"
          >
            <span>{item}</span>
            <span className="h-1.5 w-1.5 rotate-45 bg-emerald-400" />
          </span>
        ))}
      </div>
      <div className="zen-marquee-track-right mt-2 flex items-center gap-6">
        {[...MARQUEE_ROW_B, ...MARQUEE_ROW_B].map((item, i) => (
          <span
            key={`b-${i}`}
            className="inline-flex items-center gap-6 font-mono text-[11px] tracking-[0.22em] text-emerald-300/90 uppercase whitespace-nowrap"
          >
            <span>{item}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-gold-500/80" />
          </span>
        ))}
      </div>
    </section>
  );
}

/**
 * ZEN staggered letter-roll hover label helper keeping accessible text intact via sr-only + aria-hidden layers.
 */
export function ZenRollText({ text }: { text: string }) {
  const chars = Array.from(text);
  return (
    <span className="zen-roll-trigger relative inline-flex items-center">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="inline-flex overflow-hidden leading-tight">
        {chars.map((ch, idx) => (
          <span
            key={`${idx}-${ch}`}
            className="relative inline-block overflow-hidden"
          >
            <span
              className="zen-roll-char block transition-transform duration-300 ease-out"
              style={{ transitionDelay: `${Math.min(idx * 18, 220)}ms` }}
            >
              {ch === ' ' ? '\u00A0' : ch}
            </span>
            <span
              className="zen-roll-char absolute top-full left-0 block transition-transform duration-300 ease-out"
              style={{ transitionDelay: `${Math.min(idx * 18, 220)}ms` }}
            >
              {ch === ' ' ? '\u00A0' : ch}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
