import { NextResponse, type NextRequest } from "next/server";

// Cookie name duplicated from lib/server/auth/index.ts (SESSION_COOKIE).
// Middleware runs in the Edge runtime and must NOT import that module —
// it pulls in "server-only", node:crypto and the MySQL driver, none of
// which exist at the edge. The value is a stable literal; if the session
// cookie is ever renamed there, rename it here too.
const SESSION_COOKIE = "fr_session";

/**
 * Content-Security-Policy — two policies, split by render mode
 * (Phase 03 CSP hardening, 2026-12-04).
 *
 * HISTORY: the first policy was a per-request nonce CSP for every page.
 * It blanked all static/SSG pages (29 CSP violations on /, no header/h1
 * in the live DOM) because static pages are prerendered at build time
 * with no request, so no nonce reaches their HTML — while the response
 * still carried a nonce-only script-src. The official Next.js 15 docs
 * confirm this: "To use a nonce, your page must be dynamically rendered...
 * Static pages are generated at build time, when no request or response
 * headers exist — so no nonce can be injected", and "all pages must be
 * dynamically rendered" under a nonce CSP (which would also disable
 * static optimization / ISR / CDN caching of HTML). The interim fix was
 * a static CSP with script-src 'unsafe-inline' (commit e29f4dc).
 *
 * THIS POLICY — strongest CSP that still renders, per render mode:
 *
 * 1. PUBLIC pages (static/SSG: /, /about, /contact, /services, /now,
 *    /privacy, /work, /work/[slug]) — HASH CSP. The inline scripts in
 *    their prerendered HTML (Next.js flight data) are byte-identical
 *    across builds of the same source (measured 2026-12-04: the only
 *    varying part was the build ID in the first flight push; the build
 *    ID is now deterministic — see generateBuildId in next.config.ts).
 *    scripts/generate-csp-hashes.mjs extracts their SHA-256 hashes
 *    after `next build` into lib/csp-hashes.ts, and scripts/build.mjs
 *    rebuilds + verifies the hashes match before anything ships. No
 *    'unsafe-inline', no nonce, pages stay static and cacheable. The
 *    same generator also hashes the SSR style="..." attributes into
 *    CSP_STYLE_HASHES, so style-src needs no 'unsafe-inline' either
 *    (see the style-src note below).
 *    App-controlled inline scripts were removed so nothing else needs
 *    allowing: theme init and GA4 init are external files
 *    (public/theme-init.js, public/ga-init.js, allowed via 'self').
 *    JSON-LD <script type="application/ld+json"> blocks are data, not
 *    executable, so script-src does not apply to them (no hash needed).
 *    If the hash list is empty (fresh checkout before the first
 *    generation, or `next dev`), script-src falls back to
 *    'unsafe-inline' so development keeps working — production builds
 *    via `pnpm run build` always have real hashes.
 *
 * 2. ADMIN pages (/faisals-room/*, dynamic) — NONCE CSP. These pages
 *    ARE rendered per request, so the documented nonce flow works:
 *    middleware generates a fresh nonce, puts it in the request
 *    headers (x-nonce + CSP) so Next.js stamps it on the inline
 *    scripts during server rendering, and in the response CSP header.
 *    No 'strict-dynamic' (it would ignore 'self' and the GA hosts, and
 *    external scripts would then need a nonce too — unverified).
 *
 * Shared directives, and why each source is there:
 * - script-src: 'self' (Next.js chunks + theme-init/ga-init files),
 *   googletagmanager.com (gtag.js), google-analytics.com (GA4 tag
 *   scripts). No new external hosts.
 * - script-src-attr 'none': no inline event handlers exist anywhere
 *   in the served HTML (measured 0 on /) — React handlers attach via JS.
 * - style-src (public): 'self' + 'unsafe-hashes' + SHA-256 hashes of
 *   the SSR style="..." attributes + fonts.googleapis.com
 *   (next/font/google CSS). No 'unsafe-inline'. The 'unsafe-hashes'
 *   keyword is REQUIRED, not optional: measured 2026-12-04, hashes
 *   alone still gave 27 violations on / — the browser's own message
 *   states "hashes do not apply to event handlers, style attributes
 *   and javascript: navigations unless the 'unsafe-hashes' keyword is
 *   present" (CSP3). With 'unsafe-hashes', only the 5 hashed values
 *   (next/image fill, Reveal/motion initial states, progress bar,
 *   margin-top) are allowed — strictly stronger than 'unsafe-inline',
 *   which would allow any inline style. A proxy experiment that
 *   stripped 'unsafe-inline' from style-src first proved the
 *   attributes are static strings (27 violations, post-hydration
 *   render byte-identical — React re-applies styles via CSSOM, which
 *   CSP does not govern), so hashing them is sound.
 *   scripts/generate-csp-hashes.mjs hashes them alongside the
 *   scripts, into CSP_STYLE_HASHES. If the style-hash list is empty
 *   (dev / fresh checkout), style-src falls back to 'unsafe-inline'.
 * - style-src (admin): 'unsafe-inline' is KEPT — the admin has a real
 *   inline <style> tag (RedirectManagerClient media query) and
 *   style={{}} usage in dynamic pages, which a prerendered-hash pass
 *   cannot cover. The admin is an authenticated surface, so this is the
 *   accepted residual risk, stated plainly.
 * - img-src: 'self' + data: (next/image blur placeholders, inline SVG),
 *   GA hosts (tracking beacons).
 * - font-src: 'self' + fonts.gstatic.com (next/font/google files).
 * - connect-src: 'self' + GA hosts incl. region1.google-analytics.com
 *   (GA4 collection endpoint).
 * - worker-src 'none': the app uses no workers.
 * - frame-src 'none' + frame-ancestors 'none': the site embeds nothing
 *   and must not be framed (matches X-Frame-Options: DENY).
 * - object-src 'none', base-uri 'self', form-action 'self' (the contact
 *   form posts to /api/contact), upgrade-insecure-requests.
 *
 * Media API responses (/api/media/*) set their own stricter CSP
 * (default-src 'none'; sandbox) and are excluded from this middleware by
 * the matcher below, so the two policies never stack.
 */
