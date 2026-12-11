/* Açık/koyu tema anahtarı. Tercih yalnızca bu tarayıcıda saklanır. */
(function () {
  "use strict";
  var KEY = "laptop-rehberi-theme";

  function updateButton() {
    var btn = document.getElementById("theme-toggle");
    if (!btn) return;
    var dark = document.documentElement.dataset.theme === "dark";
    btn.textContent = dark ? "☀️ Açık tema" : "🌙 Koyu tema";
    btn.setAttribute("aria-pressed", String(dark));
  }

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(KEY, theme); } catch (e) { /* gizli mod olabilir */ }
    updateButton();
  }

  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("theme-toggle");
    if (btn) btn.addEventListener("click", function () {
      setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    });
    updateButton();
  });
})();
