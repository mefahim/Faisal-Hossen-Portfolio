import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { ProjectGrid } from "@/components/site/ProjectGrid";
import { Reveal } from "@/components/site/Reveal";
import { createPageMetadata } from "@/lib/metadata";
import { getPublishedPage, getPublishedProjects, getSection } from "@/lib/server/content/public";
import { applyPublishedSeo } from "@/lib/server/content/metadata";
import { hasMinimumCardContent } from "@/lib/project-render";

export async function generateMetadata(): Promise<Metadata> {
  const fallback = createPageMetadata({ title: "Selected Work", description: "A selection of verified project notes covering web experiences, reusable systems, and interactive product work.", path: "/work" });
  return applyPublishedSeo("/work", fallback);
}

export default async function WorkPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const [allProjects, page] = await Promise.all([getPublishedProjects(), getPublishedPage("/work")]);
  // Only cards with minimum valid content are rendered.
  const projects = allProjects.filter(hasMinimumCardContent);
  // Categories driven by actual published data, never hardcoded — with counts.
  const categoryCounts = new Map<string, number>();
  for (const p of projects) {
    const c = p.category?.trim();
    if (c) categoryCounts.set(c, (categoryCounts.get(c) ?? 0) + 1);
  }
  const categories = [...categoryCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const activeCategory = category && categoryCounts.has(category) ? category : null;
  const visible = activeCategory ? projects.filter((p) => p.category === activeCategory) : projects;
  const hero = getSection(page, "hero");
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Selected Work — Faisal Hossen",
    description: "A selection of verified project notes covering web experiences, reusable systems, and interactive product work.",
    hasPart: visible.map((project) => ({ "@type": "CreativeWork", name: project.title, description: project.summary, url: `/work/${project.slug}` })),
  };
  return (
    <>
      <Header />
      <main id="main-content" className="page-shell work-page">
        <section className="section-shell page-hero">
          <Reveal>
            <p className="eyebrow"><span className="status-dot" aria-hidden="true" /> Selected work / project notes</p>
            <h1>{typeof hero.heading === "string" ? hero.heading : "A few problems I've helped make clearer."}</h1>
            <p className="page-hero-supporting">{typeof hero.supporting === "string" ? hero.supporting : "Three project stories from the available source material. No invented numbers, testimonials, or outcomes — just the problem, the implementation, and the experience it was designed to create."}</p>
          </Reveal>
        </section>
        <section className="section-shell work-index-section" aria-labelledby="work-index-title">
          <div className="section-rail">
            <span className="eyebrow">01 / the index</span>
            <span className="rail-rule" aria-hidden="true" />
            <span className="rail-caption">The useful details are in the notes.</span>
          </div>
          <div className="section-main">
            <Reveal>
              <div className="work-index-heading">
                <div><p className="eyebrow">Three directions</p><h2 id="work-index-title">Different surfaces.<br /><em>Same standard.</em></h2></div>
                <p>From a clearer flooring website to an editable therapist experience and an AI product flow, each project starts with understanding what people need to do next.</p>
              </div>
            </Reveal>
            {categories.length > 1 && (
              <div className="work-filter-block">
                <nav aria-label="Filter projects by category" className="work-category-filter">
                  <Link
                    href="/work"
                    aria-current={!activeCategory ? "page" : undefined}
                    className={!activeCategory ? "is-active" : undefined}
                  >
                    All <span className="filter-count" aria-hidden="true">{projects.length}</span>
                  </Link>
                  {categories.map(([c, count]) => (
                    <Link
                      key={c}
                      href={`/work?category=${encodeURIComponent(c)}`}
                      aria-current={activeCategory === c ? "page" : undefined}
                      className={activeCategory === c ? "is-active" : undefined}
                    >
                      {c} <span className="filter-count" aria-hidden="true">{count}</span>
                    </Link>
                  ))}
                </nav>
                <p className="work-filter-status" role="status" aria-live="polite">
                  {activeCategory
                    ? `Showing ${visible.length} of ${projects.length} projects in “${activeCategory}”`
                    : `Showing all ${projects.length} projects`}
                </p>
              </div>
            )}
            {visible.length > 0 ? (
              <Reveal delay={0.08}><ProjectGrid projects={visible} /></Reveal>
            ) : (
              <div role="status" className="work-no-results">
                <p>No projects found in this category yet.</p>
                <Link href="/work" className="room-button room-button-secondary">Show all projects</Link>
              </div>
            )}
          </div>
        </section>
        <section className="section-shell work-index-footer-note">
          <ArrowRight aria-hidden="true" size={18} />
          <p>Each project page keeps the source boundaries visible. If a result is not verified, it is not presented as a metric.</p>
        </section>
      </main>
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
    </>
  );
}
