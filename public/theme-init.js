// Theme init (Phase 03 CSP hardening). Runs before hydration so the stored
// choice (or OS preference on first visit) applies without a flash.
// External file (loaded via next/script src) so no inline script is needed
// and the strict hash CSP can allow it via 'self'. Default is light.
(function () {
  try {
    var t = localStorage.getItem("fh-theme");
    if (t !== "light" && t !== "dark") {
      t = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    document.documentElement.setAttribute("data-theme", t);
  } catch (e) {}
})();
