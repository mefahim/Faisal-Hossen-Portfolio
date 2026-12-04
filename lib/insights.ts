/**
 * Insights loader stub (Phase 03 — capability only).
 *
 * Insights launches in Phase 04. Until then there is no /insights route
 * and nothing here is linked from any public page. This module only reads
 * the frontmatter of files in content/insights/ so Phase 04 can build the
 * index on top of it. Drafts are never returned as published posts.
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

export type InsightPostMeta = {
  slug: string;
  title: string;
  date: string;
  draft: boolean;
};

const INSIGHTS_DIR = join(process.cwd(), "content", "insights");

function parseFrontmatter(source: string): Record<string, string> {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fields: Record<string, string> = {};
  if (!match) return fields;
  for (const line of match[1].split(/\r?\n/)) {
    const separator = line.indexOf(":");
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim().replace(/^["']|["']$/g, "");
    if (key) fields[key] = value;
  }
  return fields;
}

export function getInsightPosts(): InsightPostMeta[] {
  if (!existsSync(INSIGHTS_DIR)) return [];
  const posts: InsightPostMeta[] = [];
  for (const file of readdirSync(INSIGHTS_DIR)) {
    if (!file.endsWith(".mdx") && !file.endsWith(".md")) continue;
    const fields = parseFrontmatter(readFileSync(join(INSIGHTS_DIR, file), "utf8"));
    const slug = file.replace(/\.(mdx|md)$/, "");
    posts.push({
      slug,
      title: fields.title ?? slug,
      date: fields.date ?? "",
      draft: fields.draft === "true",
    });
  }
  return posts
    .filter((post) => !post.draft)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getInsightDrafts(): InsightPostMeta[] {
  if (!existsSync(INSIGHTS_DIR)) return [];
  return getAllInsightMeta().filter((post) => post.draft);
}

function getAllInsightMeta(): InsightPostMeta[] {
  const posts: InsightPostMeta[] = [];
  for (const file of readdirSync(INSIGHTS_DIR)) {
    if (!file.endsWith(".mdx") && !file.endsWith(".md")) continue;
    const fields = parseFrontmatter(readFileSync(join(INSIGHTS_DIR, file), "utf8"));
    posts.push({
      slug: file.replace(/\.(mdx|md)$/, ""),
      title: fields.title ?? file,
      date: fields.date ?? "",
      draft: fields.draft === "true",
    });
  }
  return posts;
}
