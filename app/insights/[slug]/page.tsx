import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { InsightPost } from "@/components/site/InsightPost";
import { getInsightPost, getInsightSlugs } from "@/lib/insights";
import { createPageMetadata } from "@/lib/metadata";

type InsightPageProps = {
  params: Promise<{ slug: string }>;
};

/** Published posts plus the draft(s) kept for layout verification — the
 *  index and sitemap never advertise drafts; the draft route exists only
 *  with its DRAFT banner and robots:noindex (see InsightPost). */
export function generateStaticParams() {
  return getInsightSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: InsightPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getInsightPost(slug);
  if (!post) {
    return { title: "Post not found", robots: { index: false, follow: false } };
  }
  if (post.draft) {
    // Drafts still get their own OG tags (the page exists for layout
    // verification), but robots:noindex keeps them out of search.
    return {
      ...createPageMetadata({
        title: `DRAFT — ${post.title}`,
        description: "Draft sample layout, not a published post.",
        path: `/insights/${post.slug}`,
        type: "article",
      }),
      robots: { index: false, follow: false },
    };
  }
  return createPageMetadata({
    title: post.title,
    description: post.title,
    path: `/insights/${post.slug}`,
    type: "article",
  });
}

export default async function InsightPostPage({ params }: InsightPageProps) {
  const { slug } = await params;
  const post = getInsightPost(slug);
  if (!post) notFound();

  const structuredData = post.draft
    ? null
    : {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: post.title,
        ...(post.date ? { datePublished: post.date } : {}),
        author: { "@type": "Person", name: "Faisal Hossen" },
      };

  return (
    <>
      <Header />
      <InsightPost post={post} />
      <Footer />
      {structuredData ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      ) : null}
    </>
  );
}
