(function () {
  var quotes = [
    "Reading about it won't make you an expert. Doing it will. <span>Start now.</span>",
    "It's not too late to begin. It's too late to keep waiting.",
    "Your idea needs action, not another saved post.",
    "Keep learning. But learn by doing.",
    "Discipline beats motivation. Show up today."
  ];
  var header = document.querySelector('.site-header');
  if (!header) return;
  var style = document.createElement('style');
  style.textContent = '.quote-strip p{transition:opacity .35s ease}.quote-strip p.is-fading{opacity:0}';
  document.head.appendChild(style);
  var section = document.createElement('section');
  section.className = 'quote-strip';
  section.setAttribute('aria-label', 'A note from VEXA');
  section.innerHTML = '<div class="container"><p id="vexa-rotating-quote"></p></div>';
  header.insertAdjacentElement('afterend', section);
  var quote = document.getElementById('vexa-rotating-quote');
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
