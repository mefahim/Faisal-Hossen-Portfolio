"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type Theme = "light" | "dark";

/** Light/dark toggle (Phase 02 design system §2.2). Default is light;
 * the stored choice wins, otherwise the OS preference on first visit.
 * Only colours change — content, order and focus stay identical. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "dark" || current === "light") setTheme(current);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("fh-theme", next);
    } catch {
      // Private mode etc. — the toggle still works for this visit.
    }
    setTheme(next);
  }

  const isDark = mounted && theme === "dark";
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      aria-pressed={isDark}
    >
      {isDark ? <Sun aria-hidden="true" size={16} /> : <Moon aria-hidden="true" size={16} />}
      <span aria-hidden="true">{isDark ? "Light" : "Dark"}</span>
    </button>
  );
}
