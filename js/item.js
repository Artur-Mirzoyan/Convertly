import { detect, targetsFor, defaultTarget, ENCODE_CHECK, UNSUPPORTED_MESSAGE } from './config.js';
import { canEncode } from './utils/support.js';

let nextId = 0;

export const isBusy = (item) => item.state === 'queued' || item.state === 'running';

/** Items that still need converting, including finished ones whose options have since changed. */
export const needsConvert = (item) =>
  Boolean(item.kind) && !isBusy(item) && (item.state === 'idle' || item.state === 'error' || (item.state === 'done' && item.stale));

/** Output formats this browser can actually write for the item. */
function availableTargets(kind, ext) {
  return targetsFor(kind, ext).filter((t) => kind !== 'image' || !ENCODE_CHECK[t] || canEncode(ENCODE_CHECK[t]));
}

/**
 * state: idle | queued | running | done | error | unsupported
 */
export function createItem(file) {
  const { ext, kind } = detect(file);
  const targets = kind ? availableTargets(kind, ext) : [];
  return {
    id: ++nextId,
    file,
    ext,
    kind,
    targets,
    target: kind ? defaultTarget(ext, targets) : null,
    state: kind ? 'idle' : 'unsupported',
    message: kind ? '' : UNSUPPORTED_MESSAGE,
    progress: null, // 0..1 once known
    blob: null,
    outName: null,
    stale: false,
    delivered: false,
    removed: false,
  };
}

/** Forget any result and return to the starting state. */
export function resetResult(item) {
  item.blob = null;
  item.outName = null;
  item.progress = null;
  item.stale = false;
  item.delivered = false;
  if (item.kind) {
    item.state = 'idle';
    item.message = '';
  }
}
