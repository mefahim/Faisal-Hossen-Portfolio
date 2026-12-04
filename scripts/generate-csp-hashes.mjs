// Generate SHA-256 CSP hashes for the executable inline scripts AND the
// SSR style="..." attribute values in the prerendered (static/SSG) HTML
// of the last `next build`.
// Usage:
//   node scripts/generate-csp-hashes.mjs [--out <path>] [--check <path>]
//   --out   write lib/csp-hashes.ts (default when no --check)
//   --check compare extracted hashes with an existing module file;
//           exit 0 on match, 1 on mismatch (used by scripts/build.mjs
//           to prove two consecutive builds produce identical hashes).
//
// Scripts — only executable inline scripts are hashed:
//   - <script> with no type, type="text/javascript" or type="module"
//   - type="application/ld+json" is a data block, NOT executed, so CSP
//     script-src does not apply to it — it is excluded.
//   - empty script bodies (external <script src> tags) are excluded.
// The hash is over the exact text between the tags, as the browser does.
//
// Styles — every non-empty style="..." attribute value in the same HTML
// is hashed (CSP hashes in style-src also allow matching style
// attributes, via the style-src-attr fallback). These come from
// next/image fill positioning, Reveal/motion initial states and progress
// bars — all static strings in the SSR HTML. Runtime style changes via
// CSSOM (element.style) are NOT governed by CSP and need no hash.
// <style> elements in public pages: none exist (the only one in the
// codebase is in the admin RedirectManagerClient, which uses the nonce
// policy and keeps 'unsafe-inline' in style-src).
//
// Which pages: every .html under .next/server/app (public static/SSG
// pages + _not-found). Dynamic routes (/faisals-room/*) have no
// prerendered HTML and are NOT covered — they get the nonce CSP in
// middleware instead (see middleware.ts).
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appDir = path.join(repoRoot, ".next", "server", "app");

async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(full);
    else if (entry.isFile() && entry.name.endsWith(".html")) yield full;
  }
}

const EXECUTABLE_TYPES = new Set(["", "text/javascript", "module"]);
const sha256 = (text) => "'sha256-" + createHash("sha256").update(text, "utf8").digest("base64") + "'";

export async function extractHashes() {
  const scriptHashes = new Set();
  const styleHashes = new Set();
  let files = 0;
  let scripts = 0;
  let styles = 0;
  for await (const file of htmlFiles(appDir)) {
    files++;
    const html = await readFile(file, "utf8");
    for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const attrs = m[1] || "";
      const body = m[2] || "";
      if (body.trim() === "") continue; // external <script src>
      const typeMatch = attrs.match(/type\s*=\s*["']([^"']+)["']/i);
      const type = (typeMatch?.[1] ?? "").toLowerCase();
      if (!EXECUTABLE_TYPES.has(type)) continue; // e.g. application/ld+json
      scripts++;
      scriptHashes.add(sha256(body));
    }
    for (const m of html.matchAll(/ style="([^"]*)"/g)) {
      const value = m[1];
      if (value.trim() === "") continue;
      styles++;
      styleHashes.add(sha256(value));
    }
  }
  return {
    scriptHashes: [...scriptHashes].sort(),
    styleHashes: [...styleHashes].sort(),
    files,
    scripts,
    styles,
  };
}

function listedHashes(moduleText, exportName) {
  const block = moduleText.match(new RegExp(`export const ${exportName}[^=]*=\\s*\\[([\\s\\S]*?)\\];`));
  if (!block) return [];
  return [...block[1].matchAll(/'(sha256-[A-Za-z0-9+/=]+)'/g)].map((m) => `'${m[1]}'`).sort();
}

const args = process.argv.slice(2);
const checkIdx = args.indexOf("--check");
const outIdx = args.indexOf("--out");

if (checkIdx !== -1 || outIdx === -1) {
  const { scriptHashes, styleHashes, files, scripts, styles } = await extractHashes();
  console.log(`scanned ${files} html files, ${scripts} executable inline scripts (${scriptHashes.length} unique), ${styles} style attributes (${styleHashes.length} unique)`);
  if (checkIdx !== -1) {
    const existing = await readFile(path.resolve(repoRoot, args[checkIdx + 1]), "utf8");
    const checkList = (name, extracted) => {
      const listed = listedHashes(existing, name);
      const missing = extracted.filter((h) => !listed.includes(h));
      const extra = listed.filter((h) => !extracted.includes(h));
      return { missing, extra };
    };
    const s = checkList("CSP_SCRIPT_HASHES", scriptHashes);
    const t = checkList("CSP_STYLE_HASHES", styleHashes);
    if (s.missing.length === 0 && s.extra.length === 0 && t.missing.length === 0 && t.extra.length === 0) {
      console.log("CHECK OK: extracted hashes match the module");
    } else {
      console.log(`CHECK FAILED: scripts missing ${s.missing.length} extra ${s.extra.length}; styles missing ${t.missing.length} extra ${t.extra.length}`);
      for (const h of [...s.missing, ...t.missing]) console.log("  missing:", h);
      for (const h of [...s.extra, ...t.extra]) console.log("  extra:", h);
      process.exit(1);
    }
  }
}

if (outIdx !== -1) {
  const outPath = path.resolve(repoRoot, args[outIdx + 1]);
  const { scriptHashes, styleHashes, files, scripts, styles } = await extractHashes();
  const content = `// AUTO-GENERATED by scripts/generate-csp-hashes.mjs — DO NOT EDIT BY HAND.
// Hashes of the executable inline scripts and SSR style="..." attribute
// values in the prerendered HTML of the last build (run via
// \`pnpm run build\`, which regenerates this file). Middleware uses these
// in script-src / style-src for public (static) pages, so no
// 'unsafe-inline' is needed there. Dynamic admin pages (/faisals-room/*)
// use a per-request nonce instead — see middleware.ts.
export const CSP_SCRIPT_HASHES: readonly string[] = ${JSON.stringify(scriptHashes, null, 2)};
export const CSP_STYLE_HASHES: readonly string[] = ${JSON.stringify(styleHashes, null, 2)};
`;
  await writeFile(outPath, content);
  console.log(`wrote ${outPath} (${scriptHashes.length} script + ${styleHashes.length} style hashes from ${files} files, ${scripts} scripts, ${styles} style attributes)`);
}
