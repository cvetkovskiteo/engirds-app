import type { WorldEngine } from './engine';

/** The single mounted world engine, so the loading screen and dev tools can reach it. */
let current: WorldEngine | null = null;

export function setWorld(engine: WorldEngine | null) {
  current = engine;
}

export function getWorld(): WorldEngine | null {
  return current;
}
