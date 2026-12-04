/**
 * Optimised image sources for the public site (Phase 03).
 *
 * The project PNGs in public/assets/projects are ~2 MB each. WebP
 * derivatives (quality 82, same dimensions) sit next to the originals and
 * are served instead — the originals stay in place as the source of truth.
 * Only the three known local paths are mapped; CMS/media URLs and any
 * other path pass through unchanged.
 */
const OPTIMISED_IMAGES: Record<string, string> = {
  "/assets/projects/ai-flooring-visualizer.png": "/assets/projects/ai-flooring-visualizer.webp",
  "/assets/projects/nicola.png": "/assets/projects/nicola.webp",
  "/assets/projects/peoria-hardwood-floors.png": "/assets/projects/peoria-hardwood-floors.webp",
};

export function optimizedImageSrc(src: string | undefined): string | undefined {
  if (!src) return src;
  return OPTIMISED_IMAGES[src] ?? src;
}
