import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/site/Button";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { Reveal } from "@/components/site/Reveal";
import { createPageMetadata } from "@/lib/metadata";
import { applyPublishedSeo } from "@/lib/server/content/metadata";

/**
 * Now page — first version (Phase 02 content plan §4).
 * Dated honestly: the "last updated" date is the day this version was
 * written. Only verified items are listed; learning/reading sections are
 * Fahim's to add. If this page grows more than a month old, it should be
 * updated or temporarily removed — a stale /now is worse than none.
 */
const LAST_UPDATED = "4 December 2026";

export async function generateMetadata(): Promise<Metadata> {
  const fallback = createPageMetadata({
    title: "Now — What Faisal Hossen is working on",
    description: "What Faisal Hossen is building and focused on right now, last updated 4 December 2026.",
    path: "/now",
  });
  return applyPublishedSeo("/now", fallback);
}

export default async function NowPage() {
  return (
    <>
      <Header />
      <main id="main-content" className="page-shell now-page">
        <section className="section-shell page-hero">
          <Reveal>
            <p className="eyebrow"><span className="status-dot" aria-hidden="true" /> Now / what I&apos;m working on</p>
            <h1>Now.</h1>
            <p className="page-hero-supporting">A short, dated note on what I&apos;m building and focused on — updated monthly, and removed rather than left stale.</p>
            <p className="now-updated"><span className="status-dot" aria-hidden="true" /> Last updated: {LAST_UPDATED}</p>
          </Reveal>
        </section>

        <section className="section-shell now-section" aria-labelledby="now-building-title">
          <div className="section-rail">
            <span className="eyebrow">01 / building</span>
            <span className="rail-rule" aria-hidden="true" />
            <span className="rail-caption">The main thing, right now.</span>
          </div>
          <div className="now-main">
            <Reveal>
              <p className="eyebrow">Building</p>
              <h2 id="now-building-title">This site, <em>as a product.</em></h2>
              <p>Rebuilding faisalhossen.com as a proper platform: new Services, Now and Privacy pages, a working Insights setup, and a mobile-first refresh of the public pages — white-label development for agencies, conversion-focused websites for small businesses.</p>
              <p className="now-note">Learning and reading notes will appear here when they are added. No schedule, no location, and no client details are ever published on this page.</p>
            </Reveal>
          </div>
        </section>

        <section className="section-shell now-section" aria-labelledby="now-focus-title">
          <div className="section-rail">
            <span className="eyebrow">02 / focus</span>
            <span className="rail-rule" aria-hidden="true" />
            <span className="rail-caption">Where the attention goes.</span>
          </div>
          <div className="now-main">
            <Reveal>
              <p className="eyebrow">Focus</p>
              <h2 id="now-focus-title">Client work, <em>first.</em></h2>
              <p>Day to day, the focus is client work: overflow WordPress and web development for agencies, and websites for small businesses that need to turn visitors into enquiries.</p>
              <div className="section-action">
                <Button href="/work">See the work <ArrowRight aria-hidden="true" size={16} /></Button>
                <Button href="/contact" variant="secondary">Start a project</Button>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
