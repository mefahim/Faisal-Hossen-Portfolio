import "server-only";
import { projects as fileProjects, type CmsProject } from "@/content/projects";
import { capabilities, contactDetails, problemStates, site, thinkingPrinciples } from "@/content/site";
import { getConfig } from "../config";
import { query } from "../db";
import { pageSchema, projectCmsSchema, projectSchema, seoSchema, settingsSchema } from "./repository";

/**
 * Build-time content pinning (Phase 03 CSP non-convergence fix,
 * 2026-12-04). `scripts/build.mjs` sets FH_BUILD_CONTENT=files for every
 * `next build`, so static generation NEVER touches the database: it
 * always uses the checked-in files. Without this, `getPublishedProjects`
 * (and the other getters below) consult a possibly-flaky database at
 * build time and silently fall back to the files when a read fails —
 * on the overloaded Hostinger host (load 36–51, 5s connect timeout)
 * a read can succeed on one build and time out on the next, so two
 * consecutive builds bake in different content, the prerendered HTML
 * differs, the CSP hashes never converge, and the build fails after
 * all 5 fixed-point attempts (Hostinger build 01a2414f). The public
 * pages are static — their content is fixed at build time either way —
 * and CONTENT_SOURCE=files is already the documented steady state, so
 * pinning the build to the verified files changes nothing when the
 * database and the files agree, and removes the flip when they do not.
 * The flag is set ONLY for the build processes; at runtime (dynamic
 * admin routes, API routes) the database is consulted exactly as
 * before. Trade-off, stated plainly: a change published to the
 * database alone will not appear on the public site until the
 * checked-in files are updated too.
 */
function buildUsesFiles(): boolean {
  return process.env.FH_BUILD_CONTENT === "files";
}

/** Resolve a `media:<uuid>` image reference to its public API URL. */
function resolveMediaImage(project: CmsProject): CmsProject {
  const resolve = (value: string | undefined): string | undefined =>
    value?.startsWith("media:") ? `/api/media/${value.slice("media:".length)}` : value;
  return {
    ...project,
    image: resolve(project.image) ?? project.image,
    heroImage: resolve(project.heroImage),
    gallery: project.gallery?.map((g) => ({ ...g, image: resolve(g.image) ?? g.image })),
  };
}

export async function getPublishedProjects(): Promise<CmsProject[]> {
  // Build-time pinning: never touch the database during `next build`
  // (see buildUsesFiles above). Returns exactly what the old fallback
  // returned, so output is identical whenever the database is absent.
  if (buildUsesFiles()) return fileProjects;
  // Dynamic Projects CMS: the database is the source of truth when it holds
  // published projects, regardless of CONTENT_SOURCE (which stays "files"
  // for pages/settings). Falls back to verified file content when the DB is
  // unreachable or holds no published projects.
  try {
    const rows = (
      await query<{ slug: string; published: unknown }>(
        "SELECT slug,published FROM projects WHERE status='published' ORDER BY position,slug"
      )
    ).rows;
    const parsed: CmsProject[] = [];
    for (const row of rows) {
      const result = projectCmsSchema.safeParse(row.published);
      if (!result.success) {
        console.error(`Published project failed schema checks and was skipped; verified file content remains active for it.`);
        continue;
      }
      parsed.push(resolveMediaImage(result.data));
    }
    if (parsed.length > 0) return parsed;
  } catch {
    console.error("Project database read failed; verified file content remains active.");
  }
  return fileProjects;
}
export async function getPublishedProject(slug: string): Promise<CmsProject | undefined> {
  return (await getPublishedProjects()).find((project) => project.slug === slug);
}
/**
 * Homepage projects: only published projects explicitly flagged
 * show_on_homepage, in homepage_position order. Falls back to all published
 * projects (existing homepage behavior) when none are flagged.
 */
export async function getHomepageProjects(): Promise<CmsProject[]> {
  // Build-time pinning (see buildUsesFiles above): file content only.
  if (buildUsesFiles()) return getPublishedProjects();
  try {
    const rows = (
      await query<{ slug: string; published: unknown }>(
        "SELECT slug,published FROM projects WHERE status='published' AND show_on_homepage=1 ORDER BY homepage_position,position,slug"
      )
    ).rows;
    const parsed: CmsProject[] = [];
    for (const row of rows) {
      const result = projectCmsSchema.safeParse(row.published);
      if (result.success) parsed.push(resolveMediaImage(result.data));
    }
    if (parsed.length > 0) return parsed;
  } catch {
    console.error("Homepage project database read failed; falling back to published projects.");
  }
  return getPublishedProjects();
}

