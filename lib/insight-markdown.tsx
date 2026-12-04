/**
 * Constrained Markdown renderer for Insight posts (Phase 04).
 *
 * Deliberately NOT a full MDX pipeline: there is no MDX tooling in the
 * deps, and the posts Fahim writes use only simple Markdown (headings,
 * paragraphs, lists, blockquotes, bold/italic/code/links). This renderer
 * covers exactly that subset and nothing else:
 *
 *  - It builds React elements directly — content is never injected as
 *    HTML, so React's escaping makes raw HTML in a post render as inert
 *    text instead of markup.
 *  - It emits NO <script>, NO inline style attributes, and NO event
 *    handlers, so the hash-only CSP on public pages stays valid and the
 *    build's hash flow cannot diverge on post content.
 *  - Links are allow-listed to same-site paths ("/...") and http(s)
 *    URLs; anything else (javascript:, data:, ...) renders as plain
 *    text with no href.
 *  - A body-level "# " heading is demoted to <h2>: the page already
 *    renders the frontmatter title as the single <h1>.
 *
 * If a future post ever needs tables, images, or embeds, that is a
 * deliberate extension of this file — not a silent MDX dependency.
 */
import type { ReactNode } from "react";
import { createElement } from "react";

export type InsightSection = { id: string; label: string };

export function slugifyHeading(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "section";
}

type InlineSegment = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  href?: string;
};

const INLINE_PATTERN = /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\))/g;

function isSafeHref(href: string): boolean {
  return /^(\/(?!\/)|https?:\/\/[^\s"'<>]+$)/.test(href);
}

function parseInline(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(INLINE_PATTERN)) {
    const start = match.index ?? 0;
    if (start > lastIndex) segments.push({ text: text.slice(lastIndex, start) });
    const token = match[0];
    if (token.startsWith("**")) {
      segments.push({ text: token.slice(2, -2), bold: true });
    } else if (token.startsWith("*")) {
      segments.push({ text: token.slice(1, -1), italic: true });
    } else if (token.startsWith("`")) {
      segments.push({ text: token.slice(1, -1), code: true });
    } else {
      const labelEnd = token.indexOf("]");
      const label = token.slice(1, labelEnd);
      const href = token.slice(labelEnd + 2, -1);
      if (isSafeHref(href)) segments.push({ text: label, href });
      else segments.push({ text: label });
    }
    lastIndex = start + token.length;
  }
  if (lastIndex < text.length) segments.push({ text: text.slice(lastIndex) });
  return segments;
}

function renderInline(segments: InlineSegment[], keyPrefix: string): ReactNode[] {
  return segments.map((segment, index) => {
    const key = `${keyPrefix}-${index}`;
    if (segment.href) {
      const external = /^https?:\/\//.test(segment.href);
      return createElement(
        "a",
        { key, href: segment.href, ...(external ? { target: "_blank", rel: "noreferrer" } : {}) },
        segment.text,
      );
    }
    if (segment.code) return createElement("code", { key }, segment.text);
    if (segment.bold) return createElement("strong", { key }, segment.text);
    if (segment.italic) return createElement("em", { key }, segment.text);
    return segment.text;
  });
}

export type RenderedInsightBody = {
  /** h2 sections (body "# " is demoted to h2) — drives the sticky nav. */
  sections: InsightSection[];
  content: ReactNode[];
};

/** Render the markdown body of one Insight post into React elements. */
export function renderInsightBody(body: string): RenderedInsightBody {
  const sections: InsightSection[] = [];
  const content: ReactNode[] = [];
  const lines = body.split(/\r?\n/);
  let key = 0;
  let i = 0;

  function pushParagraph(textLines: string[]) {
    const text = textLines.join(" ").trim();
    if (!text) return;
    content.push(createElement("p", { key: `p-${key++}` }, renderInline(parseInline(text), `p-${key}`)));
  }

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      // "# " is demoted to h2 (the page title is the h1); "## " stays h2.
      const level = heading[1].length === 3 ? "h3" : "h2";
      const label = heading[2].trim();
      const id = slugifyHeading(label);
      if (level === "h2") sections.push({ id, label });
      content.push(
        createElement(level, { key: `h-${key++}`, id }, renderInline(parseInline(label), `h-${key}`)),
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      const text = quoteLines.join(" ").trim();
      if (text) {
        content.push(
          createElement("blockquote", { key: `q-${key++}` }, createElement("p", { key: `q-${key}-p` }, renderInline(parseInline(text), `q-${key}`))),
        );
      }
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i += 1;
      }
      content.push(
        createElement(
          "ul",
          { key: `ul-${key++}` },
          items.map((item, index) =>
            createElement("li", { key: `ul-${key}-li-${index}` }, renderInline(parseInline(item), `ul-${key}-li-${index}`)),
          ),
        ),
      );
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      content.push(
        createElement(
          "ol",
          { key: `ol-${key++}` },
          items.map((item, index) =>
            createElement("li", { key: `ol-${key}-li-${index}` }, renderInline(parseInline(item), `ol-${key}-li-${index}`)),
          ),
        ),
      );
      continue;
    }

    // Paragraph: consecutive non-blank, non-block lines.
    const paraLines: string[] = [];
    while (i < lines.length) {
      const next = lines[i].trim();
      if (!next) break;
      if (/^#{1,3}\s+/.test(next) || next.startsWith(">") || /^[-*]\s+/.test(next) || /^\d+\.\s+/.test(next)) break;
      paraLines.push(next);
      i += 1;
    }
    pushParagraph(paraLines);
  }

  return { sections, content };
}

/** Format a frontmatter date ("2026-12-04") for display. Returns "" for
 *  a missing or unparseable date — never an invented date. */
export function formatInsightDate(date: string): string {
  if (!date) return "";
  const parsed = new Date(`${date}T00:00:00+06:00`);
  if (Number.isNaN(parsed.getTime())) return "";
  // Explicit Asia/Dhaka: a frontmatter date is a Dhaka calendar date,
  // and the host timezone must never shift it to the previous day.
  return parsed.toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric" });
}
