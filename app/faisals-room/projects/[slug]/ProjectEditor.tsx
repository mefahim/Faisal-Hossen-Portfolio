"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ImagePicker } from "./ImagePicker";

/**
 * Dynamic Projects CMS — structured project editor.
 *
 * Collapsible sections (native <details>), field-level validation,
 * repeatable groups with add/remove, image preview, slug display,
 * save draft / publish / unpublish / archive / restore, homepage flags,
 * and an unsaved-changes warning. Empty optionals never block saving.
 */

type Draft = Record<string, unknown>;

type AdminProject = {
  slug: string;
  title: string;
  status: "draft" | "published" | "archived";
  showOnHomepage: boolean;
  homepagePosition: number;
  draft: Draft;
};

const str = (v: unknown): string => (typeof v === "string" ? v : "");
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: "0.9rem" }}>
      <label style={{ display: "block", fontWeight: 600, marginBottom: "0.25rem" }}>
        {label}
        {hint && <small className="room-editor-help" style={{ display: "block", fontWeight: 400 }}>{hint}</small>}
      </label>
      {children}
    </div>
  );
}

function TextInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <input className="room-input" style={{ width: "100%" }} value={value} placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)} />
  );
}

function TextArea({ value, onChange, placeholder, rows = 4 }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  return (
    <textarea className="room-input" style={{ width: "100%" }} rows={rows} value={value} placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)} />
  );
}

function StringList({ label, hint, items, onChange, placeholder }: {
  label: string; hint?: string; items: string[]; onChange: (v: string[]) => void; placeholder?: string;
}) {
  const update = (i: number, v: string) => onChange(items.map((x, j) => (j === i ? v : x)));
  const remove = (i: number) => onChange(items.filter((_, j) => j !== i));
  return (
    <Field label={label} hint={hint}>
      {items.map((item, i) => (
        <div key={i} style={{ display: "flex", gap: "0.4rem", marginBottom: "0.4rem" }}>
          <TextInput value={item} onChange={(v) => update(i, v)} placeholder={placeholder} />
          <button type="button" className="room-button" onClick={() => remove(i)} aria-label={`Remove ${label} ${i + 1}`}>✕</button>
        </div>
      ))}
      <button type="button" className="room-button" onClick={() => onChange([...items, ""])}>+ Add</button>
    </Field>
  );
}

function Section({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <details className="room-card" style={{ marginTop: "0.75rem" }} open={defaultOpen}>
      <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: "1.05rem" }}>{title}</summary>
      <div style={{ marginTop: "1rem" }}>{children}</div>
    </details>
  );
}

