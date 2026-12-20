import { isBusy } from './item.js';

/** Runs at most `limit` conversions at once so large batches don't exhaust memory. */
export function createQueue({ limit = 2, run, onQueued, onDrain }) {
  const waiting = [];
  let active = 0;

  function pump() {
    while (active < limit && waiting.length) {
      const item = waiting.shift();
      if (item.removed) continue;
      active++;
      Promise.resolve(run(item))
        .catch(() => {})
        .finally(() => {
          active--;
          pump();
          if (!active && !waiting.length) onDrain();
        });
    }
  }

  return {
    enqueue(items) {
      for (const item of items) {
        if (!item.kind || isBusy(item)) continue;
        item.state = 'queued';
        item.progress = null;
        item.message = '';
        waiting.push(item);
        onQueued(item);
      }
      pump();
    },
  };
}
