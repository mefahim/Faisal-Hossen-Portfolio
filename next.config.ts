import { createHash } from "node:crypto";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";

import type { NextConfig } from "next";

// Deterministic build ID (Phase 03 CSP hardening). Next.js embeds the
// build ID in the first inline flight script of every page
// (`"b":"<buildId>"`), so a random build ID makes those scripts — and
// therefore their SHA-256 CSP hashes — change on every build (measured
// 2026-12-04: 10 of 142 hashes differed between two identical builds).
// The ID below is a hash of the build-affecting source files, so it is
// identical for identical source (the two builds in scripts/build.mjs
// produce identical HTML) and changes whenever the source changes (so
// `/_next/static/<buildId>/` URLs still cache-bust on deploy).
// Deliberately EXCLUDED: lib/csp-hashes.ts (regenerated between the two
// builds — including it would change the ID and defeat the point),
// .next, node_modules, .git, tests and docs (they do not affect the build).
function sourceBuildId(): string {
  const roots = ["app", "components", "lib", "public", "content", "scripts"];
  const files = ["middleware.ts", "next.config.ts", "package.json", "pnpm-lock.yaml", "tsconfig.json", "tailwind.config.ts", "postcss.config.mjs"];
  const hash = createHash("sha256");
  const addFile = (rel: string, abs: string) => {
    if (rel === "lib/csp-hashes.ts") return;
    hash.update(rel + "\0");
    hash.update(readFileSync(abs));
    hash.update("\0");
  };
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const abs = path.join(dir, entry.name);
      const rel = path.relative(process.cwd(), abs).split(path.sep).join("/");
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile()) addFile(rel, abs);
    }
  };
  for (const root of roots) {
    const abs = path.join(process.cwd(), root);
    if (existsSync(abs)) walk(abs);
  }
  for (const file of files) {
    const abs = path.join(process.cwd(), file);
    if (existsSync(abs)) addFile(file, abs);
  }
  return hash.digest("base64url").slice(0, 21);
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: "standalone",
  generateBuildId: async () => sourceBuildId(),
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
      // claim the www redirect is live until that returns a 308 to apex.
      // NOTE: `permanent: true` emits a 308 (not 301) in Next.js —
      // verified live in Phase 05 (www -> apex is 308).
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

// NOTE: Content-Security-Policy is NOT set here. It lives in
// middleware.ts, which sets it on the response. It used to be a
// per-request nonce policy, but middleware nonces cannot reach
// prerendered static pages, so a nonce-only script-src blanked them
// (QA 2026-12-04) — the policy is now a static string with
// 'unsafe-inline' in script-src only; see middleware.ts for the full
// reasoning. A static CSP in next.config would work the same way, but
// the policy stays in middleware next to the auth guard it shares the
// matcher with.

export default nextConfig;
