"use client";

import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
};

/**
 * Read the reduced-motion preference directly from matchMedia.
 *
 * (Phase 04, measured 2026-12-04 — do NOT switch this back to motion's
 * useReducedMotion: in motion 12.43 that hook captures its value with
 * useState(prefersReducedMotion.current) at mount, and on this site the
 * mounted value stays null/false through hydration, so the hook returns
 * falsy even with prefers-reduced-motion: reduce emulated — verified in
 * a headless browser against the production build, where all 22 home
 * Reveals stayed at inline opacity:0. Reading matchMedia in an effect
 * after hydration returns the real value.)
 */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    function onChange(event: MediaQueryListEvent) {
      setReduced(event.matches);
    }
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/**
 * Scroll reveal (transform + opacity only, max 18px, stagger via delay).
 *
 * Reduced motion (measured 2026-12-04 — the old version hid ALL home
 * content for prefers-reduced-motion users): the previous code set
 * initial={false} + whileInView={undefined} when reduced, but the SSR
 * HTML already carried inline opacity:0, and nothing ever animated it
 * back — 22 home sections stayed invisible after scrolling to the
 * bottom. Reduced motion now renders a plain div, so content is never
 * hidden; motion users keep the reveal.
 */
export function Reveal({ children, className = "", delay = 0 }: RevealProps) {
  const shouldReduceMotion = usePrefersReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
