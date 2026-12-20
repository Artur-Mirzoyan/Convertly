/* Runs before first paint so a saved theme never flashes the wrong colours. */
try {
  var t = localStorage.getItem('convertly:theme');
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
} catch (e) { /* storage unavailable: follow the system theme */ }
