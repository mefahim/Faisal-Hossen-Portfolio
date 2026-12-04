import { NextResponse, type NextRequest } from "next/server";

// Cookie name duplicated from lib/server/auth/index.ts (SESSION_COOKIE).
// Middleware runs in the Edge runtime and must NOT import that module —
// it pulls in "server-only", node:crypto and the MySQL driver, none of
// which exist at the edge. The value is a stable literal; if the session
// cookie is ever renamed there, rename it here too.
const SESSION_COOKIE = "fr_session";

/**
 * Content-Security-Policy.
 *
 * NOTE (2026-12-04, QA finding): this used to be a per-request nonce CSP.
 * The nonce design cannot work here: Next.js 15 middleware nonces only
 * reach pages rendered at request time. Static/SSG pages (/, /about,
 * /contact, /services, /now, /privacy, /work/[slug]) are prerendered at
 * build time with no request and therefore no nonce in their HTML — yet
 * the response still carried a nonce-only script-src, so the browser
 * blocked every inline script and the pages rendered completely blank
 * (29 CSP violations on /, no header/h1 in the live DOM; stripping the
 * CSP header made / render fully — see phase03 qa-report.md §7).
 * The fix is to drop the nonce and allow 'unsafe-inline' in script-src
 * only, keeping every other directive as strict as before. Pages stay
 * static (no force-dynamic) — making them dynamic just to save the nonce
 * would trade away the prerendering the site is built on.
 *
 * Directives, and why each source is there:
 * - script-src: 'self' (Next.js chunks), 'unsafe-inline' (Next.js inline
 *   scripts + GA4 init — see note above), googletagmanager.com (gtag.js),
 *   google-analytics.com (GA4 tag scripts). No new external hosts.
 * - style-src: 'self' + fonts.googleapis.com (next/font/google CSS).
 *   'unsafe-inline' is retained for now because inline <style>/style
 *   usage across the app has not been runtime-audited (e.g. the motion
 *   library); tighten after a CSP-report-only trial.
 * - img-src: 'self' + data: (next/image blur placeholders, inline SVG),
 *   GA hosts (tracking beacons).
 * - font-src: 'self' + fonts.gstatic.com (next/font/google files).
 * - connect-src: 'self' + GA hosts incl. region1.google-analytics.com
 *   (GA4 collection endpoint).
 * - frame-src 'none' + frame-ancestors 'none': the site embeds nothing
 *   and must not be framed (matches X-Frame-Options: DENY).
 * - object-src 'none', base-uri 'self', form-action 'self' (the contact
 *   form posts to /api/contact), upgrade-insecure-requests.
 *
 * Media API responses (/api/media/*) set their own stricter CSP
 * (default-src 'none'; sandbox) and are excluded from this middleware by
 * the matcher below, so the two policies never stack.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: https://www.googletagmanager.com https://www.google-analytics.com",
  "font-src 'self' https://fonts.gstatic.com",
  "connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://region1.google-analytics.com",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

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

  // Static CSP (no nonce — see the comment at the top of this file):
  // the policy is the same for every request, so it is set on the
  // response only. No request-header mutation, no per-request nonce.
  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", CSP);
  return response;
}

export const config = {
  // Everything except API routes (own CSP / JSON), Next.js internals,
  // and static asset files. Covers pages, /faisals-room/*, /sitemap.xml
  // and /robots.txt.
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)"],
};
