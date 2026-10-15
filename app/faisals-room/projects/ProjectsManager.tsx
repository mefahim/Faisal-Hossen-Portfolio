"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type AdminProject = {
  slug: string;
  title: string;
  status: "draft" | "published" | "archived";
  position: number;
  showOnHomepage: boolean;
  homepagePosition: number;
  featured: boolean;
  updatedAt: string;
  publishedAt: string | null;
};

const STATUS_LABEL: Record<AdminProject["status"], string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return iso;
  }
}

/**
 * Dynamic Projects CMS — projects overview: list, search, filter, create.
 */
export function ProjectsManager() {
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [homepageFilter, setHomepageFilter] = useState("");
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/faisals-room/projects", { cache: "no-store" });
      const data = (await res.json()) as { projects?: AdminProject[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not load projects.");
      setProjects(data.projects ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load projects.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (homepageFilter === "yes" && !p.showOnHomepage) return false;
      if (homepageFilter === "no" && p.showOnHomepage) return false;
      if (q && !`${p.title} ${p.slug}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [projects, query, statusFilter, homepageFilter]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreateError(null);
    try {
      const res = await fetch("/api/faisals-room/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle.trim() }),
      });
      const data = (await res.json()) as { project?: AdminProject; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not create project.");
      window.location.href = `/faisals-room/projects/${data.project!.slug}`;
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Could not create project.");
    }
  }

  return (
    <div>
      <section className="room-card" aria-label="Create project">
        <h2 style={{ marginTop: 0 }}>New project</h2>
        {!creating ? (
          <button type="button" className="room-button room-button-primary" onClick={() => setCreating(true)}>
            Create project
          </button>
        ) : (
          <form onSubmit={handleCreate} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <label htmlFor="new-project-title" style={{ position: "absolute", left: "-9999px" }}>Project title</label>
            <input
              id="new-project-title"
              className="room-input"
              placeholder="Project title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              style={{ flex: "1 1 240px" }}
              autoFocus
              required
            />
            <button type="submit" className="room-button room-button-primary">Create draft</button>
            <button type="button" className="room-button" onClick={() => { setCreating(false); setNewTitle(""); setCreateError(null); }}>
              Cancel
            </button>
          </form>
        )}
        {createError && <p role="alert" style={{ color: "var(--room-danger, #b3261e)" }}>{createError}</p>}
      </section>

      <section className="room-card" style={{ marginTop: "1rem" }} aria-label="All projects">
        <h2 style={{ marginTop: 0 }}>All projects ({filtered.length})</h2>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
          <label htmlFor="project-search" style={{ position: "absolute", left: "-9999px" }}>Search projects</label>
          <input
            id="project-search"
            className="room-input"
            placeholder="Search title or slug…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ flex: "1 1 200px" }}
          />
          <select className="room-input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
          <select className="room-input" value={homepageFilter} onChange={(e) => setHomepageFilter(e.target.value)} aria-label="Filter by homepage inclusion">
            <option value="">Homepage: all</option>
            <option value="yes">On homepage</option>
            <option value="no">Not on homepage</option>
          </select>
        </div>

        {loading ? (
          <p role="status">Loading projects…</p>
        ) : error ? (
          <div className="room-alert room-alert-error" role="alert">{error}</div>
        ) : filtered.length === 0 ? (
          <p role="status" className="room-editor-help">
            {projects.length === 0 ? "No projects yet. Create your first project above." : "No projects match the current filters."}
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="room-table" style={{ width: "100%" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left" }}>Title</th>
                  <th style={{ textAlign: "left" }}>Status</th>
                  <th style={{ textAlign: "center" }}>Featured</th>
                  <th style={{ textAlign: "center" }}>Homepage</th>
                  <th style={{ textAlign: "right" }}>Updated</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.slug}>
                    <td>
                      <Link href={`/faisals-room/projects/${p.slug}`} style={{ fontWeight: 600 }}>
                        {p.title}
                      </Link>
                      <br />
                      <small className="room-editor-help">/{p.slug}</small>
                    </td>
                    <td><span className={`room-badge ${p.status === "published" ? "room-badge-success" : p.status === "archived" ? "" : "room-badge-info"}`}>{STATUS_LABEL[p.status]}</span></td>
                    <td style={{ textAlign: "center" }}>{p.featured ? "★" : "—"}</td>
                    <td style={{ textAlign: "center" }}>{p.showOnHomepage ? `#${p.homepagePosition}` : "—"}</td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>{formatDate(p.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