export function ProjectEditor({ slug }: { slug: string }) {
  const [project, setProject] = useState<AdminProject | null>(null);
  const [draft, setDraft] = useState<Draft>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/faisals-room/projects/${slug}`, { cache: "no-store" });
      const data = (await res.json()) as { project?: AdminProject; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not load project.");
      setProject(data.project!);
      setDraft(data.project!.draft ?? {});
      setDirty(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load project.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const set = (key: string, value: unknown) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setDirty(true);
    setMessage(null);
  };

  async function patch(action: string, extra: Record<string, unknown> = {}) {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/faisals-room/projects/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = (await res.json()) as { project?: AdminProject; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Request failed.");
      setProject(data.project!);
      if (data.project!.draft) setDraft(data.project!.draft);
      setDirty(false);
      setMessage("Saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setSaving(false);
    }
  }

  async function publish() {
    if (!window.confirm("Publish this project? It will become visible on the public site.")) return;
    setSaving(true);
    setError(null);
    try {
      // Save current draft first so publish includes latest edits.
      await patch("save_draft", { draft });
      const res = await fetch("/api/faisals-room/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "projects", key: slug }),
      });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) throw new Error(data.error ?? "Publish failed.");
      setMessage(data.message ?? "Published.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed.");
    } finally {
      setSaving(false);
    }
  }

  async function destructive(action: "unpublish" | "archive", label: string) {
    if (!window.confirm(`${label} this project?`)) return;
    await patch(action);
  }

  if (loading) return <p role="status">Loading project…</p>;
  if (error && !project) return <div className="room-alert room-alert-error" role="alert">{error}</div>;
  if (!project) return null;

  const d = draft;
  const statusBadge = project.status === "published" ? "room-badge-success" : project.status === "archived" ? "" : "room-badge-info";

  return (
    <div>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginBottom: "1rem" }}>
        <span className={`room-badge ${statusBadge}`}>{project.status}</span>
        {dirty && <span className="room-badge room-badge-warning">Unsaved changes</span>}
        <span style={{ flex: 1 }} />
        <button type="button" className="room-button room-button-primary" disabled={saving} onClick={() => patch("save_draft", { draft })}>
          {saving ? "Saving…" : "Save draft"}
        </button>
        <button type="button" className="room-button room-button-primary" disabled={saving} onClick={publish}>
          Publish
        </button>
        <a
          className="room-button"
          href={`/faisals-room/preview?kind=projects&key=${encodeURIComponent(slug)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Preview
        </a>
        {project.status === "published" && (
          <button type="button" className="room-button" disabled={saving} onClick={() => destructive("unpublish", "Unpublish")}>
            Unpublish
          </button>
        )}
        {project.status !== "archived" ? (
          <button type="button" className="room-button" disabled={saving} onClick={() => destructive("archive", "Archive")}>
            Archive
          </button>
        ) : (
          <button type="button" className="room-button" disabled={saving} onClick={() => patch("restore")}>
            Restore to draft
          </button>
        )}
        <Link className="room-button" href="/faisals-room/projects">← All projects</Link>
      </div>

      {message && <div className="room-alert room-alert-success" role="status" style={{ marginBottom: "1rem" }}>{message}</div>}
      {error && <div className="room-alert room-alert-error" role="alert" style={{ marginBottom: "1rem" }}>{error}</div>}

      <Section title="1. Basic Information" defaultOpen>
        <Field label="Title" hint="Required."><TextInput value={str(d.title)} onChange={(v) => set("title", v)} /></Field>
        <Field label="Slug" hint="Generated from the title; cannot be changed after creation.">
          <input className="room-input" style={{ width: "100%" }} value={slug} disabled aria-describedby="slug-note" />
          <small id="slug-note" className="room-editor-help">Public URL: /work/{slug}</small>
        </Field>
        <Field label="Short description"><TextArea value={str(d.shortDescription)} onChange={(v) => set("shortDescription", v)} rows={2} /></Field>
        <Field label="Full introduction"><TextArea value={str(d.introduction)} onChange={(v) => set("introduction", v)} rows={4} /></Field>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          <Field label="Category"><TextInput value={str(d.category)} onChange={(v) => set("category", v)} placeholder="e.g. Web Development" /></Field>
          <Field label="Project year"><TextInput value={str(d.year)} onChange={(v) => set("year", v)} placeholder="e.g. 2026" /></Field>
          <Field label="Client name"><TextInput value={str(d.clientName)} onChange={(v) => set("clientName", v)} /></Field>
          <Field label="Client industry"><TextInput value={str(d.clientIndustry)} onChange={(v) => set("clientIndustry", v)} /></Field>
          <Field label="Location"><TextInput value={str(d.location)} onChange={(v) => set("location", v)} /></Field>
          <Field label="Project number"><TextInput value={str(d.number)} onChange={(v) => set("number", v)} placeholder="e.g. 04" /></Field>
        </div>
        <StringList label="Tags" items={strList(d.tags)} onChange={(v) => set("tags", v)} placeholder="Additional category or tag" />
        <Field label="Featured">
          <label style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <input type="checkbox" checked={d.featured === true} onChange={(e) => set("featured", e.target.checked)} />
            Featured project (independent of homepage inclusion)
          </label>
        </Field>
      </Section>

      <Section title="2. Overview">
        <Field label="Overview heading"><TextInput value={str(d.overviewHeading)} onChange={(v) => set("overviewHeading", v)} /></Field>
        <Field label="Overview text"><TextArea value={str(d.overviewText)} onChange={(v) => set("overviewText", v)} /></Field>
        <Field label="Project summary"><TextArea value={str(d.summary)} onChange={(v) => set("summary", v)} rows={3} /></Field>
        <StringList label="Goals" items={strList(d.goals)} onChange={(v) => set("goals", v)} placeholder="Project goal" />
        <Field label="Target audience"><TextArea value={str(d.targetAudience)} onChange={(v) => set("targetAudience", v)} rows={2} /></Field>
      </Section>

      <Section title="3. Project Details">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          <Field label="Type"><TextInput value={str(d.type)} onChange={(v) => set("type", v)} /></Field>
          <Field label="Role"><TextInput value={str(d.role)} onChange={(v) => set("role", v)} /></Field>
          <Field label="Duration"><TextInput value={str(d.duration)} onChange={(v) => set("duration", v)} placeholder="e.g. 6 weeks" /></Field>
          <Field label="Timeline"><TextInput value={str(d.timeline)} onChange={(v) => set("timeline", v)} /></Field>
        </div>
        <StringList label="Services provided" items={strList(d.services)} onChange={(v) => set("services", v)} />
        <StringList label="Team / collaborators" items={strList(d.team)} onChange={(v) => set("team", v)} />
        <StringList label="Focus areas" items={strList(d.focus)} onChange={(v) => set("focus", v)} />
      </Section>

      <Section title="4. Challenge and Solution">
        <Field label="Challenge label"><TextInput value={str(d.challengeLabel)} onChange={(v) => set("challengeLabel", v)} placeholder="e.g. The problem" /></Field>
        <Field label="Challenge"><TextArea value={str(d.challenge)} onChange={(v) => set("challenge", v)} /></Field>
        <StringList label="Challenge items" items={strList(d.challengeItems)} onChange={(v) => set("challengeItems", v)} />
        <StringList label="Pain points" items={strList(d.painPoints)} onChange={(v) => set("painPoints", v)} />
        <Field label="Solution label"><TextInput value={str(d.solutionLabel)} onChange={(v) => set("solutionLabel", v)} placeholder="e.g. What I solved" /></Field>
        <Field label="Solution overview"><TextArea value={str(d.solutionOverview)} onChange={(v) => set("solutionOverview", v)} /></Field>
        <StringList label="Solutions" items={strList(d.solutions)} onChange={(v) => set("solutions", v)} />
        <StringList label="Key decisions" items={strList(d.keyDecisions)} onChange={(v) => set("keyDecisions", v)} />
      </Section>

      <Section title="5. Process and Approach">
        <Field label="Approach label"><TextInput value={str(d.approachLabel)} onChange={(v) => set("approachLabel", v)} /></Field>
        <Field label="Approach"><TextArea value={str(d.approach)} onChange={(v) => set("approach", v)} /></Field>
        <Field label="Experience change"><TextArea value={str(d.experienceChange)} onChange={(v) => set("experienceChange", v)} rows={3} /></Field>
        <ProcessStepsEditor
          steps={Array.isArray(d.processSteps) ? (d.processSteps as Record<string, unknown>[]) : []}
          onChange={(v) => set("processSteps", v)}
        />
      </Section>

      <Section title="6. Results and Outcomes">
        <Field label="Results heading"><TextInput value={str(d.resultsHeading)} onChange={(v) => set("resultsHeading", v)} /></Field>
        <Field label="Results summary"><TextArea value={str(d.resultsSummary)} onChange={(v) => set("resultsSummary", v)} /></Field>
        <MetricsEditor
          metrics={Array.isArray(d.metrics) ? (d.metrics as Record<string, unknown>[]) : []}
          onChange={(v) => set("metrics", v)}
        />
        <TestimonialsEditor
          items={Array.isArray(d.testimonials) ? (d.testimonials as Record<string, unknown>[]) : []}
          onChange={(v) => set("testimonials", v)}
        />
      </Section>

      <Section title="7. Images and Gallery">
        <Field label="Cover image" hint="Upload, choose from library, or paste an asset path.">
          <ImagePicker
            label="Cover image"
            value={str(d.image)}
            onChange={(v) => set("image", v)}
            altHint={str(d.imageAlt) || str(d.title)}
          />
        </Field>
        <Field label="Cover image alt text"><TextInput value={str(d.imageAlt)} onChange={(v) => set("imageAlt", v)} /></Field>
        <Field label="Hero image (optional, falls back to cover)">
          <ImagePicker
            label="Hero image"
            value={str(d.heroImage)}
            onChange={(v) => set("heroImage", v)}
            altHint={str(d.heroImageAlt) || str(d.title)}
          />
        </Field>
        <Field label="Hero image alt text"><TextInput value={str(d.heroImageAlt)} onChange={(v) => set("heroImageAlt", v)} /></Field>
        <GalleryEditor
          items={Array.isArray(d.gallery) ? (d.gallery as Record<string, unknown>[]) : []}
          onChange={(v) => set("gallery", v)}
        />
      </Section>

      <Section title="8. Technologies and Services">
        <StringList label="Technologies" items={strList(d.technology)} onChange={(v) => set("technology", v)} placeholder="e.g. WordPress" />
      </Section>

      <Section title="9. External Links">
        <Field label="Live website URL" hint="Must be https://. No button renders without a valid URL.">
          <TextInput value={str(d.externalUrl)} onChange={(v) => set("externalUrl", v)} placeholder="https://…" />
        </Field>
        <Field label="Link label"><TextInput value={str(d.externalLabel)} onChange={(v) => set("externalLabel", v)} /></Field>
        <Field label="GitHub repository URL" hint="Must be https://.">
          <TextInput value={str(d.githubUrl)} onChange={(v) => set("githubUrl", v)} placeholder="https://github.com/…" />
        </Field>
      </Section>

      <Section title="10. Related Projects">
        <StringList label="Related project slugs" hint="Slugs of other projects, e.g. peoria-hardwood-floors."
          items={strList(d.relatedProjects)} onChange={(v) => set("relatedProjects", v)} placeholder="project-slug" />
      </Section>

      <Section title="11. Homepage Display Settings">
        <Field label="Show on homepage">
          <label style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <input
              type="checkbox"
              checked={project.showOnHomepage}
              onChange={(e) => patch("homepage", { showOnHomepage: e.target.checked, homepagePosition: project.homepagePosition })}
            />
            Include this project in the homepage Projects section (published only)
          </label>
        </Field>
        <Field label="Homepage display order" hint="Lower numbers appear first.">
          <input
            type="number" className="room-input" min={0} max={1000}
            value={project.homepagePosition}
            onChange={(e) => patch("homepage", { showOnHomepage: project.showOnHomepage, homepagePosition: Number(e.target.value) || 0 })}
            style={{ width: "120px" }}
          />
        </Field>
        <Field label="Project listing order" hint="Order on /work. Lower numbers appear first.">
          <input
            type="number" className="room-input" min={0} max={1000}
            defaultValue={0}
            onBlur={(e) => patch("position", { position: Number(e.target.value) || 0 })}
            style={{ width: "120px" }}
          />
        </Field>
      </Section>

      <Section title="12. SEO and Social Sharing">
        <Field label="Meta title"><TextInput value={str(d.metaTitle)} onChange={(v) => set("metaTitle", v)} /></Field>
        <Field label="Meta description"><TextArea value={str(d.metaDescription)} onChange={(v) => set("metaDescription", v)} rows={2} /></Field>
        <Field label="Open Graph image"><TextInput value={str(d.ogImage)} onChange={(v) => set("ogImage", v)} /></Field>
        <Field label="Social sharing description"><TextArea value={str(d.ogDescription)} onChange={(v) => set("ogDescription", v)} rows={2} /></Field>
      </Section>
    </div>
  );
}

