import { h } from '../utils/dom.js';

/** Short messages near the bottom of the screen. The container is an ARIA live region. */
export function toast(message, { type = 'info', timeout = 4500 } = {}) {
  const host = document.getElementById('toasts');
  if (!host) return;
  const el = h('p', { class: `toast${type === 'error' ? ' toast--error' : ''}` }, message);
  host.append(el);
  while (host.children.length > 3) host.firstElementChild.remove();
  setTimeout(() => el.remove(), timeout);
}