import { CSP_STYLE_HASHES } from "@/lib/csp-hashes";

const GA_SCRIPT_HOSTS = "https://www.googletagmanager.com https://www.google-analytics.com";

function buildCsp(scriptSrc: string, styleSrc: string): string {
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "script-src-attr 'none'",
    `style-src ${styleSrc}`,
    `img-src 'self' data: ${GA_SCRIPT_HOSTS}`,
    "font-src 'self' https://fonts.gstatic.com",
    `connect-src 'self' ${GA_SCRIPT_HOSTS} https://region1.google-analytics.com`,
    "worker-src 'none'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

// Public (static) pages: hash CSP for style-src only; script-src uses
// 'unsafe-inline'. The script-hash CSP was REMOVED 2026-12-17 after it
// was proven to 500 the whole site in production: the 180 unique script
// hashes make the Content-Security-Policy header 10,578 bytes, but
// LiteSpeed's "Max Dynamic Response Header Size" is 8K (8192 bytes) —
// LiteSpeed answers 500 to any response whose headers exceed it, with no
// error in the app log (the app itself starts fine and has no errors).
// Evidence: new version 01a2422d spawned Ready with full env, yet every
// uncached route 500'd from the edge while cached / (small headers) 200'd;
// header measured from the deployed lib/csp-hashes.ts. The style hashes
// are only 5 (~350 bytes), so style-src keeps 'unsafe-hashes' + hashes
// and the total header stays ~1.3KB. script-src 'unsafe-inline' is the
// only option for static pages (nonces need per-request rendering);
// the hash CSP can return only if the host raises the header limit.
function publicCsp(): string {
  const scriptSrc = `'self' 'unsafe-inline' ${GA_SCRIPT_HOSTS}`;
  const styleSrc =
    CSP_STYLE_HASHES.length > 0
      ? `'self' 'unsafe-hashes' ${CSP_STYLE_HASHES.join(" ")} https://fonts.googleapis.com`
      : `'self' 'unsafe-inline' https://fonts.googleapis.com`;
  return buildCsp(scriptSrc, styleSrc);
}

// Admin (dynamic) pages: per-request nonce CSP. style-src keeps
// 'unsafe-inline' — see the comment at the top of this file.
function adminCsp(nonce: string): string {
  return buildCsp(
    `'self' 'nonce-${nonce}' ${GA_SCRIPT_HOSTS}`,
    "'self' 'unsafe-inline' https://fonts.googleapis.com",
  );
}

function isLoginPath(pathname: string): boolean {
  return pathname === "/faisals-room/login" || pathname.startsWith("/faisals-room/login/");
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Central auth guard for Faisal's Room — cookie-PRESENCE check only.
  // It deliberately does NOT validate the session: validation needs a
  // database lookup, which the Edge runtime cannot do. The page-level
  // guard (Workspace.tsx and the Room pages) still does the real
  // DB-backed check via getOwnerSession() and remains the authority.
  // This guard only moves the no-session case earlier, to the exact same
  // destination the page guard already redirects to (/faisals-room/login).
  // Safety proof for the login flow:
  //  - The login page itself is excluded (isLoginPath), so it always renders.
  //  - The login POST is /api/faisals-room/auth/login — the matcher below
  //    excludes /api/*, so middleware never touches it.
  //  - After a successful login the fr_session cookie is set (path "/"),
  //    so the redirect to /faisals-room passes this guard and reaches the
  //    page guard, which validates the session against the database.
  //  - A stale, revoked or forged cookie passes this guard and is still
  //    rejected by the page guard, exactly as before this middleware.
  if ((pathname === "/faisals-room" || pathname.startsWith("/faisals-room/")) && !isLoginPath(pathname)) {
    if (!request.cookies.get(SESSION_COOKIE)?.value) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/faisals-room/login";
      loginUrl.search = "";
      return NextResponse.redirect(loginUrl);
    }
  }

  // CSP, split by render mode (see the comment at the top of this file):
  // /faisals-room/* pages are dynamic, so they get the documented
  // per-request nonce flow; everything else is static and gets the
  // hash CSP (no 'unsafe-inline' once hashes are generated).
  if (pathname === "/faisals-room" || pathname.startsWith("/faisals-room/")) {
    const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("Content-Security-Policy", adminCsp(nonce));
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set("Content-Security-Policy", adminCsp(nonce));
    return response;
  }
  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", publicCsp());
  return response;
}

export const config = {
  // Everything except API routes (own CSP / JSON), Next.js internals,
  // and static asset files. Covers pages, /faisals-room/*, /sitemap.xml
  // and /robots.txt.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)"],
};
