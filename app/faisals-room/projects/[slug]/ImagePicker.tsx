"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Dynamic Projects CMS — image field with upload + media library selection.
 *
 * Three ways to set an image:
 *  1. Type/paste an asset path (/assets/…) or media reference (media:<uuid>)
 *  2. Upload a new image (POST /api/faisals-room/media → media:<uuid>)
 *  3. Pick from the existing media library (modal grid)
 * Shows a live preview of the current value.
 */

type MediaItem = {
  id: string;
  alt_text: string;
  derivatives: string | { thumbnail?: string; preview?: string };
  width: number;
  height: number;
  created_at: string;
};

function resolvePreview(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (v.startsWith("media:")) return `/api/media/${v.slice(6)}`;
  if (v.startsWith("/assets/")) return v;
  return null;
}

export function ImagePicker({
  value,
  onChange,
  label,
  altHint,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  altHint?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [library, setLibrary] = useState<MediaItem[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const preview = resolvePreview(value);

  async function openLibrary() {
    setLibraryOpen(true);
    setLibraryLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/faisals-room/media", { cache: "no-store" });
      const data = (await res.json()) as { media?: MediaItem[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not load media library.");
      setLibrary(data.media ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load media library.");
    } finally {
      setLibraryLoading(false);
    }
  }

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("altText", altHint || file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "));
      const res = await fetch("/api/faisals-room/media", { method: "POST", body: form });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Upload failed.");
      onChange(`media:${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  // Lock body scroll while the modal is open; close on Escape.
  useEffect(() => {
    if (!libraryOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLibraryOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [libraryOpen]);

  return (
    <div>
      <div style={{ display: "flex", gap: "0.4rem", marginBottom: "0.5rem" }}>
        <input
          className="room-input"
          style={{ flex: "1 1 auto", minWidth: 0 }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/assets/… or media:<uuid>"
          aria-label={label}
        />
      </div>
      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "0.5rem" }}>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          style={{ display: "none" }}
          aria-hidden="true"
          tabIndex={-1}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
        <button
          type="button"
          className="room-button room-button-secondary"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
        >
          {uploading ? "Uploading…" : "⬆ Upload image"}
        </button>
        <button type="button" className="room-button" onClick={openLibrary}>
          🖼 Choose from library
        </button>
        {value.trim() && (
          <button type="button" className="room-button" onClick={() => onChange("")}>
            Clear
          </button>
        )}
      </div>
      {error && <p role="alert" style={{ color: "var(--room-danger, #b3261e)", fontSize: "0.85rem" }}>{error}</p>}
      {preview && (
        <div style={{ marginTop: "0.5rem" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="" aria-hidden="true" style={{ maxWidth: "280px", borderRadius: "8px", border: "1px solid var(--line, #e5e5e5)" }} />
        </div>
      )}

      {libraryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Media library"
          style={{
            position: "fixed", inset: 0, zIndex: 1000,
            background: "rgba(0,0,0,0.55)", display: "flex",
            alignItems: "center", justifyContent: "center", padding: "1rem",
          }}
          onClick={() => setLibraryOpen(false)}
        >
          <div
            className="room-card"
            style={{ maxWidth: "720px", width: "100%", maxHeight: "80vh", overflow: "auto", margin: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h3 style={{ margin: 0 }}>Media library</h3>
              <button type="button" className="room-button" onClick={() => setLibraryOpen(false)} aria-label="Close media library">✕</button>
            </div>
            {libraryLoading ? (
              <p role="status">Loading…</p>
            ) : library.length === 0 ? (
              <p className="room-editor-help">No images yet. Upload one to get started.</p>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "0.6rem" }}>
                {library.map((item) => {
                  let thumb = `/api/media/${item.id}`;
                  try {
                    const d = typeof item.derivatives === "string" ? JSON.parse(item.derivatives) : item.derivatives;
                    if (d?.thumbnail) thumb = `/api/media/${item.id}`; // thumbnails served via same route
                  } catch { /* ignore */ }
                  const selected = value.trim() === `media:${item.id}`;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onChange(`media:${item.id}`);
                        setLibraryOpen(false);
                      }}
                      aria-pressed={selected}
                      title={item.alt_text}
                      style={{
                        border: selected ? "3px solid var(--room-accent, #1a73e8)" : "1px solid var(--line, #e5e5e5)",
                        borderRadius: "8px", padding: 0, overflow: "hidden",
                        cursor: "pointer", background: "none",
                      }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={thumb} alt={item.alt_text} style={{ width: "100%", height: "100px", objectFit: "cover", display: "block" }} loading="lazy" />
                      <span style={{ display: "block", fontSize: "0.7rem", padding: "0.3rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {item.alt_text || item.id.slice(0, 8)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
