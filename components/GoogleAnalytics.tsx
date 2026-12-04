"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function TrackPageViews({ measurementId }: { measurementId: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isFirstRender = useRef(true);

  useEffect(() => {
    // Skip the initial mount: gtag('config') in the init script already
    // sends the first page_view. This prevents duplicate events.
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (typeof window.gtag !== "function") return;
    const query = searchParams?.toString();
    window.gtag("config", measurementId, {
      page_path: query ? `${pathname}?${query}` : pathname,
    });
  }, [pathname, searchParams, measurementId]);

  return null;
}

/**
 * GA4 client-side tracking via gtag.js.
 *
 * Renders nothing when measurementId is empty (env var unset) — the tag
 * is never loaded in that case. Uses next/script with afterInteractive
 * strategy per Next.js best practices.
 *
 * Page views:
 * - Initial load: gtag('config') sends page_view automatically.
 * - App Router client-side navigations: TrackPageViews sends one
 *   page_view per route change (first render skipped to avoid duplicates).
 */
export function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  if (!measurementId) return null;
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      {/* GA4 init (Phase 03 CSP hardening): external file
          (public/ga-init.js) so no inline script is needed — the strict
          hash CSP allows it via 'self'. The measurement ID travels as a
          data attribute, which ga-init.js reads itself. */}
      <Script id="ga4-init" src="/ga-init.js" data-ga-id={measurementId} strategy="afterInteractive" />
      <Suspense fallback={null}>
        <TrackPageViews measurementId={measurementId} />
      </Suspense>
    </>
  );
}
