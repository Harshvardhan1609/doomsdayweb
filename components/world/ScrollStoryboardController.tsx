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
  const setScrollVelocity = useWorldStore((s) => s.setScrollVelocity);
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
          let decayHandle: number | null = null;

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
              if (!conditions?.reduced) {
                const normVel = Math.max(-1, Math.min(1, self.getVelocity() / 2200));
                setScrollVelocity(normVel);
                if (decayHandle) window.cancelAnimationFrame(decayHandle);
                const stepDecay = () => {
                  const cur = useWorldStore.getState().scrollVelocity;
                  if (Math.abs(cur) < 0.015) {
                    setScrollVelocity(0);
                    return;
                  }
                  setScrollVelocity(cur * 0.86);
                  decayHandle = window.requestAnimationFrame(stepDecay);
                };
                decayHandle = window.requestAnimationFrame(stepDecay);
              }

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

          // Multi-layer GSAP scrubbed depth parallax across marked DOM layers (off in reduced-motion)
          if (!conditions?.reduced) {
            const parallaxEls = gsap.utils.toArray<HTMLElement>('[data-parallax-speed]');
            for (const el of parallaxEls) {
              const speed = Number.parseFloat(el.dataset.parallaxSpeed ?? '0') || 0;
              const yOffset = Math.round(speed * (conditions?.desktop ? 46 : 22));
              gsap.fromTo(
                el,
                { y: yOffset, force3D: true },
                {
                  y: -yOffset,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: el,
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: true,
                  },
                },
              );
            }
          }

          return () => {
            if (decayHandle) window.cancelAnimationFrame(decayHandle);
          };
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
