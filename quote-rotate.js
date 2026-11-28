(function () {
  var quotes = [
    "Reading about it won't make you an expert. Doing it will. <span>Start now.</span>",
    "It's not too late to begin. It's too late to keep waiting.",
    "Your idea needs action, not another saved post.",
    "Keep learning. But learn by doing.",
    "Discipline beats motivation. Show up today."
  ];
  var quote = document.getElementById('vexa-rotating-quote');
  if (!quote) return;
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
