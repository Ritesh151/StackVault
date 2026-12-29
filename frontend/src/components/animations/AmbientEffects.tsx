'use client';

import { useEffect, useRef } from 'react';

/**
 * Subtle pointer-reactive radial illumination on desktop fine-pointer devices.
 * Updates CSS custom properties directly via rAF to avoid React re-renders.
 */
export function AmbientEffects() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
    if (prefersReducedMotion || !hasFinePointer) return;

    let rafId: number | null = null;
    let latestX = 50;
    let latestY = 24;

    function handlePointerMove(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return;
      latestX = (event.clientX / window.innerWidth) * 100;
      latestY = (event.clientY / window.innerHeight) * 100;

      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        if (glowRef.current) {
          glowRef.current.style.setProperty('--pointer-x', `${latestX.toFixed(2)}%`);
          glowRef.current.style.setProperty('--pointer-y', `${latestY.toFixed(2)}%`);
        }
      });
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-95 transition-opacity duration-300"
      style={{
        background:
          'radial-gradient(640px circle at var(--pointer-x, 54%) var(--pointer-y, 28%), rgba(34, 100, 209, 0.11), rgba(30, 52, 75, 0.07) 42%, transparent 74%)',
      }}
    />
  );
}
