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
// FIXED-POINT LOOP (2026-12-04, Hostinger deploy failure): the
// single-attempt flow above failed on Hostinger with --check exit 1
// (26 missing + 24 extra script hashes) even though it converges
// locally (measured: build 1 and build 2 HTML byte-identical, CHECK
// OK). The hash list itself cannot be the driver — measured locally,
// changing 11 hashes in lib/csp-hashes.ts leaves the prerendered HTML
// byte-identical (the list only reaches the middleware bundle, and the
// inline flight scripts do not embed it). The divergence on the host
// is therefore a build-to-build environmental flake (cold vs warm
// `.next/cache`, font-CSS fetch, or DB reachability at build time —
// the work pages read the database during static generation, with a
// file fallback). Instead of trusting one attempt, steps 2–4 now loop
// to a FIXED POINT: each iteration regenerates the list from the
// latest build output, rebuilds, and re-verifies, up to MAX_ATTEMPTS
// times. The loop stops the moment --check passes against the FINAL
// build output, so the shipped middleware bundle always carries the
// hash list that matches the shipped HTML. If it never converges, the
// build still fails loudly (exit 1) rather than shipping a stale
// header — fix the cause, do not ship with 'unsafe-inline' silently.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nextBin = path.join(repoRoot, "node_modules", ".bin", "next");

// Upper bound on fixed-point attempts. Each attempt is one full
// `next build` (~13–30 s); 5 attempts is a few minutes at most on a
// slow host. Locally the loop converges on attempt 1.
const MAX_ATTEMPTS = 5;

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

// Like run(), but resolves false instead of rejecting on non-zero exit
// (used for the --check step, whose failure is an expected retry signal).
function tryRun(command, args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: repoRoot,
      stdio: "inherit",
      env: { ...process.env, ...env },
    });
    child.on("error", reject);
    child.on("exit", (code) => resolve(code === 0));
  });
}

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://faisalhossen.com";
console.log("=== build 1 (hashes not yet generated) ===");
await run(nextBin, ["build"], { NEXT_PUBLIC_SITE_URL: siteUrl });

let converged = false;
for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
  console.log(`=== generate CSP hashes from build ${attempt} (attempt ${attempt}/${MAX_ATTEMPTS}) ===`);
  await run(process.execPath, ["scripts/generate-csp-hashes.mjs", "--out", "lib/csp-hashes.ts"]);
  console.log(`=== rebuild (attempt ${attempt}/${MAX_ATTEMPTS}) ===`);
  await run(nextBin, ["build"], { NEXT_PUBLIC_SITE_URL: siteUrl });
  console.log(`=== verify final build hashes match the module (attempt ${attempt}/${MAX_ATTEMPTS}) ===`);
  converged = await tryRun(process.execPath, ["scripts/generate-csp-hashes.mjs", "--check", "lib/csp-hashes.ts"]);
  if (converged) break;
  console.log(
    `--- attempt ${attempt}/${MAX_ATTEMPTS} did not converge: the inline scripts changed between builds; ` +
      `regenerating from the latest output and rebuilding ---`,
  );
}

if (!converged) {
  throw new Error(
    `CSP hash verification did not converge after ${MAX_ATTEMPTS} attempts: ` +
      `the prerendered HTML keeps changing between consecutive builds, so the hash CSP cannot be trusted. ` +
      `Do not ship with 'unsafe-inline' — find the non-deterministic build input (font-CSS fetch, ` +
      `database read during static generation, or build cache state) and fix it.`,
  );
}
console.log("=== build OK: hash CSP verified against the served pages ===");
