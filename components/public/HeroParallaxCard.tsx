'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useWorldStore } from '@/lib/world/store';

interface HeroParallaxCardProps {
  posterSrc: string;
  videoSrc: string;
  posterAlt: string;
  children?: ReactNode;
}

/**
 * Interactive 3D perspective cursor-tilt + magnetic rim spotlight showcase for the
 * Sovereign Sanctuary Throne video/poster. Renders static <img> in SSR, JS-disabled,
 * and prefers-reduced-motion modes; progressively upgrades to muted looping video on active tiers.
 */
export function HeroParallaxCard({
  posterSrc,
  videoSrc,
  posterAlt,
  children,
}: HeroParallaxCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const resolvedTier = useWorldStore((s) => s.resolvedTier);
  const [allowVideo, setAllowVideo] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && resolvedTier !== 'lite') {
      const id = window.setTimeout(() => setAllowVideo(true), 80);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(() => setAllowVideo(false), 0);
    return () => window.clearTimeout(id);
  }, [resolvedTier]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
    const rotY = (px - 0.5) * 14;
    const rotX = (0.5 - py) * 10;
    el.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`;
    if (glareRef.current) {
      glareRef.current.style.opacity = '1';
      glareRef.current.style.background = `radial-gradient(420px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(31, 184, 90, 0.24), rgba(199, 180, 132, 0.14) 38%, transparent 70%)`;
    }
  }

  function handlePointerLeave() {
    const el = cardRef.current;
    if (el) {
      el.style.transform = 'perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
  }

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="group relative overflow-hidden rounded-[4px] border border-gold-500/45 bg-obsidian-950/90 shadow-[0_24px_60px_rgba(0,0,0,0.65)] transition-transform duration-300 ease-out will-change-transform"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-obsidian-950">
        {/* Always SSR-rendered 2D poster for instant LCP & JS-disabled fallback */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={posterSrc}
          alt={posterAlt}
          width={960}
          height={540}
          fetchPriority="high"
          className="block h-full w-full object-cover"
        />

        {/* Progressive muted looping Gemini/Veo incursion video overlay on animated tiers */}
        {allowVideo && (
          <video
            src={videoSrc}
            poster={posterSrc}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-95 transition-transform duration-700 group-hover:scale-[1.03]"
          />
        )}

        {/* Magnetic cursor rim spotlight */}
        <div
          ref={glareRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian-950/75 via-transparent to-emerald-950/20"
        />
      </div>

      {children}
    </div>
  );
}
