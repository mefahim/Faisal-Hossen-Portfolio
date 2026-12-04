"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Project } from "@/content/projects";
import { ProjectCarousel } from "./ProjectCarousel";

type WorkFilterProps = {
  projects: Project[];
  categories: [string, number][];
  initialCategory: string | null;
};

/**
 * Work filters (Phase 02 experience direction §3.3). The chips are real
 * buttons: tapping one filters the list instantly, updates the count
 * ("Showing 2 of 3 projects") and marks the active chip — no page reload.
 * The ?category= URL is kept in sync so a filtered view stays shareable.
 * Categories come from the published project data, never hardcoded.
 */
export function WorkFilter({ projects, categories, initialCategory }: WorkFilterProps) {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<string | null>(initialCategory);
  const visible = activeCategory ? projects.filter((project) => project.category === activeCategory) : projects;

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
        <ProjectCarousel projects={visible} />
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
