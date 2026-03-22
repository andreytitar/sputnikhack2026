import { propagateSatrecGeodetic, satrecFromLines } from './engine';
import { isPointCoveredByFootprint } from './footprint';

export type FootprintCoverageResult =
  | { kind: 'inside' }
  | { kind: 'at'; timeMs: number }
  | { kind: 'none' };

export function findNextFootprintCoverageTime(
  line1: string,
  line2: string,
  ptLat: number,
  ptLon: number,
  t0Ms: number,
  horizonMs: number,
  stepMs: number,
  minElevationDeg = 0,
): FootprintCoverageResult {
  const satrec = satrecFromLines(line1, line2);
  if (!satrec) return { kind: 'none' };
  const p0 = propagateSatrecGeodetic(satrec, t0Ms);
  if (!p0) return { kind: 'none' };
  if (isPointCoveredByFootprint(p0.lat, p0.lon, p0.altKm, ptLat, ptLon, minElevationDeg)) {
    return { kind: 'inside' };
  }

  const tEnd = t0Ms + horizonMs;
  for (let t = t0Ms + stepMs; t <= tEnd; t += stepMs) {
    const geo = propagateSatrecGeodetic(satrec, t);
    if (!geo) continue;
    if (isPointCoveredByFootprint(geo.lat, geo.lon, geo.altKm, ptLat, ptLon, minElevationDeg)) {
      return { kind: 'at', timeMs: t };
    }
  }
  return { kind: 'none' };
}
