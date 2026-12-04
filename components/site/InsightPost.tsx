import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { InsightPost } from "@/lib/insights";
import { formatInsightDate, renderInsightBody } from "@/lib/insight-markdown";
import { CaseStudyNav } from "./CaseStudyNav";
import { ReadingProgress } from "./ReadingProgress";

/**
 * Insight post page body (Phase 04). Same reading experience as a case
 * study (EXPERIENCE_DIRECTION.md §3.4): reading-progress bar, sticky
 * section nav when the post has sections, 44px touch targets via the
 * shared .case-study-nav styles, reduced-motion respected by the global
 * CSS, dark theme via the shared tokens.
 *
 * DRAFT posts render with a visible DRAFT banner and are never presented
 * as published: the index never lists them, the sitemap never includes
 * them, and their metadata is robots:noindex. The banner is the only
 * reason a draft has a public route at all — layout verification until
 * Fahim's real posts arrive; remove it when they do.
 */
export function InsightPost({ post }: { post: InsightPost }) {
  const { sections, content } = renderInsightBody(post.body);
  const date = formatInsightDate(post.date);
  return (
    <main id="main-content" className="insight-post-page">
      <ReadingProgress />
      <section className="section-shell insight-post-hero">
        <Link className="back-link" href="/insights">
          <ArrowLeft aria-hidden="true" size={16} /> Back to Insights
        </Link>
        {post.draft ? (
          <p className="insight-draft-banner" role="note">
            <strong>DRAFT — sample layout, not a published post.</strong> This post is a draft outline
            written from the Phase 02 plan. It will be removed or replaced when Fahim writes his real posts.
          </p>
        ) : null}
        <p className="eyebrow">Insights</p>
        <h1>{post.title}</h1>
        <p className="insight-post-meta">
          {date ? <time dateTime={post.date}>{date}</time> : null}
          <span aria-hidden="true"> · </span>
          <span>By Faisal Hossen</span>
        </p>
      </section>
      {sections.length > 0 ? <CaseStudyNav items={sections} ariaLabel="Post sections" /> : null}
      <section className="section-shell insight-post-section">
        <article className="insight-body">{content}</article>
      </section>
      <section className="section-shell insight-post-footer">
        <Link className="insight-post-cta" href="/contact">
          <span>Want work like this? Get in touch</span>
          <ArrowRight aria-hidden="true" size={20} />
        </Link>
      </section>
    </main>
  );
}
