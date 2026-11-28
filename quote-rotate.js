(function () {
  if (window.__vexaQuoteRotatorLoaded) return;
  window.__vexaQuoteRotatorLoaded = true;
  var quotes = [
    "Reading about it won't make you an expert. Doing it will. <span>Start now.</span>",
    "It's not too late to begin. It's too late to keep waiting.",
    "Your idea needs action, not another saved post.",
    "Keep learning. But learn by doing.",
    "Discipline beats motivation. Show up today."
  ];
  var sections = document.querySelectorAll('.quote-strip');
  var section = sections[0];
  var header = document.querySelector('.site-header');
  if (!section && !header) return;
  for (var i = 1; i < sections.length; i++) sections[i].remove();
  if (!section) {
    section = document.createElement('section');
    section.className = 'quote-strip';
    section.setAttribute('aria-label', 'A note from VEXA');
    section.innerHTML = '<div class="container"><p></p></div>';
    header.insertAdjacentElement('afterend', section);
  }
  var quote = section.querySelector('p');
  if (!quote) return;
  quote.id = 'vexa-rotating-quote';
  var style = document.createElement('style');
  style.textContent = '#vexa-rotating-quote{transition:opacity .35s ease}#vexa-rotating-quote.is-fading{opacity:0}';
  document.head.appendChild(style);
  quote.innerHTML = quotes[0];
  var current = 0;
  window.setInterval(function () {
    quote.classList.add('is-fading');
    window.setTimeout(function () {
      current = (current + 1) % quotes.length;
      quote.innerHTML = quotes[current];
      quote.classList.remove('is-fading');
    }, 350);
  }, 5000);
})();
