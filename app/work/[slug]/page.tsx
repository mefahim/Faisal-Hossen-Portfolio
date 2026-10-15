import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudy } from "@/components/site/CaseStudy";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { createPageMetadata } from "@/lib/metadata";
import { applyPublishedSeo } from "@/lib/server/content/metadata";
import { getPublishedProject, getPublishedProjects } from "@/lib/server/content/public";
import { hasContent } from "@/lib/project-render";

type ProjectPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const projects = await getPublishedProjects();
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProject(slug);
  if (!project) {
    return { title: "Project not found", robots: { index: false, follow: false } };
  }
  const fallback = createPageMetadata({
    title: hasContent(project.metaTitle) ? project.metaTitle! : project.title,
    description: hasContent(project.metaDescription) ? project.metaDescription! : project.summary,
    path: `/work/${project.slug}`,
    image: hasContent(project.ogImage) ? project.ogImage! : project.image,
    type: "article",
  });
  return applyPublishedSeo(`/work/${slug}`, fallback);
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const projects = await getPublishedProjects();
  const project = projects.find((item) => item.slug === slug);
  if (!project) notFound();
  const currentIndex = projects.findIndex((item) => item.slug === project.slug);
  const nextProject = projects[(currentIndex + 1) % projects.length];
  const prevProject = projects[(currentIndex - 1 + projects.length) % projects.length];
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.summary,
    image: project.image,
    about: project.category,
    creator: { "@type": "Person", name: "Faisal Hossen" },
    keywords: project.focus.join(", "),
  };

  return (
    <>
      <Header />
      <CaseStudy project={project} nextProject={nextProject} prevProject={prevProject} />
      <Footer />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
    </>
  );
}
