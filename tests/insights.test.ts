import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getInsightDrafts, getInsightPosts } from "../lib/insights";
import { optimizedImageSrc } from "../lib/images";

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
