import type { NoradId } from './types';
import { propagateSatrecGeodetic, satrecFromLines } from './engine';

export const PASS_NEAR_POINT_ANGLE_MIN = 3;
export const PASS_NEAR_POINT_ANGLE_MAX = 28;
export const PASS_NEAR_POINT_DEFAULT_ANGLE_DEG = 10;

const EARTH_MEAN_RADIUS_M = 6371008.8;

export function clampPassNearPointAngleDeg(v: number): number {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return PASS_NEAR_POINT_DEFAULT_ANGLE_DEG;
  return Math.max(PASS_NEAR_POINT_ANGLE_MIN, Math.min(PASS_NEAR_POINT_ANGLE_MAX, n));
}

export function passNearPointSurfaceRadiusMeters(angleDeg: number): number {
  return EARTH_MEAN_RADIUS_M * ((angleDeg * Math.PI) / 180);
}

export interface PassWindow {
  noradId: NoradId;
  name: string;
  closestTimeMs: number;
  minAngleDeg: number;
}

export function greatCircleDeg(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return (c * 180) / Math.PI;
}

export function findPassesNearPoint(
  entries: { noradId: NoradId; name: string; line1: string; line2: string }[],
  latDeg: number,
  lonDeg: number,
  t0Ms: number,
  t1Ms: number,
  stepMs: number,
  maxAngleDeg: number,
): PassWindow[] {
  const results: PassWindow[] = [];
  for (const e of entries) {
    const satrec = satrecFromLines(e.line1, e.line2);
    if (!satrec) continue;
    let bestT = t0Ms;
    let bestAng = 180;
    for (let t = t0Ms; t <= t1Ms; t += stepMs) {
      const geo = propagateSatrecGeodetic(satrec, t);
      if (!geo) continue;
      const ang = greatCircleDeg(latDeg, lonDeg, geo.lat, geo.lon);
      if (ang < bestAng) {
        bestAng = ang;
        bestT = t;
      }
    }
    if (bestAng < maxAngleDeg) {
      results.push({
        noradId: e.noradId,
        name: e.name,
        closestTimeMs: bestT,
        minAngleDeg: bestAng,
      });
    }
  }
  results.sort((a, b) => a.minAngleDeg - b.minAngleDeg);
  return results;
}
