import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, Info } from "lucide-react";
import { Button } from "@/components/site/Button";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { Reveal } from "@/components/site/Reveal";
import { createPageMetadata } from "@/lib/metadata";
import { applyPublishedSeo } from "@/lib/server/content/metadata";
import { getPublishedPage, getPublishedSettings, getSection } from "@/lib/server/content/public";

export async function generateMetadata(): Promise<Metadata> {
  const fallback = createPageMetadata({
    title: "Services — White-label development for agencies, websites for small businesses",
    description: "Two ways to work with Faisal Hossen: white-label WordPress and web development for agencies (custom quote), and scoped website packages for small businesses (starting from).",
    path: "/services",
  });
  return applyPublishedSeo("/services", fallback);
}

export default async function ServicesPage() {
  const [settings, page] = await Promise.all([getPublishedSettings(), getPublishedPage("/services")]);
  const { capabilities } = settings;
  const hero = getSection(page, "hero");
  return (
    <>
      <Header />
      <main id="main-content" className="page-shell services-page">
        <section className="section-shell page-hero">
          <Reveal>
            <p className="eyebrow"><span className="status-dot" aria-hidden="true" /> Services / two ways to work together</p>
            <h1>{typeof hero.heading === "string" ? hero.heading : "Two ways to work together."}</h1>
            <p className="page-hero-supporting">{typeof hero.supporting === "string" ? hero.supporting : "Agencies get white-label and overflow support. Small businesses get a complete website, start to finish. Either way, you get one person who owns the work."}</p>
          </Reveal>
        </section>

        <section className="section-shell services-section" aria-labelledby="agency-title">
          <div className="section-rail">
            <span className="eyebrow">01 / for agencies</span>
            <span className="rail-rule" aria-hidden="true" />
            <span className="rail-caption">Overflow work, delivered under your brand.</span>
          </div>
          <div className="services-main">
            <Reveal>
              <p className="eyebrow">White-label development</p>
              <h2 id="agency-title">Your overflow, <em>handled quietly.</em></h2>
              <p>When your team is full, I take on WordPress and web development under your agency&apos;s brand — same quality bar, same deadlines, no visible handoff. Your client stays your client.</p>
              <div className="services-price-note">
                <Info aria-hidden="true" size={17} />
                <p><strong>Custom quote.</strong> Agency work is priced per project, so your margin stays yours. Tell me the scope and I will quote it — no published rate card.</p>
              </div>
              <div className="services-package-list">
                <div className="services-package-row"><span>01</span><div><h3>Confidential by default</h3><p>Your client&apos;s name and details are never published or claimed. The work speaks through your agency, not through this site.</p></div></div>
                <div className="services-package-row"><span>02</span><div><h3>Deadline-aware</h3><p>Scope is agreed up front, and the delivery date is treated as part of the work — not as a hope.</p></div></div>
                <div className="services-package-row"><span>03</span><div><h3>Process you can show</h3><p>The case studies on this site show how the work is approached — problem first, then the build — so you know what your client is getting.</p></div></div>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="section-shell services-section" aria-labelledby="business-title">
          <div className="section-rail">
            <span className="eyebrow">02 / for small businesses</span>
            <span className="rail-rule" aria-hidden="true" />
            <span className="rail-caption">A complete website, start to finish.</span>
          </div>
          <div className="services-main">
            <Reveal>
              <p className="eyebrow">Scoped packages</p>
              <h2 id="business-title">A website that <em>does the job.</em></h2>
              <p>If your current website is unclear, out of date, or simply not bringing in enquiries, the fix is a scoped package — a clear scope, a clear price, and a site built to turn visitors into contacts.</p>
              <div className="services-price-note">
                <Info aria-hidden="true" size={17} />
                <p><strong>Starting from.</strong> Packages are priced per scope — tell me what you need and I will quote it. No fixed price list is published.</p>
              </div>
              <div className="services-package-list">
                <div className="services-package-row"><span>01</span><div><h3>Website</h3><p>A complete website, start to finish — structure, design, content and responsive behaviour included.</p></div></div>
                <div className="services-package-row"><span>02</span><div><h3>SEO + UX</h3><p>A better experience that is also easier to find, understand and trust.</p></div></div>
                <div className="services-package-row"><span>03</span><div><h3>AI integration</h3><p>Practical AI and automation that reduce repetitive work without hiding the human decision.</p></div></div>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="section-shell services-section" aria-labelledby="how-title">
          <div className="section-rail">
            <span className="eyebrow">03 / how it starts</span>
            <span className="rail-rule" aria-hidden="true" />
            <span className="rail-caption">Three steps, no pressure.</span>
          </div>
          <div className="services-main">
            <Reveal>
              <p className="eyebrow">How an engagement starts</p>
              <h2 id="how-title">Start with <em>the problem.</em></h2>
              <ol className="services-steps">
                <li><span>01</span><div><h3>Tell me the problem</h3><p>Use the contact form — what feels stuck, who it affects, and what a better next step could look like.</p></div></li>
                <li><span>02</span><div><h3>A scoped reply</h3><p>You get a reply from me directly: what is included, what it costs, and what happens next.</p></div></li>
                <li><span>03</span><div><h3>We agree the scope</h3><p>Work starts only once the scope and the price are agreed. No surprise invoices.</p></div></li>
              </ol>
              <p style={{ marginTop: "2rem" }}>Every engagement draws on the same capabilities: {capabilities.map((capability) => capability.name).join(" · ")}.</p>
              <div className="section-action">
                <Button href="/contact">Start a project <ArrowUpRight aria-hidden="true" size={16} /></Button>
                <Button href="/work" variant="secondary">See the work first <ArrowRight aria-hidden="true" size={16} /></Button>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
