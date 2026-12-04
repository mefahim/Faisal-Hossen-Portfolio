import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { ReactElement, ReactNode } from "react";
import { getInsightDrafts, getInsightPost, getInsightPosts, getInsightSlugs } from "../lib/insights";
import { formatInsightDate, renderInsightBody, slugifyHeading } from "../lib/insight-markdown";
import { optimizedImageSrc } from "../lib/images";

/**
 * Minimal static-markup walker for the element tree renderInsightBody
 * returns. The suite runs under --conditions=react-server, where
 * react-dom/server is a stub that throws, so the test serializes the
 * tree itself: strings are HTML-escaped, elements render their tag
 * plus href/id attributes. It only needs to cover the tags the
 * constrained renderer can emit (h2/h3/p/ul/ol/li/blockquote/a/
 * code/strong/em) — enough to prove escaping and structure.
 */
function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function renderNode(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return escapeHtml(String(node));
  if (Array.isArray(node)) return node.map(renderNode).join("");
  const element = node as ReactElement<{ href?: string; id?: string; children?: ReactNode }>;
  if (typeof element.type !== "string") throw new Error(`unexpected element type: ${String(element.type)}`);
  const attrs: string[] = [];
  if (element.props.href) attrs.push(`href="${escapeHtml(element.props.href)}"`);
  if (element.props.id) attrs.push(`id="${escapeHtml(element.props.id)}"`);
  return `<${element.type}${attrs.length ? ` ${attrs.join(" ")}` : ""}>${renderNode(element.props.children)}</${element.type}>`;
}

function renderToHtml(nodes: ReactNode[]): string {
  return nodes.map(renderNode).join("");
}

describe("insights loader stub (Phase 03)", () => {
  it("publishes no posts while every file is a draft", () => {
    assert.deepEqual(getInsightPosts(), []);
  });

  it("keeps the example draft flagged as a draft", () => {
    const drafts = getInsightDrafts();
    const example = drafts.find((post) => post.slug === "every-control-has-to-really-work");
    assert.ok(example, "example draft should exist");
    assert.equal(example?.draft, true);
    assert.equal(example?.title, "Every control has to really work");
  });

  it("reads the draft body by slug but never lists it as published", () => {
    const post = getInsightPost("every-control-has-to-really-work");
    assert.ok(post, "draft should be readable by slug");
    assert.equal(post?.draft, true);
    assert.match(post?.body ?? "", /Dead or fake controls destroy trust/);
    assert.ok(!getInsightPosts().some((item) => item.slug === "every-control-has-to-really-work"));
  });

  it("lists the draft slug for static params and rejects path tricks", () => {
    assert.ok(getInsightSlugs().includes("every-control-has-to-really-work"));
    assert.equal(getInsightPost("../insights"), null);
    assert.equal(getInsightPost("no-such-post"), null);
    assert.equal(getInsightPost("EVERY-CONTROL"), null);
  });
});

describe("constrained insight markdown (Phase 04)", () => {
  it("renders headings, lists, blockquote and paragraphs — and demotes # to h2", () => {
    const { sections, content } = renderInsightBody(
      "# Title line\n\nIntro paragraph.\n\n## First section\n\n- one\n- two\n\n> A quote.\n",
    );
    assert.deepEqual(sections, [
      { id: "title-line", label: "Title line" },
      { id: "first-section", label: "First section" },
    ]);
    const html = renderToHtml(content);
    assert.match(html, /<h2 id="title-line">Title line<\/h2>/);
    assert.match(html, /<h2 id="first-section">First section<\/h2>/);
    assert.doesNotMatch(html, /<h1/);
    assert.match(html, /<p>Intro paragraph\.<\/p>/);
    assert.match(html, /<ul><li>one<\/li><li>two<\/li><\/ul>/);
    assert.match(html, /<blockquote><p>A quote\.<\/p><\/blockquote>/);
  });

  it("never emits script, style attributes or raw HTML — hostile markup stays inert text", () => {
    const { content } = renderInsightBody(
      "<script>alert(1)</script>\n\n<img src=x onerror=alert(2)>\n\n[click](javascript:alert(3))\n\n[ok](/work)\n",
    );
    const html = renderToHtml(content);
    assert.doesNotMatch(html, /<script/i);
    assert.doesNotMatch(html, /<img/i);
    assert.doesNotMatch(html, /javascript:/i);
    assert.doesNotMatch(html, /style=/i);
    // The hostile markup survives only as escaped text, never as a tag
    // or attribute (the word "onerror" inside escaped text is inert).
    assert.match(html, /&lt;img src=x onerror=alert\(2\)&gt;/);
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.match(html, /<a href="\/work">ok<\/a>/);
  });

  it("formats frontmatter dates and never invents one", () => {
    assert.equal(formatInsightDate("2026-12-04"), "4 December 2026");
    assert.equal(formatInsightDate(""), "");
    assert.equal(formatInsightDate("not-a-date"), "");
    assert.equal(slugifyHeading("Every control has to really work!"), "every-control-has-to-really-work");
  });
});

describe("optimised project images", () => {
  it("maps the three known project PNGs to their WebP derivatives", () => {
    assert.equal(optimizedImageSrc("/assets/projects/peoria-hardwood-floors.png"), "/assets/projects/peoria-hardwood-floors.webp");
    assert.equal(optimizedImageSrc("/assets/projects/nicola.png"), "/assets/projects/nicola.webp");
    assert.equal(optimizedImageSrc("/assets/projects/ai-flooring-visualizer.png"), "/assets/projects/ai-flooring-visualizer.webp");
  });

  it("passes CMS/media URLs and unknown paths through unchanged", () => {
    assert.equal(optimizedImageSrc("/api/media/abc-123"), "/api/media/abc-123");
    assert.equal(optimizedImageSrc("/assets/about/portrait-profile.png"), "/assets/about/portrait-profile.png");
    assert.equal(optimizedImageSrc(undefined), undefined);
  });
});
