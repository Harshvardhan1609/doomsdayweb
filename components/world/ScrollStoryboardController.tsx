'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { triggerNullGlitch, useWorldStore } from '@/lib/world/store';

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function ScrollStoryboardController() {
  const containerRef = useRef<HTMLDivElement>(null);
  const fractureGlitchFiredRef = useRef(false);
  const setScrollProgress = useWorldStore((s) => s.setScrollProgress);
  const setPointerParallax = useWorldStore((s) => s.setPointerParallax);

  // Native GSAP ScrollTrigger master progress + desktop/mobile matchMedia + automatic cleanup
  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop: '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
          mobile: '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
          reduced: '(prefers-reduced-motion: reduce)',
        },
        (ctx) => {
          const conditions = ctx.conditions;
          const root = document.getElementById('storyboard-root') ?? document.documentElement;

          ScrollTrigger.create({
            trigger: root,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
            onUpdate: (self) => {
              // Keep data loading & form input independent of camera movement
              const activeTag = document.activeElement?.tagName;
              if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
                return;
              }
              setScrollProgress(self.progress);

              if (!conditions?.reduced && self.progress >= 0.15 && self.progress <= 0.27) {
                if (!fractureGlitchFiredRef.current) {
                  fractureGlitchFiredRef.current = true;
                  triggerNullGlitch('fracture-chapter', 450);
                }
              } else if (self.progress < 0.12) {
                fractureGlitchFiredRef.current = false;
              }
            },
          });
        },
      );

      return () => {
        mm.revert();
        ScrollTrigger.getAll().forEach((t) => t.kill());
      };
    },
    { scope: containerRef },
  );

  // Subtle desktop cursor parallax input for #worlds half-ring
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (window.innerWidth < 768) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      setPointerParallax(nx, ny);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [setPointerParallax]);

  return <div ref={containerRef} className="hidden" aria-hidden="true" />;
}
