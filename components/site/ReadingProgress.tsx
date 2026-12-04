"use client";

import { useEffect, useState } from "react";

/** Reading progress bar for case studies (Phase 02 mockup). A chartreuse
 * bar at the very top of the viewport fills as the reader scrolls the
 * article. It is transform-only, so it never shifts layout. */
export function ReadingProgress() {
  const [scale, setScale] = useState(0);

  useEffect(() => {
    let raf = 0;
    function update() {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setScale(max > 0 ? Math.min(1, Math.max(0, doc.scrollTop / max)) : 0);
    }
    function onScroll() {
      if (raf === 0) raf = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf !== 0) cancelAnimationFrame(raf);
    };
  }, []);

  return <div className="reading-progress" style={{ transform: `scaleX(${scale})` }} aria-hidden="true" />;
}