/* Repeatable object editors */

function ProcessStepsEditor({ steps, onChange }: { steps: Record<string, unknown>[]; onChange: (v: Record<string, unknown>[]) => void }) {
  const update = (i: number, key: string, v: unknown) => onChange(steps.map((s, j) => (j === i ? { ...s, [key]: v } : s)));
  return (
    <Field label="Process steps">
      {steps.map((step, i) => (
        <div key={i} className="room-card" style={{ marginBottom: "0.6rem", padding: "0.75rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
            <strong>Step {i + 1}</strong>
            <button type="button" className="room-button" onClick={() => onChange(steps.filter((_, j) => j !== i))}>Remove</button>
          </div>
          <TextInput value={str(step.title)} onChange={(v) => update(i, "title", v)} placeholder="Step title" />
          <div style={{ height: "0.4rem" }} />
          <TextArea value={str(step.description)} onChange={(v) => update(i, "description", v)} rows={3} placeholder="Description" />
          <div style={{ height: "0.4rem" }} />
          <ImagePicker
            label={`Process step ${i + 1} image`}
            value={str(step.image)}
            onChange={(v) => update(i, "image", v)}
            altHint={str(step.title)}
          />
          <div style={{ height: "0.4rem" }} />
          <TextInput value={str(step.caption)} onChange={(v) => update(i, "caption", v)} placeholder="Caption (optional)" />
        </div>
      ))}
      <button type="button" className="room-button" onClick={() => onChange([...steps, { title: "", description: "" }])}>+ Add step</button>
    </Field>
  );
}

function MetricsEditor({ metrics, onChange }: { metrics: Record<string, unknown>[]; onChange: (v: Record<string, unknown>[]) => void }) {
  const update = (i: number, key: string, v: unknown) => onChange(metrics.map((m, j) => (j === i ? { ...m, [key]: v } : m)));
  return (
    <Field label="Metrics" hint="Only add metrics with real, verifiable values. Never fabricate numbers.">
      {metrics.map((metric, i) => (
        <div key={i} className="room-card" style={{ marginBottom: "0.6rem", padding: "0.75rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
            <strong>Metric {i + 1}</strong>
            <button type="button" className="room-button" onClick={() => onChange(metrics.filter((_, j) => j !== i))}>Remove</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.4rem" }}>
            <TextInput value={str(metric.label)} onChange={(v) => update(i, "label", v)} placeholder="Label" />
            <TextInput value={str(metric.value)} onChange={(v) => update(i, "value", v)} placeholder="Value" />
            <TextInput value={str(metric.unit)} onChange={(v) => update(i, "unit", v)} placeholder="Unit (optional)" />
          </div>
          <div style={{ height: "0.4rem" }} />
          <TextInput value={str(metric.explanation)} onChange={(v) => update(i, "explanation", v)} placeholder="Explanation / evidence (optional)" />
        </div>
      ))}
      <button type="button" className="room-button" onClick={() => onChange([...metrics, { label: "", value: "" }])}>+ Add metric</button>
    </Field>
  );
}

function TestimonialsEditor({ items, onChange }: { items: Record<string, unknown>[]; onChange: (v: Record<string, unknown>[]) => void }) {
  const update = (i: number, key: string, v: unknown) => onChange(items.map((t, j) => (j === i ? { ...t, [key]: v } : t)));
  return (
    <Field label="Testimonials" hint="Only real client feedback. Never invent testimonials.">
      {items.map((item, i) => (
        <div key={i} className="room-card" style={{ marginBottom: "0.6rem", padding: "0.75rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
            <strong>Testimonial {i + 1}</strong>
            <button type="button" className="room-button" onClick={() => onChange(items.filter((_, j) => j !== i))}>Remove</button>
          </div>
          <TextArea value={str(item.quote)} onChange={(v) => update(i, "quote", v)} rows={3} placeholder="Quote" />
          <div style={{ height: "0.4rem" }} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem" }}>
            <TextInput value={str(item.author)} onChange={(v) => update(i, "author", v)} placeholder="Author (optional)" />
            <TextInput value={str(item.role)} onChange={(v) => update(i, "role", v)} placeholder="Role (optional)" />
          </div>
        </div>
      ))}
      <button type="button" className="room-button" onClick={() => onChange([...items, { quote: "" }])}>+ Add testimonial</button>
    </Field>
  );
}

function GalleryEditor({ items, onChange }: { items: Record<string, unknown>[]; onChange: (v: Record<string, unknown>[]) => void }) {
  const update = (i: number, key: string, v: unknown) => onChange(items.map((g, j) => (j === i ? { ...g, [key]: v } : g)));
  return (
    <Field label="Gallery images">
      {items.map((item, i) => (
        <div key={i} className="room-card" style={{ marginBottom: "0.6rem", padding: "0.75rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
            <strong>Image {i + 1}</strong>
            <button type="button" className="room-button" onClick={() => onChange(items.filter((_, j) => j !== i))}>Remove</button>
          </div>
          <ImagePicker
            label={`Gallery image ${i + 1}`}
            value={str(item.image)}
            onChange={(v) => update(i, "image", v)}
            altHint={str(item.alt)}
          />
          <div style={{ height: "0.4rem" }} />
          <TextInput value={str(item.alt)} onChange={(v) => update(i, "alt", v)} placeholder="Alt text (required for gallery)" />
          <div style={{ height: "0.4rem" }} />
          <TextInput value={str(item.caption)} onChange={(v) => update(i, "caption", v)} placeholder="Caption (optional)" />
        </div>
      ))}
      <button type="button" className="room-button" onClick={() => onChange([...items, { image: "", alt: "" }])}>+ Add image</button>
    </Field>
  );
}
