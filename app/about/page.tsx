import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/site/Button";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import { createPageMetadata } from "@/lib/metadata";
import { applyPublishedSeo } from "@/lib/server/content/metadata";
import { getPublishedPage, getPublishedSettings, getSection } from "@/lib/server/content/public";

export async function generateMetadata(): Promise<Metadata> {
  const fallback = createPageMetadata({ title: "About Faisal Hossen", description: "About Faisal Hossen’s practical, independent approach to web development, product thinking, UX, AI, automation, and SEO.", path: "/about" });
  return applyPublishedSeo("/about", fallback);
}

export default async function AboutPage() {
  const [settings, page] = await Promise.all([getPublishedSettings(), getPublishedPage("/about")]);
  const { site, thinkingPrinciples } = settings;
  const hero = getSection(page, "hero");
  const pointOfView = getSection(page, "point-of-view");
  // Person block from content/site.ts values (via settings, which fall back
  // to those file values). No sameAs: social URLs are unverified.
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.name,
    jobTitle: site.label,
    description: site.supporting,
    knowsAbout: site.capabilities,
  };
  return (
    <>
      <Header />
      <main id="main-content" className="page-shell about-page">
        <section className="section-shell page-hero about-hero">
          <Reveal>
            <p className="eyebrow"><span className="status-dot" aria-hidden="true" /> About / how the work is shaped</p>
            <h1>{typeof hero.heading === "string" ? hero.heading : "Digital work should feel considered before it feels complicated."}</h1>
            <p className="page-hero-supporting">{typeof hero.supporting === "string" ? hero.supporting : "I'm an independent digital problem solver who combines web development, product thinking, UX, AI, automation, and SEO to make the next useful step clearer."}</p>
          </Reveal>
        </section>

        <section className="section-shell about-story-section" aria-labelledby="about-story-title">
          <div className="about-portrait-wrap">
            <Image src="/assets/about/portrait-profile.png" alt="Faisal Hossen in a black jacket portrait" fill sizes="(max-width: 800px) 100vw, 40vw" className="about-portrait" />
            <span className="photo-caption">The person behind the systems</span>
          </div>
          <div className="about-story-copy">
            <Reveal>
              <SectionHeading eyebrow="The point of view" title={typeof pointOfView.heading === "string" ? pointOfView.heading : "Start with the problem, not the platform."} body={typeof pointOfView.supporting === "string" ? pointOfView.supporting : site.supporting} />
            </Reveal>
            <Reveal delay={0.08}>
              <div className="about-copy-stack">
                <p>Good digital work does more than put information on a screen. It helps people understand what is happening, decide what matters, and move forward without unnecessary friction.</p>
                <p>The work can take the form of a website, a product flow, an AI-powered interaction, or a clearer information system. The shape changes with the problem; the standard stays practical, calm, and specific.</p>
                <div className="about-capability-note"><Check aria-hidden="true" size={17} /><span>{site.capabilities.join(" · ")}</span></div>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="section-shell about-principles-section" aria-labelledby="about-principles-title">
          <div className="section-rail">
            <span className="eyebrow">01 / working style</span>
            <span className="rail-rule" aria-hidden="true" />
            <span className="rail-caption">Simple principles, applied carefully.</span>
          </div>
          <div className="section-main">
            <Reveal><SectionHeading eyebrow="How I work" title="Clarity is a design decision." body="The goal is not to make every project look the same. It is to give every project a clearer reason for being." /></Reveal>
            <div className="about-principle-list">
              {thinkingPrinciples.map((principle, index) => (
                <Reveal key={principle.index} delay={index * 0.06}>
                  <article className="about-principle-row">
                    <span>{principle.index}</span>
                    <div><h2>{principle.title}</h2><p>{principle.body}</p></div>
                    <ArrowRight aria-hidden="true" size={18} />
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="section-shell about-links-section" aria-labelledby="about-links-title">
          <div><p className="eyebrow">Keep exploring</p><h2 id="about-links-title">See the work, or bring a problem.</h2></div>
          <div className="about-links-actions"><Button href="/work">Explore selected work</Button><Button href="/contact" variant="secondary">Go to contact</Button><Button href="/now" variant="text">See what I&apos;m working on now</Button></div>
        </section>
      </main>
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
    </>
  );
}
