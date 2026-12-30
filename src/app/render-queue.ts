// Batches all store updates of one task into a single render. The drawing itself is set by main.ts, so every module can
// ask for a render without importing the views.

let draw: (() => void) | null = null;
let queued = false;

export function onRender(render: () => void) {
  draw = render;
}

export function scheduleRender() {
  if (queued) return;
  queued = true;
  queueMicrotask(() => {
    queued = false;
    draw?.();
  });
}
