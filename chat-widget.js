/* Voyager Systems chat helper: Voy. Self-contained, no dependencies. */
(function () {
  "use strict";

  /* Maintenance mode: every page redirects to maintenance.html. To bring the site back online, remove this block and commit. */
  if (!/maintenance\.html$/.test(window.location.pathname)) {
    window.location.replace("/maintenance.html");
    return;
  }

})();
