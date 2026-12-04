// Production build with a strict hash CSP (Phase 03 CSP hardening).
// `pnpm run build` runs this file — plain `next build` is NOT enough,
// because the CSP hashes below come FROM the build output:
//
//   1. next build        (build ID is deterministic from source — see
//                          generateBuildId in next.config.ts — so this
//                          build's HTML is identical to build 2's)
//   2. generate hashes   (scripts/generate-csp-hashes.mjs reads the
//                          prerendered HTML and writes lib/csp-hashes.ts)
//   3. next build again  (bundles the real hash list into middleware)
//   4. verify            (hashes extracted from build 2 must equal the
//                          list in lib/csp-hashes.ts — proves the served
//                          pages match the CSP header; fails the build
//                          otherwise)
//
// If step 4 fails, the inline flight scripts changed between builds
// (e.g. a non-deterministic build input) and the hash CSP cannot be
// trusted — fix the cause, do not ship with 'unsafe-inline' silently.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextBin = path.join(repoRoot, "node_modules", ".bin", "next");

function run(command, args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: repoRoot,
      stdio: "inherit",
      env: { ...process.env, ...env },
    });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${command} ${args.join(" ")} exited ${code}`))));
  });
}

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://faisalhossen.com";
console.log("=== build 1/2 (hashes not yet generated) ===");
await run(nextBin, ["build"], { NEXT_PUBLIC_SITE_URL: siteUrl });
console.log("=== generate CSP hashes from build 1 ===");
await run(process.execPath, ["scripts/generate-csp-hashes.mjs", "--out", "lib/csp-hashes.ts"]);
console.log("=== build 2/2 (bundles the real hash list) ===");
await run(nextBin, ["build"], { NEXT_PUBLIC_SITE_URL: siteUrl });
console.log("=== verify build 2 hashes match the module ===");
await run(process.execPath, ["scripts/generate-csp-hashes.mjs", "--check", "lib/csp-hashes.ts"]);
console.log("=== build OK: hash CSP verified against the served pages ===");
