import { MAX_DISPLAY_HEIGHT_ABOVE_ELLIPSOID_M } from './sceneLimits';

export type SatAltitudeDisplayMode = 'standard' | 'amplified';

const MULT: Record<SatAltitudeDisplayMode, number> = {
  standard: 3,
  amplified: 8,
};

export function altitudeDisplayMultiplier(mode: SatAltitudeDisplayMode): number {
  return MULT[mode];
}

export function displayHeightMeters(altKm: number, mode: SatAltitudeDisplayMode): number {
  if (!Number.isFinite(altKm) || altKm < 0) return 0;
  const raw = altKm * 1000 * MULT[mode];
  return Math.min(raw, MAX_DISPLAY_HEIGHT_ABOVE_ELLIPSOID_M);
}

export function altitudePixelExtra(altKm: number): number {
  if (!Number.isFinite(altKm) || altKm < 0) return 0;
  if (altKm < 2000) {
    return Math.min(6, Math.max(0, (altKm - 220) / 95));
  }
  const log = Math.log10(altKm / 2000);
  return 6 + Math.min(8, 2.2 + log * 5.5);
}
