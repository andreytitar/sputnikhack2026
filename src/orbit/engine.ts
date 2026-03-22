import {
  twoline2satrec,
  propagate,
  gstime,
  eciToGeodetic,
  type SatRec,
} from 'satellite.js';
import type { GeodeticDeg, OrbitSample, PropagationResult } from './types';
import type { NoradId } from './types';
import { validateTlePair } from './tle';

const RAD2DEG = 180 / Math.PI;

export function satrecFromLines(line1: string, line2: string): SatRec | null {
  if (!validateTlePair(line1, line2)) return null;
  try {
    return twoline2satrec(line1, line2);
  } catch {
    return null;
  }
}

export function propagateGeodetic(
  line1: string,
  line2: string,
  timeMs: number,
): { ok: true; geo: GeodeticDeg } | { ok: false; error: string } {
  const satrec = satrecFromLines(line1, line2);
  if (!satrec) return { ok: false, error: 'bad_tle' };
  const geo = propagateSatrecGeodetic(satrec, timeMs);
  if (!geo) return { ok: false, error: 'propagate_failed' };
  return { ok: true, geo };
}

export function propagateSatrecGeodetic(satrec: SatRec, timeMs: number): GeodeticDeg | null {
  const date = new Date(timeMs);
  const pv = propagate(satrec, date);
  if (!pv || typeof pv === 'boolean') {
    return null;
  }
  const gmst = gstime(date);
  const gd = eciToGeodetic(pv.position, gmst);
  return {
    lat: gd.latitude * RAD2DEG,
    lon: gd.longitude * RAD2DEG,
    altKm: gd.height,
  };
}

export function propagateOne(
  noradId: NoradId,
  line1: string,
  line2: string,
  timeMs: number,
): PropagationResult {
  const r = propagateGeodetic(line1, line2, timeMs);
  if (!r.ok) return { noradId, ok: false, error: r.error };
  return { noradId, ok: true, geo: r.geo };
}

export interface SampleOrbitTrackOptions {
  frozenGmstAtMs?: number;
}

export function sampleOrbitTrack(
  line1: string,
  line2: string,
  startMs: number,
  durationMs: number,
  stepMs: number,
  options?: SampleOrbitTrackOptions,
): OrbitSample[] {
  const satrec = satrecFromLines(line1, line2);
  if (!satrec) return [];
  const gmstFixed =
    options?.frozenGmstAtMs != null ? gstime(new Date(options.frozenGmstAtMs)) : null;

  const out: OrbitSample[] = [];
  const pushAt = (timeMs: number) => {
    const date = new Date(timeMs);
    const pv = propagate(satrec, date);
    if (!pv || typeof pv === 'boolean') return;
    const gmst = gmstFixed ?? gstime(date);
    const gd = eciToGeodetic(pv.position, gmst);
    out.push({
      tMs: timeMs,
      lat: gd.latitude * RAD2DEG,
      lon: gd.longitude * RAD2DEG,
      altKm: gd.height,
    });
  };

  for (let t = 0; t <= durationMs; t += stepMs) {
    pushAt(startMs + t);
  }

  const endMs = startMs + durationMs;
  const last = out[out.length - 1];
  if (last == null || Math.abs(last.tMs - endMs) > stepMs * 0.5) {
    pushAt(endMs);
  }

  if (gmstFixed != null && out.length >= 2) {
    const f = out[0];
    if (f != null) {
      out.push({
        tMs: endMs,
        lat: f.lat,
        lon: f.lon,
        altKm: f.altKm,
      });
    }
  }

  return out;
}
