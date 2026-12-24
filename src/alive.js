// Layer for things that move every frame; the rest of the town is drawn once and kept.
export const ALIVE = 1;
export const alive = (o) => { o.traverse((c) => c.layers.set(ALIVE)); return o; };
