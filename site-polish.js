/* Voyager Systems site polish: dark/light theme toggle + subtle reveal animations. */
(function () {
  "use strict";
  /* MAINTENANCE-REDIRECT: remove this line to restore the site. */
  if (!/\/maintenance\.html$/.test(location.pathname)) { location.replace("/maintenance.html"); return; }

  var KEY = "vexa-theme";
  function systemTheme() {
    try { return (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark"; }
    catch (e) { return "dark"; }
  }
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function apply(t) { document.documentElement.setAttribute("data-theme", t); }
  function current() { return document.documentElement.getAttribute("data-theme") || stored() || systemTheme(); }

  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4.4"/><path d="M12 2.6v2.4M12 19v2.4M2.6 12H5M19 12h2.4M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13.2A8 8 0 1 1 10.8 4a6.4 6.4 0 0 0 9.2 9.2z"/></svg>';

  function paint(btn) {
    var dark = current() === "dark";
    btn.innerHTML = dark ? SUN : MOON;
    btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    btn.title = dark ? "Switch to light mode" : "Switch to dark mode";
  }

  function initTheme() {
    if (!document.documentElement.getAttribute("data-theme")) apply(stored() || systemTheme());
    var btn = document.createElement("button");
    btn.id = "vexa-theme-toggle";
    btn.type = "button";
    paint(btn);
    btn.addEventListener("click", function () {
      var next = current() === "dark" ? "light" : "dark";
      apply(next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
      paint(btn);
    });
    document.body.appendChild(btn);
    try {
      window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", function (e) {
        if (!stored()) { apply(e.matches ? "light" : "dark"); paint(btn); }
      });
    } catch (e) {}
  }

  function initReveal() {
    var reduce = false;
    try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    if (reduce || !("IntersectionObserver" in window)) return;
    var targets = document.querySelectorAll(".section-head, .card, .price-card, .split > div, .hero .inner > *, .page-hero .inner > *");
    if (!targets.length) return;
    targets.forEach(function (el) { el.classList.add("js-reveal"); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* Rebrand notice: slim bar on the homepage, plus a line in every page footer. */
  function initNotice() {
    var msg = "We have a new name: Voyager Systems (formerly VEXA).";
    var st = document.createElement("style");
    st.textContent = ".rebrand-bar{background:var(--bg-alt);color:var(--text);border-bottom:1px solid var(--border-strong);text-align:center;font-size:.875rem;line-height:1.4;padding:.45rem 1rem;margin:0}";
    document.head.appendChild(st);
    var foot = document.querySelector(".site-footer .footer-note");
    if (foot) {
      var fp = document.createElement("p");
      fp.className = "footer-note";
      fp.textContent = msg;
      foot.parentNode.insertBefore(fp, foot);
    }
    var path = location.pathname.replace(/\/+$/, "");
    var home = path === "" || /\/index\.html$/.test(path);
    if (home) {
      var bar = document.createElement("p");
      bar.className = "rebrand-bar";
      bar.setAttribute("role", "note");
      bar.textContent = msg;
      var skip = document.querySelector(".skip-link");
      if (skip && skip.nextSibling) skip.parentNode.insertBefore(bar, skip.nextSibling);
      else document.body.insertBefore(bar, document.body.firstChild);
    }
  }

  function init() { initTheme(); initReveal(); initNotice(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
