/** Theme switcher: system, light or dark, remembered between visits. */

const KEY = 'convertly:theme';
const ORDER = ['system', 'light', 'dark'];

export function initTheme(button) {
  let mode = 'system';
  try {
    const saved = localStorage.getItem(KEY);
    if (ORDER.includes(saved)) mode = saved;
  } catch { /* storage unavailable */ }

  const next = () => ORDER[(ORDER.indexOf(mode) + 1) % ORDER.length];

  function apply() {
    const root = document.documentElement;
    if (mode === 'system') delete root.dataset.theme;
    else root.dataset.theme = mode;
    button.dataset.mode = mode;
    const label = `Theme: ${mode}. Switch to ${next()}.`;
    button.setAttribute('aria-label', label);
    button.title = label;
  }

  button.addEventListener('click', () => {
    mode = next();
    try {
      if (mode === 'system') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, mode);
    } catch { /* storage unavailable */ }
    apply();
  });
  apply();
}
