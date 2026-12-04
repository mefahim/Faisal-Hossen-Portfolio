import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/site/Button";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { Reveal } from "@/components/site/Reveal";
import { createPageMetadata } from "@/lib/metadata";
import { applyPublishedSeo } from "@/lib/server/content/metadata";

/**
 * Privacy page — formatting only (Phase 02 content plan §5).
 * A plain-language summary of what this site collects and why. It is NOT
 * legal advice and is not a legally vetted document. A fixed retention
 * period has not been published — the page says so honestly instead of
 * inventing one.
 */
const LAST_UPDATED = "4 December 2026";

export async function generateMetadata(): Promise<Metadata> {
  const fallback = createPageMetadata({
    title: "Privacy — How this site handles your data",
    description: "Plain-language privacy note for faisalhossen.com: what the contact form and Google Analytics collect, why, and how to ask for your data to be deleted.",
    path: "/privacy",
  });
  return applyPublishedSeo("/privacy", fallback);
}

export default async function PrivacyPage() {
  return (
    <>
      <Header />
      <main id="main-content" className="page-shell privacy-page">
        <section className="section-shell page-hero">
          <Reveal>
            <p className="eyebrow"><span className="status-dot" aria-hidden="true" /> Privacy / plain language</p>
            <h1>Privacy.</h1>
            <p className="page-hero-supporting">What this site collects, why it collects it, and how to ask for your data to be deleted. Last updated: {LAST_UPDATED}.</p>
          </Reveal>
        </section>

        <section className="section-shell privacy-section" aria-labelledby="privacy-what-title">
          <div className="section-rail">
            <span className="eyebrow">01 / what is collected</span>
            <span className="rail-rule" aria-hidden="true" />
            <span className="rail-caption">Two sources, nothing hidden.</span>
          </div>
          <div className="privacy-main">
            <Reveal>
              <p className="eyebrow">What data is collected</p>
              <h2 id="privacy-what-title">Only what you send, <em>and what analytics sees.</em></h2>
              <ul>
                <li><strong>Contact form</strong> — the name, email address, company or website (optional), subject and message you type in. Nothing else is taken from the form.</li>
                <li><strong>Google Analytics (GA4, measurement ID G-8GNXG944TE)</strong> — anonymous usage data about how the site is used (pages visited, approximate location, device type), collected through cookies.</li>
              </ul>
              <p>This site runs no advertising trackers and no third-party marketing pixels.</p>
            </Reveal>
          </div>
        </section>

        <section className="section-shell privacy-section" aria-labelledby="privacy-why-title">
          <div className="section-rail">
            <span className="eyebrow">02 / why &amp; where</span>
            <span className="rail-rule" aria-hidden="true" />
            <span className="rail-caption">Answering you, and improving the site.</span>
          </div>
          <div className="privacy-main">
            <Reveal>
              <p className="eyebrow">Why it is collected, and where it lives</p>
              <h2 id="privacy-why-title">To reply, <em>and to improve.</em></h2>
              <ul>
                <li><strong>Contact form messages</strong> are stored in the site&apos;s database (the contact inbox) so that a message is never lost — even if email delivery fails — and are used only to reply to you about your project.</li>
                <li><strong>Analytics data</strong> lives in Google Analytics and is used only to understand which pages are useful, so the site can be improved.</li>
                <li><strong>Your details are not sold.</strong> They are not shared with third parties except the services needed to run the site itself (hosting, the database, analytics, and email delivery where configured).</li>
              </ul>
            </Reveal>
          </div>
        </section>

        <section className="section-shell privacy-section" aria-labelledby="privacy-rights-title">
          <div className="section-rail">
            <span className="eyebrow">03 / your rights</span>
            <span className="rail-rule" aria-hidden="true" />
            <span className="rail-caption">Ask, and it is done.</span>
          </div>
          <div className="privacy-main">
            <Reveal>
              <p className="eyebrow">How long data is kept, and your rights</p>
              <h2 id="privacy-rights-title">Your message, <em>your call.</em></h2>
              <p><strong>How long is data kept?</strong> A fixed retention period has not been published yet. Contact messages are kept in the inbox until they are no longer needed for the conversation they belong to.</p>
              <p><strong>Ask for deletion.</strong> If you want a message you sent deleted, or want to know what is held about you, use the contact form and ask — every message is read and replied to personally.</p>
              <p><strong>Analytics opt-out.</strong> You can block Google Analytics with your browser settings or a browser extension; the site keeps working either way.</p>
              <div className="section-action">
                <Button href="/contact">Contact about your data <ArrowRight aria-hidden="true" size={16} /></Button>
              </div>
              <div className="privacy-disclaimer">
                <p><strong>Please note:</strong> this page is a plain-language summary of how this site handles data. It is formatting only — it is not legal advice, and it is not a legally vetted document. The legal wording is for Faisal Hossen (or a lawyer) to settle.</p>
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
