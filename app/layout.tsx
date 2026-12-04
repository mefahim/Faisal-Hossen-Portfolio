import type { ReactNode } from "react";
import { DM_Sans, Inter } from "next/font/google";
import Script from "next/script";
import { siteMetadata } from "@/lib/metadata";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { StickyMobileCta } from "@/components/site/StickyMobileCta";
import "./globals.css";

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const display = DM_Sans({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata = siteMetadata;

export default function RootLayout({ children }: { children: ReactNode }) {
  // GA4 Measurement ID from env. When unset, GoogleAnalytics renders nothing
  // and no tracking tag is loaded.
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "";
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${sans.variable} ${display.variable}`}>
        {/* Theme init (Phase 03): set data-theme before hydration so the
            stored choice (or OS preference on first visit) applies without
            a flash. Default is light. next/script (not a raw inline tag)
            so the CSP nonce from middleware applies to it. */}
        <Script
          id="fh-theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('fh-theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
          }}
        />
        <a href="#main-content" className="skip-link">Skip to main content</a>
        {children}
        <StickyMobileCta />
        <GoogleAnalytics measurementId={gaMeasurementId} />
      </body>
    </html>
  );
}
