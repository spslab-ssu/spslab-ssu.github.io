/*
  Light / dark toggle in the header. Default follows the OS setting; a click stores the choice
  (localStorage "theme") on <html data-theme>. Fires a "themechange" event for scripts that draw colours.
*/
(function () {
  "use strict";
  var root = document.documentElement;
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function current() {
    return root.getAttribute("data-theme") || (media && media.matches ? "dark" : "light");
  }
  function announce() {
    document.dispatchEvent(new CustomEvent("themechange", { detail: current() }));
  }

  function init() {
    document.querySelectorAll(".theme-toggle").forEach(function (b) {
      b.addEventListener("click", function () {
        var next = current() === "dark" ? "light" : "dark";
        root.setAttribute("data-theme", next);
        try { localStorage.setItem("theme", next); } catch (e) {}
        announce();
      });
    });
    if (media && media.addEventListener) {
      media.addEventListener("change", function () { if (!root.getAttribute("data-theme")) announce(); });
    }
  }

  window.siteTheme = current;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
