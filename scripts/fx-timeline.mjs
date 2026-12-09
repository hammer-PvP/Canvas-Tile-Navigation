/** Visual-only playback order. No Token, Tile or mechanical state is modified here. */
export const START_MODES = Object.freeze(['together', 'after', 'delay']);
export const MAX_DELAY_SECONDS = 3600;
export const NATURAL_LAYER_SAFETY_MS = 60000;

export function normalizeTiming(layer, index) {
  const rank = Number(layer?.playbackOrder);
  const delay = Number(layer?.delaySeconds);
  return {
    playbackOrder: Number.isFinite(rank) && rank >= 2 ? Math.min(16, Math.trunc(rank)) : index + 2,
    startMode: START_MODES.includes(layer?.startMode) ? layer.startMode : 'together',
    delaySeconds: Number.isFinite(delay) ? Math.max(0, Math.min(MAX_DELAY_SECONDS, delay)) : 1
  };
}

/** Input order is the visual stack. Primary always launches first, regardless
 * of Z-index. A stale After Previous preference on a non-natural group is
 * safely interpreted as an explicit delay (the form explains/normalizes this).
 */
export function playbackPlan(layers, lifetime) {
  return layers.map((layer, zIndex) => ({ ...layer, zIndex,
    ...(layer.id === 'primary' ? { playbackOrder: 1, startMode: 'together', delaySeconds: 0 }
      : normalizeTiming(layer, zIndex)) }))
    .sort((a,b) => a.playbackOrder - b.playbackOrder || a.zIndex - b.zIndex)
    .map((layer, i) => ({ ...layer, startMode: i === 0 ? 'together'
      : layer.startMode === 'after' && lifetime !== 'natural' ? 'delay' : layer.startMode }));
}

/** Keep the old 60 s watchdog for an entirely simultaneous natural stack.
 * Extend the allowance for explicit delays and additional sequential stages.
 */
export function naturalTimelineSafetyMs(layers) {
  const plan = playbackPlan(layers, 'natural');
  return NATURAL_LAYER_SAFETY_MS * (1 + plan.filter(l => l.startMode === 'after').length)
    + plan.reduce((sum, l) => sum + (l.startMode === 'delay' ? l.delaySeconds * 1000 : 0), 0);
}

function cancellable(promise, signal) {
  if (signal.aborted) { Promise.resolve(promise).catch(() => {}); return Promise.resolve(false); }
  return new Promise((resolve, reject) => {
    const stop = () => { signal.removeEventListener('abort', stop); resolve(false); };
    signal.addEventListener('abort', stop, { once: true });
    Promise.resolve(promise).then(value => { signal.removeEventListener('abort', stop); resolve(value); }, error => {
      signal.removeEventListener('abort', stop); reject(error);
    });
  });
}
function wait(ms, signal) {
  if (signal.aborted || ms <= 0) return Promise.resolve(!signal.aborted);
  return new Promise(resolve => {
    const finish = ok => { clearTimeout(timer); signal.removeEventListener('abort', stop); resolve(ok); };
    const stop = () => finish(false);
    const timer = setTimeout(() => finish(true), ms);
    signal.addEventListener('abort', stop, { once: true });
  });
}

/** Launch in temporal order, but allow concurrent playback. Delay is relative
 * to the previous launch, not its completion. Each launch returns its finite
 * completion promise; persistent layers never serve as completion barriers.
 * Abort immediately releases pending waits and prevents later launches.
 */
export async function runPlaybackPlan(plan, { signal, launch, deadline = Infinity, now = Date.now }) {
  let previousStart = now(), previousDone = Promise.resolve();
  const completions = [];
  for (const layer of plan) {
    if (signal.aborted || now() >= deadline) break;
    if (layer.startMode === 'after') await cancellable(previousDone, signal);
    else if (layer.startMode === 'delay') {
      const target = previousStart + layer.delaySeconds * 1000;
      if (target >= deadline) break;
      await wait(Math.max(0, target - now()), signal);
    }
    if (signal.aborted || now() >= deadline) break;
    previousStart = now();
    previousDone = Promise.resolve(launch(layer, deadline - previousStart));
    // A failed concurrent layer must be observed even before we reach the
    // final join. The owning run handles failure/cleanup through this signal.
    previousDone.catch(() => {});
    completions.push(previousDone);
  }
  await cancellable(Promise.all(completions), signal);
}
