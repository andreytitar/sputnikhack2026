import { propagateGeodetic, satrecFromLines } from './engine';
import type { TleEntry } from './types';
import { parseTleEpochUtcMs } from './tleEpoch';

function isFiniteGeo(lat: number, lon: number, altKm: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Number.isFinite(altKm) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

export function sanitizeTleCatalog(entries: TleEntry[]): TleEntry[] {
  const seen = new Set<number>();
  const out: TleEntry[] = [];

  for (const e of entries) {
    if (seen.has(e.noradId)) continue;

    const satrec = satrecFromLines(e.line1, e.line2);
    if (!satrec) continue;

    const satrecAny = satrec as { ecco?: number };
    const ecc = satrecAny.ecco ?? 0;
    if (ecc > 0.99) continue;

    const epochMs = parseTleEpochUtcMs(e.line1);
    const tMs = epochMs ?? Date.now();
    const r = propagateGeodetic(e.line1, e.line2, tMs);
    if (!r.ok) continue;
    const { lat, lon, altKm } = r.geo;
    if (!isFiniteGeo(lat, lon, altKm)) continue;
    if (altKm < -500 || altKm > 1_000_000) continue;

    seen.add(e.noradId);
    out.push(e);
  }

  return out;
}
