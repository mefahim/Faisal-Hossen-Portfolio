// GA4 init (Phase 03 CSP hardening). External file so no inline script is
// needed and the strict hash CSP can allow it via 'self'.
// The measurement ID comes from the data-ga-id attribute on this script tag
// (set by <GoogleAnalytics />); without it, this file does nothing.
// gtag.js itself is loaded separately (afterInteractive); this file only
// defines window.gtag and queues the initial config — gtag.js processes
// the queue when it arrives, so load order between the two does not matter.
(function () {
  var el = document.querySelector("script[data-ga-id]");
  var id = el && el.getAttribute("data-ga-id");
  if (!id) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", id);
})();
