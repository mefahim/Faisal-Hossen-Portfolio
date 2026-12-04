import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Project } from "@/content/projects";
import { optimizedImageSrc } from "@/lib/images";

type ProjectCardProps = {
  project: Project;
  featured?: boolean;
  /** Preload this card's image (fetchpriority high). Only for images that
      are actually above the fold — e.g. /work's first card. The home
      carousel's first card is far below the fold, so it stays lazy. */
  priorityImage?: boolean;
};

export function ProjectCard({ project, featured = false, priorityImage = false }: ProjectCardProps) {
  return (
    <article className={`project-card${featured ? " project-card-featured" : ""}`}>
      <Link className="project-card-image" href={`/work/${project.slug}`} aria-label={`Read the ${project.title} case study`}>
        <Image
          src={optimizedImageSrc(project.image) ?? project.image}
          alt={project.imageAlt}
          fill
          priority={priorityImage}
          quality={82}
          sizes={featured ? "(max-width: 800px) 100vw, 66vw" : "(max-width: 800px) 100vw, 33vw"}
          className="project-card-image-content"
        />
        <span className="project-card-arrow" aria-hidden="true"><ArrowUpRight size={18} /></span>
      </Link>
      <div className="project-card-body">
        <div className="project-card-meta">
          <span className="project-card-number">{project.number} /</span>
          <span className="eyebrow">{project.category}</span>
          <span className="project-card-type">{project.type}</span>
        </div>
        <div className="project-card-heading">
          <h3><Link href={`/work/${project.slug}`}>{project.title}</Link></h3>
        </div>
        <p className="project-card-summary">{project.summary}</p>
        <div className="project-tags" aria-label={`${project.title} focus areas`}>
          {project.focus.map((tag) => <span key={tag}>{tag}</span>)}
        </div>
        <Link className="inline-link project-card-link" href={`/work/${project.slug}`}>
          <span>Read the project note</span><ArrowUpRight aria-hidden="true" size={15} />
        </Link>
      </div>
    </article>
  );
}
