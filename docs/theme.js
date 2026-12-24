/* Açık/koyu tema anahtarı. Tercih yalnızca bu tarayıcıda saklanır. */
(function () {
  "use strict";
  var KEY = "laptop-rehberi-theme";

  var MOON_SVG = '<svg class="theme-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  var SUN_SVG = '<svg class="theme-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.2M12 19.3v2.2M4.93 4.93l1.56 1.56M17.51 17.51l1.56 1.56M2.5 12h2.2M19.3 12h2.2M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56"/></svg>';

  function label(key, fallback) {
    return (window.I18N && window.I18N.t(key)) || fallback;
  }

  function updateButtons() {
    var dark = document.documentElement.dataset.theme === "dark";
    var icon = dark ? SUN_SVG : MOON_SVG;
    var text = dark ? label("theme_light", "Açık tema") : label("theme_dark", "Koyu tema");
    var aria = dark ? label("theme_light_aria", "Açık temaya geç") : label("theme_dark_aria", "Koyu temaya geç");

    document.querySelectorAll(".theme-toggle-full, #theme-toggle").forEach(function (btn) {
      btn.innerHTML = icon + "<span>" + text + "</span>";
      btn.setAttribute("aria-pressed", String(dark));
      btn.setAttribute("aria-label", aria);
      btn.title = aria;
    });

    document.querySelectorAll(".theme-toggle").forEach(function (btn) {
      btn.innerHTML = icon;
      btn.setAttribute("aria-pressed", String(dark));
      btn.setAttribute("aria-label", aria);
      btn.title = aria;
    });
  }

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(KEY, theme); } catch (e) { /* gizli mod olabilir */ }
    updateButtons();
  }

  function toggleTheme() {
    setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".theme-toggle, .theme-toggle-full, #theme-toggle").forEach(function (btn) {
      btn.addEventListener("click", toggleTheme);
    });
    updateButtons();
  });

  document.addEventListener("langchange", updateButtons);
})();
