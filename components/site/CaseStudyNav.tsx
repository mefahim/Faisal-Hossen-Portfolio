"use client";

import { useEffect, useState } from "react";

export type CaseStudyNavItem = { id: string; label: string };

/** Sticky section nav for case studies (Phase 02 mockup). Tapping a chip
 * smooth-scrolls to the section; the chip for the section currently in
 * view is highlighted. Reduced motion turns the smooth scroll into an
 * instant jump (the global CSS already forces scroll-behavior: auto). */
export function CaseStudyNav({ items, ariaLabel = "Case study sections" }: { items: CaseStudyNavItem[]; ariaLabel?: string }) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);
    if (sections.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveId(entry.target.id);
        }
      },
      { rootMargin: "-25% 0px -65% 0px" },
    );
    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;
  return (
    <nav className="case-study-nav" aria-label={ariaLabel}>
      <div className="case-study-nav-inner">
        {items.map((item) => (
          <a key={item.id} href={`#${item.id}`} className={item.id === activeId ? "is-active" : undefined} aria-current={item.id === activeId ? "true" : undefined}>
            {item.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
