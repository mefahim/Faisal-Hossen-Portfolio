import { ArrowRight } from "lucide-react";
import { Button } from "@/components/site/Button";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { Reveal } from "@/components/site/Reveal";

/**
 * Branded 404 (Phase 02 design system §6). Next.js serves this with a
 * 404 status and automatically adds `<meta name="robots" content="noindex">`
 * (verified in node_modules/next/dist/client/components/not-found.js),
 * so no explicit robots metadata is needed here.
 */
export const metadata = {
  title: "Page not found — Faisal Hossen",
  description: "This page does not exist. Go back to the home page, the selected work, or the contact page.",
};

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main-content" className="page-shell not-found-page">
        <section className="section-shell not-found-hero">
          <Reveal>
            <p className="eyebrow"><span className="status-dot" aria-hidden="true" /> 404 / this page doesn&apos;t exist</p>
            <h1>Nothing here.<br /><em>Let&apos;s fix that.</em></h1>
            <p className="page-hero-supporting">The page you were looking for is not on this site — it may have moved, or the link may be wrong. The work is still here.</p>
            <div className="not-found-actions">
              <Button href="/">Back to home</Button>
              <Button href="/work" variant="secondary">See selected work <ArrowRight aria-hidden="true" size={16} /></Button>
              <Button href="/contact" variant="secondary">Contact</Button>
            </div>
          </Reveal>
        </section>
      </main>
      <Footer />
    </>
  );
}
