export const FOOTPRINT_WORK_ELEVATION_MIN = 1;
export const FOOTPRINT_WORK_ELEVATION_MAX = 60;
export const FOOTPRINT_WORK_ELEVATION_DEFAULT = 10;

export function clampFootprintWorkElevationDeg(v: number): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return FOOTPRINT_WORK_ELEVATION_DEFAULT;
  return Math.min(FOOTPRINT_WORK_ELEVATION_MAX, Math.max(FOOTPRINT_WORK_ELEVATION_MIN, n));
}
