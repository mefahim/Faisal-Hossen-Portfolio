/**
 * Dynamic Projects CMS — conditional rendering utilities (Feature C).
 *
 * Single source of truth for "is this field/section empty?" so public
 * rendering never shows empty labels, wrappers, placeholders, or gaps.
 * Applies to project cards, detail pages, and the homepage section.
 */

export function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return true;
    // Treat whitespace-only rich-text markup as empty.
    const textOnly = trimmed.replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim();
    return textOnly.length === 0;
  }
  if (Array.isArray(value)) return value.filter((item) => !isEmpty(item)).length === 0;
  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>).every(isEmpty);
  }
  return false;
}

/** Negation of isEmpty — for readable JSX conditions. */
export function hasContent(value: unknown): boolean {
  return !isEmpty(value);
}

/** Filter a repeatable group to its valid (non-empty) items, preserving order. */
export function validItems<T>(items: readonly T[] | undefined | null): T[] {
  if (!Array.isArray(items)) return [];
  return items.filter((item) => !isEmpty(item));
}

/**
 * A section renders only when at least one of its fields/groups has content.
 * Pass every field and repeatable group belonging to the section.
 */
export function sectionHasContent(...fields: unknown[]): boolean {
  return fields.some((field) => !isEmpty(field));
}

/**
 * Normalize an external URL for public rendering: must be a valid
 * https:// URL, otherwise null (never render a broken button/link).
 */
export function safeExternalUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("https://")) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

/**
 * Minimum valid public content for a project card: title, slug, and either
 * a summary or an image. Below this, no card is rendered.
 */
export function hasMinimumCardContent(project: {
  title?: unknown;
  slug?: unknown;
  summary?: unknown;
  image?: unknown;
}): boolean {
  return hasContent(project.title) && hasContent(project.slug) && (hasContent(project.summary) || hasContent(project.image));
}
