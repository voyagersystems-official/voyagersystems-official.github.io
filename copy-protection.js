/* Best-effort deterrence against casual copying and screenshot shortcuts. */
(function () {
  "use strict";
  var editable = 'input, textarea, select, [contenteditable="true"], [contenteditable=""], #vexa-chat-input';
  function isEditable(node) {
    return !!(node && node.closest && node.closest(editable));
  }
  function stop(event) {
    if (!isEditable(event.target)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
  ["contextmenu", "copy", "cut", "dragstart", "selectstart"].forEach(function (name) {
    document.addEventListener(name, stop, true);
  });
  document.addEventListener("keydown", function (event) {
    if (isEditable(event.target)) return;
    var key = (event.key || "").toLowerCase();
    if ((event.ctrlKey || event.metaKey) && ["c", "x", "u", "s", "p"].indexOf(key) !== -1) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
})();

/* Clickjacking deterrence: never allow this site to be shown inside a frame. */
if (window.top !== window.self) {
  try { window.top.location = window.self.location; } catch (e) { document.documentElement.innerHTML = ""; }
}
