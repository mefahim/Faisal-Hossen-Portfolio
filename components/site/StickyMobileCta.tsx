"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

/** Sticky mobile CTA (Phase 02 experience direction §3.2). Mobile only:
 * contact stays one tap away no matter how far the page is scrolled.
 * Hidden on /contact itself and on the admin area. The spacer after the
 * footer keeps footer content from ever sitting under the bar. */
export function StickyMobileCta() {
  const pathname = usePathname();
  if (pathname === "/contact" || pathname?.startsWith("/faisals-room") || pathname?.startsWith("/api")) {
    return null;
  }
  return (
    <>
      <div className="sticky-mobile-cta" role="region" aria-label="Contact shortcut">
        <span>Have a problem worth solving?</span>
        <Link className="button button-primary" href="/contact">
          Start a project
        </Link>
      </div>
      <div className="sticky-mobile-cta-spacer" aria-hidden="true" />
    </>
  );
}
