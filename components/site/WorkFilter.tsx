"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Project } from "@/content/projects";
import { ProjectCarousel } from "./ProjectCarousel";

type WorkFilterProps = {
  projects: Project[];
  categories: [string, number][];
};

/**
 * Work filters (Phase 02 experience direction §3.3). The chips are real
 * buttons: tapping one filters the list instantly, updates the count
 * ("Showing 2 of 3 projects") and marks the active chip — no page reload.
 * The ?category= URL is kept in sync so a filtered view stays shareable.
 * Categories come from the published project data, never hardcoded.
 */
export function WorkFilter({ projects, categories }: WorkFilterProps) {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const visible = activeCategory ? projects.filter((project) => project.category === activeCategory) : projects;

  // ?category= deep links (Phase 03 CSP hardening): /work is now a static
  // page, so the server no longer reads searchParams. The filter is
  // applied here, client-side, on mount — the page first renders all
  // projects, then narrows to the linked category after hydration.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("category");
    if (fromUrl && categories.some(([category]) => category === fromUrl)) {
      setActiveCategory(fromUrl);
    }
    // Run once on mount; categories are static for this render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function choose(category: string | null) {
    setActiveCategory(category);
    router.replace(category ? `/work?category=${encodeURIComponent(category)}` : "/work", { scroll: false });
  }

  return (
    <div>
      <div className="work-filter-block">
        <div className="work-category-filter" role="group" aria-label="Filter projects by category">
          <button
            type="button"
            aria-pressed={activeCategory === null}
            className={activeCategory === null ? "is-active" : undefined}
            onClick={() => choose(null)}
          >
            All <span className="filter-count" aria-hidden="true">{projects.length}</span>
          </button>
          {categories.map(([category, count]) => (
            <button
              key={category}
              type="button"
              aria-pressed={activeCategory === category}
              className={activeCategory === category ? "is-active" : undefined}
              onClick={() => choose(category)}
            >
              {category} <span className="filter-count" aria-hidden="true">{count}</span>
            </button>
          ))}
        </div>
        <p className="work-filter-status" role="status" aria-live="polite">
          {activeCategory
            ? `Showing ${visible.length} of ${projects.length} projects in “${activeCategory}”`
            : `Showing all ${projects.length} projects`}
        </p>
      </div>
      {visible.length > 0 ? (
        <ProjectCarousel projects={visible} prioritizeFirstImage />
      ) : (
        <div role="status" className="work-no-results">
          <p>No projects found in this category yet.</p>
          <button type="button" className="button button-secondary" onClick={() => choose(null)}>
            Show all projects
          </button>
        </div>
      )}
    </div>
  );
}
