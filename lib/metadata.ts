import type { Metadata } from "next";
import { site } from "@/content/site";

const publicOrigin = process.env.NEXT_PUBLIC_SITE_URL;

// Default OG image for any public page that does not pass its own.
// public/assets/faisal-workbench.jpg exists in the repo (200 KB); pages
// that pass `image` keep their own (e.g. /work/[slug] uses the project
// image). Per-page overrides are preferred — e.g. /about could pass
// /assets/about/portrait-profile.png — this is only the fallback so no
// public page ever ships without an og:image.
const DEFAULT_OG_IMAGE = "/assets/faisal-workbench.jpg";

type PageMetadataOptions = {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: "website" | "article";
};

export function createPageMetadata({ title, description, path, image, type = "website" }: PageMetadataOptions): Metadata {
  const effectiveImage = image ?? DEFAULT_OG_IMAGE;
  const absoluteImage = publicOrigin && effectiveImage ? `${publicOrigin.replace(/\/$/, "")}${effectiveImage}` : undefined;
  return {
    title,
    description,
    alternates: publicOrigin ? { canonical: path } : undefined,
    openGraph: {
      type,
      title,
      description,
      url: publicOrigin ? path : undefined,
      images: absoluteImage ? [{ url: absoluteImage, alt: title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: absoluteImage ? [absoluteImage] : undefined,
    },
  };
}

export const siteMetadata: Metadata = {
  metadataBase: publicOrigin ? new URL(publicOrigin) : undefined,
  title: {
    default: "Faisal Hossen — Digital Problem Solver",
    template: "%s — Faisal Hossen",
  },
  description:
    "Faisal Hossen designs and builds thoughtful digital solutions that solve real problems, simplify workflows, and create better experiences.",
  keywords: ["Faisal Hossen", "digital problem solver", "web developer", "UX", "automation", "SEO"],
  authors: [{ name: site.name }],
  creator: site.name,
  alternates: publicOrigin ? { canonical: "/" } : undefined,
  openGraph: {
    type: "website",
    siteName: "Faisal Hossen — Digital Problem Solver",
    title: site.positioning,
    description: site.supporting,
    url: publicOrigin ? "/" : undefined,
    // Default OG image (public/assets/faisal-workbench.jpg); page-level
    // metadata overrides this via createPageMetadata.
    images: publicOrigin ? [{ url: `${publicOrigin.replace(/\/$/, "")}${DEFAULT_OG_IMAGE}`, alt: "Faisal Hossen — Digital Problem Solver" }] : undefined,
  },
  twitter: {
    card: "summary_large_image",
    title: site.positioning,
    description: site.supporting,
    images: publicOrigin ? [`${publicOrigin.replace(/\/$/, "")}${DEFAULT_OG_IMAGE}`] : undefined,
  },
  robots: { index: true, follow: true },
};
