/* Voyager Systems accessibility menu. Settings live only in this browser (localStorage). No data is sent anywhere. */
(function () {
  "use strict";
  var KEY = "vexa-a11y";
  var root = document.documentElement;
  var DEFAULTS = { text: 0, contrast: false, links: false, font: false, motion: false };
  var TEXT_PCT = [100, 112, 125, 150];
  var s = load();

  function load() {
    var o = {};
    try { o = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
    var r = {};
    r.text = (typeof o.text === "number" && o.text >= 0 && o.text <= 3) ? Math.floor(o.text) : 0;
    ["contrast", "links", "font", "motion"].forEach(function (k) { r[k] = o[k] === true; });
    return r;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function apply() {
    for (var i = 1; i <= 3; i++) root.classList.toggle("a11y-text-" + i, s.text === i);
    root.classList.toggle("a11y-contrast", s.contrast);
    root.classList.toggle("a11y-links", s.links);
    root.classList.toggle("a11y-font", s.font);
    root.classList.toggle("a11y-motion", s.motion);
  }
  apply();

  function build() {
    if (document.getElementById("vexa-a11y-btn")) return;
    var link = document.createElement("link");
    link.rel = "stylesheet"; link.href = "a11y-menu.css";
    document.head.appendChild(link);

    var btn = document.createElement("button");
    btn.id = "vexa-a11y-btn"; btn.type = "button";
    btn.setAttribute("aria-label", "Accessibility menu");
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "vexa-a11y-panel");
    btn.title = "Accessibility menu";
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="4.6" r="1.8"/><path d="M4.5 8.4l7.5 1.2 7.5-1.2M12 9.6v4.6m0 0l-3 6.2m3-6.2l3 6.2"/></svg>';

    var panel = document.createElement("div");
    panel.id = "vexa-a11y-panel"; panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "vexa-a11y-title");

    panel.innerHTML =
      '<div class="a11y-head"><h2 id="vexa-a11y-title">Accessibility</h2>' +
      '<button type="button" class="a11y-close" aria-label="Close accessibility menu">\u2715</button></div>' +
      '<div class="a11y-row"><span class="a11y-label" id="vexa-a11y-textlabel">Text size: <strong id="vexa-a11y-textval"></strong></span>' +
      '<button type="button" id="vexa-a11y-smaller" aria-label="Smaller text">A\u2212</button>' +
      '<button type="button" id="vexa-a11y-larger" aria-label="Larger text">A+</button></div>' +
      toggleHtml("contrast", "High contrast") +
      toggleHtml("links", "Underline links") +
      toggleHtml("font", "Readable font") +
      toggleHtml("motion", "Reduce motion") +
      '<button type="button" class="a11y-reset" id="vexa-a11y-reset">Reset all</button>' +
      '<p class="a11y-note">Saved only in this browser. Nothing is sent anywhere.</p>' +
      '<div class="a11y-live" id="vexa-a11y-live" role="status" aria-live="polite" style="position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;"></div>';

    document.body.appendChild(btn);
    document.body.appendChild(panel);

    var live = panel.querySelector("#vexa-a11y-live");
    var textVal = panel.querySelector("#vexa-a11y-textval");
    var smaller = panel.querySelector("#vexa-a11y-smaller");
    var larger = panel.querySelector("#vexa-a11y-larger");

    function toggleHtml(k, label) {
      return '<button type="button" class="a11y-toggle" data-k="' + k + '" aria-pressed="false"><span>' + label + '</span><span class="a11y-state">Off</span></button>';
    }
    function paint(msg) {
      textVal.textContent = TEXT_PCT[s.text] + "%";
      smaller.disabled = s.text === 0; larger.disabled = s.text === 3;
      smaller.setAttribute("aria-disabled", String(s.text === 0));
      larger.setAttribute("aria-disabled", String(s.text === 3));
      panel.querySelectorAll(".a11y-toggle").forEach(function (t) {
        var on = !!s[t.getAttribute("data-k")];
        t.setAttribute("aria-pressed", on ? "true" : "false");
        t.lastChild.textContent = on ? "On" : "Off";
      });
      if (msg) live.textContent = msg;
    }
    function change(msg) { save(); apply(); paint(msg); }

    smaller.addEventListener("click", function () { if (s.text > 0) { s.text--; change("Text size " + TEXT_PCT[s.text] + " percent"); } });
    larger.addEventListener("click", function () { if (s.text < 3) { s.text++; change("Text size " + TEXT_PCT[s.text] + " percent"); } });
    panel.querySelectorAll(".a11y-toggle").forEach(function (t) {
      t.addEventListener("click", function () {
        var k = t.getAttribute("data-k"); s[k] = !s[k];
        change(t.firstChild.textContent + (s[k] ? " on" : " off"));
      });
    });
    panel.querySelector("#vexa-a11y-reset").addEventListener("click", function () {
      s = { text: DEFAULTS.text, contrast: false, links: false, font: false, motion: false };
      try { localStorage.removeItem(KEY); } catch (e) {}
      apply(); paint("All accessibility settings reset");
    });

    function focusables() {
      return Array.prototype.filter.call(panel.querySelectorAll("button"), function (b) { return !b.disabled; });
    }
    function open() {
      panel.hidden = false; btn.setAttribute("aria-expanded", "true");
      paint();
      var f = focusables(); (f[1] || f[0]).focus();
    }
    function close(refocus) {
      panel.hidden = true; btn.setAttribute("aria-expanded", "false");
      if (refocus) btn.focus();
    }
    btn.addEventListener("click", function () { if (panel.hidden) open(); else close(true); });
    panel.querySelector(".a11y-close").addEventListener("click", function () { close(true); });
    document.addEventListener("keydown", function (e) {
      if (panel.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); return; }
      if (e.key === "Tab") {
        var f = focusables(); if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (!panel.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }, true);
    document.addEventListener("mousedown", function (e) {
      if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) close(false);
    });
    paint();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
