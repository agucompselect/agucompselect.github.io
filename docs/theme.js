/* Açık/koyu tema anahtarı. Tercih yalnızca bu tarayıcıda saklanır. */
(function () {
  "use strict";
  var KEY = "laptop-rehberi-theme";

  function label(key, fallback) {
    return (window.I18N && window.I18N.t(key)) || fallback;
  }

  function updateButtons() {
    var dark = document.documentElement.dataset.theme === "dark";
    var textFull = dark ? "☀️ " + label("theme_light", "Açık tema") : "🌙 " + label("theme_dark", "Koyu tema");
    var aria = dark ? label("theme_light_aria", "Açık temaya geç") : label("theme_dark_aria", "Koyu temaya geç");

    document.querySelectorAll(".theme-toggle-full, #theme-toggle").forEach(function (btn) {
      btn.textContent = textFull;
      btn.setAttribute("aria-pressed", String(dark));
      btn.setAttribute("aria-label", aria);
    });

    document.querySelectorAll(".theme-toggle").forEach(function (btn) {
      btn.textContent = dark ? "☀️" : "🌙";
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
