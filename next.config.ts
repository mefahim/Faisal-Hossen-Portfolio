import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: "standalone",
  outputFileTracingIncludes: {
    "/*": ["./node_modules/react-dom/**/*"],
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        // HSTS: 2 years, all subdomains, preload-ready. The site is already
        // HTTPS-only (Hostinger forces HTTP -> HTTPS), so this only hardens it.
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      ],
    }];
  },
  async redirects() {
    return [
      // www -> apex canonical host (P0). This fires in Next.js when the
      // Host header reaching the app is www.faisalhossen.com. If Hostinger
      // Nginx strips or rewrites the host before proxying, this rule never
      // sees "www" and the redirect must ALSO be set in hPanel (Domains ->
      // Redirects, or the Nginx vhost) — verify live with
      // `curl -I https://www.faisalhossen.com/` after deploy; do not
      // claim the www redirect is live until that returns a 301 to apex.
      {
        source: "/:path*",
        has: [{ type: "host", value: "www\\.faisalhossen\\.com" }],
        destination: "https://faisalhossen.com/:path*",
        permanent: true,
      },
      // Short slug -> canonical project slug (P1, SEO spec §2 item 8).
      { source: "/work/peoria", destination: "/work/peoria-hardwood-floors", permanent: true },
    ];
  },
};

// NOTE: Content-Security-Policy is NOT set here. It needs a fresh nonce per
// request, so it lives in middleware.ts, which sets it on both the request
// headers (so Next.js 15.5 applies the nonce to its own inline scripts and
// to next/script tags, including the GA4 init script) and the response
// headers (so the browser enforces it). A static CSP in next.config would
// have no nonce and would break GA4 / Next.js inline scripts.

export default nextConfig;
