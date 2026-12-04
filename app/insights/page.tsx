import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { formatInsightDate } from "@/lib/insight-markdown";
import { getInsightPosts } from "@/lib/insights";
import { createPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "Insights",
  description:
    "Notes from real work — what Fahim learned building for agencies and small businesses. Fahim writes these himself, occasionally, with no fixed schedule.",
  path: "/insights",
});

export default function InsightsPage() {
  const posts = getInsightPosts();
  const structuredData =
    posts.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "Insights — Faisal Hossen",
          blogPost: posts.map((post) => ({
            "@type": "BlogPosting",
            headline: post.title,
            url: `/insights/${post.slug}`,
            ...(post.date ? { datePublished: post.date } : {}),
            author: { "@type": "Person", name: "Faisal Hossen" },
          })),
        }
      : null;

  return (
    <>
      <Header />
      <main id="main-content" className="insights-page">
        <section className="section-shell page-hero insights-hero">
          <p className="eyebrow">Insights</p>
          <h1>Notes from real work.</h1>
          <p className="page-hero-supporting">
            What Fahim learned building for agencies and small businesses — written by Fahim himself,
            occasionally, with no fixed schedule.
          </p>
        </section>
        <section className="section-shell insights-section">
          {posts.length === 0 ? (
            <div className="insights-empty">
              <h2>Insights coming soon.</h2>
              <p>
                Fahim writes these himself, from real work — so there is nothing here yet, and no post
                is promised on a schedule. When the first posts are ready, they will appear here.
              </p>
            </div>
          ) : (
            <ul className="insight-list">
              {posts.map((post) => {
                const date = formatInsightDate(post.date);
                return (
                  <li key={post.slug} className="insight-card">
                    <Link href={`/insights/${post.slug}`} className="insight-card-link">
                      <span className="insight-card-date">
                        {date ? <time dateTime={post.date}>{date}</time> : null}
                      </span>
                      <span className="insight-card-title">{post.title}</span>
                      <ArrowRight aria-hidden="true" size={18} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
      <Footer />
      {structuredData ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      ) : null}
    </>
  );
}
