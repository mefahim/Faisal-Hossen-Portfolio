import type { MetadataRoute } from "next";
import { projects as fileProjects } from "@/content/projects";
import { getInsightPosts } from "@/lib/insights";
import { getPublishedProjectDates, getPublishedProjects } from "@/lib/server/content/public";

/**
 * Real last-modified dates for the static public pages, taken from the
 * git commit that last changed each page file (never invented):
 *   /            app/page.tsx        2026-12-04 5a777a6
 *   /work        app/work/page.tsx   2026-12-04 5a777a6
 *   /about       app/about/page.tsx  2026-12-04 5a777a6
 *   /contact     app/contact/page.tsx 2026-12-04 5a777a6
 *   /services    app/services/page.tsx 2026-12-04 5a777a6
 *   /now         app/now/page.tsx    2026-12-04 5a777a6
 *   /privacy     app/privacy/page.tsx 2026-12-04 5a777a6
 *   /insights    app/insights/page.tsx 2026-12-04 (Phase 04 — created this day)
 * Published Insight posts use their own frontmatter date as lastmod;
 * drafts are never in the sitemap.
 * When a page file changes, update its date here to that change's date.
 * (Previous values, kept for the record: / and /work 2026-10-15,
 * /about and /contact 2026-10-14 — all four files changed in 5a777a6.)
 */
const STATIC_LAST_MODIFIED: Record<string, Date> = {
  "/": new Date("2026-12-04T16:30:03+06:00"),
  "/work": new Date("2026-12-04T16:30:03+06:00"),
  "/about": new Date("2026-12-04T16:30:03+06:00"),
  "/contact": new Date("2026-12-04T16:30:03+06:00"),
  "/services": new Date("2026-12-04T16:30:03+06:00"),
  "/now": new Date("2026-12-04T16:30:03+06:00"),
  "/privacy": new Date("2026-12-04T16:30:03+06:00"),
  "/insights": new Date("2026-12-04T21:20:00+06:00"),
};

/**
 * Real publish dates for the file-backed projects: all three slugs were
 * introduced together in content/projects.ts, commit 5bf0d41, 2026-10-08.
 * Used only when the database holds no published_at for a project
 * (getPublishedProjectDates covers the database mode).
 */
const FILE_PROJECT_LAST_MODIFIED: Record<string, Date> = {
  "peoria-hardwood-floors": new Date("2026-10-08T03:03:32+00:00"),
  nicola: new Date("2026-10-08T03:03:32+00:00"),
  "ai-flooring-visualizer": new Date("2026-10-08T03:03:32+00:00"),
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const [projects, dates] = await Promise.all([getPublishedProjects(), getPublishedProjectDates()]);
  const projectSlugs = projects.length ? projects.map((project) => project.slug) : fileProjects.map((project) => project.slug);
  // Published Insight posts only — drafts are never advertised.
  const insightPosts = getInsightPosts();
  const paths = ["/", "/work", "/about", "/contact", "/services", "/now", "/privacy", "/insights", ...projectSlugs.map((slug) => `/work/${slug}`), ...insightPosts.map((post) => `/insights/${post.slug}`)];
  return paths.map((path) => {
    const slug = path.startsWith("/work/") ? path.slice("/work/".length) : null;
    const insightSlug = path.startsWith("/insights/") ? path.slice("/insights/".length) : null;
    const insight = insightSlug ? insightPosts.find((post) => post.slug === insightSlug) : undefined;
    const lastModified = slug
      ? (dates.get(slug) ?? FILE_PROJECT_LAST_MODIFIED[slug])
      : insight?.date
        ? new Date(`${insight.date}T00:00:00+06:00`)
        : STATIC_LAST_MODIFIED[path];
    return { url: origin ? `${origin}${path}` : path, ...(lastModified ? { lastModified } : {}) };
  });
}
