export const WORKER_ITEMS_PER_BATCH = 20_000;

export const MANY_SATELLITES_HINT_THRESHOLD = 4000;

export const DEFAULT_MAX_RENDERED_SATELLITES = 3000;

export const MIN_MAX_RENDERED_SATELLITES = 500;

export const MAX_MAX_RENDERED_SATELLITES = 20_000;

export function clampMaxRenderedSatellites(n: number): number {
  return Math.max(MIN_MAX_RENDERED_SATELLITES, Math.min(MAX_MAX_RENDERED_SATELLITES, Math.round(Number(n) || 0)));
}

export const MAX_DISPLAY_HEIGHT_ABOVE_ELLIPSOID_M = 120_000_000;

export const ORBIT_REBUILD_MIN_WALL_MS_WHILE_PLAYING = 240;

export const ORBIT_SAMPLES_WHILE_PLAYING = 72;

export const ORBIT_SAMPLES_PAUSED = 120;

export const MAX_PASS_SEARCH_SATS = 400;

export const PASS_SEARCH_CHUNK = 10;

export const MAX_COVERAGE_FOOTPRINTS = 28;
