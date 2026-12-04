"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Project } from "@/content/projects";
import { ProjectCard } from "./ProjectCard";

type ProjectCarouselProps = {
  projects: Project[];
  className?: string;
  /** Preload the first card's image. Only for pages where the carousel is
      the main content (/work) — on home the carousel is far below the
      fold, so its images stay lazy (LCP fix, 2026-12-04). */
  prioritizeFirstImage?: boolean;
};

/**
 * Project carousel (Phase 02 experience direction §3.2/§5).
 * Desktop renders the plain grid; on mobile (≤800px) the same grid becomes
 * a snap-scrolling row — card 86% wide, swipe, dots, prev/next buttons
 * and a progress bar. Swipe is never the only path. Reduced motion turns
 * the smooth scroll into an instant one.
 */
export function ProjectCarousel({ projects, className = "", prioritizeFirstImage = false }: ProjectCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  const cardStep = useCallback(() => {
    const track = trackRef.current;
    if (!track) return 0;
    const first = track.firstElementChild as HTMLElement | null;
    if (!first) return track.clientWidth;
    const gap = parseFloat(getComputedStyle(track).columnGap || "0") || 0;
    return first.getBoundingClientRect().width + gap;
  }, []);

  const updateFromScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const max = track.scrollWidth - track.clientWidth;
    setProgress(max > 0 ? track.scrollLeft / max : 0);
    const step = cardStep();
    if (step > 0) setActiveIndex(Math.min(projects.length - 1, Math.round(track.scrollLeft / step)));
  }, [cardStep, projects.length]);

  // A new filter (a different set of projects) resets the row to the
  // first card. The dep is the slug set, not the array identity — the
  // parent rebuilds the array on every render, and that must not reset
  // the scroll while the user is swiping.
  const projectKey = projects.map((project) => project.slug).join(",");
  useEffect(() => {
    trackRef.current?.scrollTo({ left: 0, behavior: "auto" });
    setActiveIndex(0);
    setProgress(0);
  }, [projectKey]);

  function scrollToIndex(index: number) {
    const track = trackRef.current;
    if (!track) return;
    const clamped = Math.max(0, Math.min(projects.length - 1, index));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: clamped * cardStep(), behavior: reduced ? "auto" : "smooth" });
  }

  return (
    <div>
      {/* Cards are direct children of the track: on desktop the track is
          the plain grid, on mobile it is the snap-scrolling flex row. */}
      <div ref={trackRef} onScroll={updateFromScroll} className={`project-grid project-carousel ${className}`.trim()}>
        {projects.map((project, index) => (
          <ProjectCard key={project.slug} project={project} featured={index === 0} priorityImage={prioritizeFirstImage && index === 0} />
        ))}
      </div>
      {projects.length > 1 && (
        <div className="project-carousel-controls" aria-label="Project carousel controls">
          <button
            type="button"
            className="carousel-nav-button"
            onClick={() => scrollToIndex(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label="Previous project"
          >
            <ChevronLeft aria-hidden="true" size={20} />
          </button>
          <div className="carousel-dots" aria-label="Choose project">
            {projects.map((project, index) => (
              <button
                key={project.slug}
                type="button"
                aria-current={index === activeIndex ? "true" : undefined}
                aria-label={`Go to project ${index + 1}: ${project.title}`}
                className={`carousel-dot${index === activeIndex ? " is-active" : ""}`}
                onClick={() => scrollToIndex(index)}
              >
                <i aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="carousel-progress" aria-hidden="true">
            <i style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <button
            type="button"
            className="carousel-nav-button"
            onClick={() => scrollToIndex(activeIndex + 1)}
            disabled={activeIndex === projects.length - 1}
            aria-label="Next project"
          >
            <ChevronRight aria-hidden="true" size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