export const fileSettings = { site, contactDetails, problemStates, thinkingPrinciples, capabilities };
export type PublicSettings = typeof fileSettings;
type CmsPage = { key: string; route: string; title: string; sections: { key: string; type: string; position: number; content: Record<string, unknown> }[] };
function databaseMode() { if (buildUsesFiles()) return false; try { const config = getConfig(); return config.CONTENT_SOURCE === "database" && Boolean(config.DATABASE_URL); } catch { console.error("Published content source configuration is invalid; verified file content remains active."); return false; } }
function warnFallback(type: string) { console.error(`Published ${type} failed completeness or schema checks; verified file content remains active.`); }
export async function getPublishedSettings(): Promise<PublicSettings> {
  if (!databaseMode()) return fileSettings;
  let row: { published: unknown } | undefined;
  try { row = (await query<{ published: unknown }>("SELECT published FROM site_settings WHERE id='default' AND status='published'")).rows[0]; }
  catch { console.error("Site settings database read failed; verified file content remains active."); return fileSettings; }
  if (!row?.published) return fileSettings;
  const parsed = settingsSchema.safeParse(row.published);
  if (!parsed.success) { warnFallback("site settings"); return fileSettings; }
  return parsed.data as PublicSettings;
}
export async function getPublishedPage(route: string): Promise<CmsPage | null> {
  if (!databaseMode()) return null;
  let row: { published: unknown } | undefined;
  try { row = (await query<{ published: unknown }>("SELECT published FROM pages WHERE route=$1 AND status='published'", [route])).rows[0]; }
  catch { console.error(`Published page read failed for ${route}; checked-in page content remains active.`); return null; }
  if (!row?.published) return null;
  const parsed = pageSchema.safeParse(row.published);
  if (!parsed.success) { warnFallback(`page ${route}`); return null; }
  return parsed.data as CmsPage;
}
export function getSection(page: CmsPage | null, key: string) { return page?.sections.find((section) => section.key === key)?.content ?? {}; }
export async function getPublishedSeo(route: string) {
  if (!databaseMode()) return null;
  let row: { published: unknown } | undefined;
  try { row = (await query<{ published: unknown }>("SELECT published FROM seo_metadata WHERE route=$1 AND status='published'", [route])).rows[0]; }
  catch { console.error(`Published SEO read failed for ${route}; checked-in metadata remains active.`); return null; }
  if (!row?.published) return null;
  const parsed = seoSchema.safeParse(row.published);
  if (!parsed.success) { warnFallback(`SEO metadata ${route}`); return null; }
  return parsed.data;
}
export async function getPublishedProjectDates(): Promise<Map<string, Date>> {
  if (!databaseMode()) return new Map();
  try {
    const rows = (await query<{ slug: string; published_at: Date | null }>("SELECT slug,published_at FROM projects WHERE status='published' AND published_at IS NOT NULL")).rows;
    return new Map(rows.map((row) => [row.slug, new Date(row.published_at!)]));
  } catch { return new Map(); }
}
export async function getPublishedNavigation(location: "header" | "footer" = "header") {
  // Phase 04 IA (UX_IA.md §1.2): header carries the six live public
  // sections — Home · Work · Services · About · Insights · Contact.
  // The footer carries Insights too, plus Now and Privacy, which stay
  // out of the header.
  const defaults = location === "header"
    ? [{ href: "/", label: "Home" }, { href: "/work", label: "Work" }, { href: "/services", label: "Services" }, { href: "/about", label: "About" }, { href: "/insights", label: "Insights" }, { href: "/contact", label: "Contact" }]
    : [{ href: "/work", label: "Work" }, { href: "/about", label: "About" }, { href: "/insights", label: "Insights" }, { href: "/contact", label: "Contact" }, { href: "/now", label: "Now" }, { href: "/privacy", label: "Privacy" }];
  if (!databaseMode()) return defaults;
  let rows: { published: Record<string, unknown> | null; visible: boolean }[];
  try { rows = (await query<{ published: Record<string, unknown> | null; visible: boolean }>("SELECT published,visible FROM navigation_items WHERE location=$1 AND status='published' ORDER BY position,id", [location])).rows; }
  catch { console.error("Navigation database read failed; existing public navigation remains active."); return defaults; }
  if (rows.length < defaults.length) return defaults;
  const links = rows.filter((row) => row.visible).map((row) => ({ label: row.published?.label, href: row.published?.href }));
  if (!links.length || links.some((link) => typeof link.label !== "string" || typeof link.href !== "string" || !/^\/(?!\/)/.test(link.href) || /^\/(?:admin|api|faisals-room)(?:\/|$)/i.test(link.href))) return defaults;
  return links as { label: string; href: string }[];
}
