import { sampleOrbitTrack, satrecFromLines } from './engine';
import type { OrbitSample } from './types';

export type OrbitPathMode = 'frozen' | 'ecef';

export function orbitalPeriodMs(line1: string, line2: string): number {
  const satrec = satrecFromLines(line1, line2) as { no?: number } | null;
  if (!satrec || typeof satrec.no !== 'number' || satrec.no <= 0) {
    return 90 * 60 * 1000;
  }
  const nRadPerSec = satrec.no / 60;
  const periodSec = (2 * Math.PI) / nRadPerSec;
  return periodSec * 1000;
}

export function computeOrbitPath(
  line1: string,
  line2: string,
  centerTimeMs: number,
  durationMs?: number,
  samples: number = 120,
  mode: OrbitPathMode = 'frozen',
): OrbitSample[] {
  const period = durationMs ?? orbitalPeriodMs(line1, line2);
  const startMs = centerTimeMs - period / 2;
  const step = Math.max(1000, Math.floor(period / samples));
  const opts =
    mode === 'frozen'
      ? { frozenGmstAtMs: centerTimeMs }
      : undefined;
  return sampleOrbitTrack(line1, line2, startMs, period, step, opts);
}
