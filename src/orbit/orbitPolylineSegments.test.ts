import { describe, it, expect } from 'vitest';
import { orbitSampleChordMeters, splitOrbitSamplesByChordGap } from './orbitPolylineSegments';
import type { OrbitSample } from './types';

function sample(lat: number, lon: number, altKm = 400): OrbitSample {
  return { tMs: 0, lat, lon, altKm };
}

describe('orbitPolylineSegments', () => {
  it('orbitSampleChordMeters: соседние точки у линии даты — небольшая хорда', () => {
    const a = sample(0, 179, 400);
    const b = sample(0, -179, 400);
    const d = orbitSampleChordMeters(a, b);
    expect(d).toBeLessThan(3_000_000);
    expect(d).toBeGreaterThan(100_000);
  });

  it('splitOrbitSamplesByChordGap: не режет плавную дугу без больших скачков', () => {
    const pts: OrbitSample[] = [sample(0, 0), sample(0, 1), sample(0, 2), sample(0, 3), sample(0, 4)];
    const runs = splitOrbitSamplesByChordGap(pts, 10_000_000);
    expect(runs.length).toBe(1);
    expect(runs[0]!.length).toBe(pts.length);
  });

  it('splitOrbitSamplesByChordGap: пересечение линии даты с малым шагом — один сегмент', () => {
    const pts: OrbitSample[] = [
      sample(0, 178),
      sample(0, 179),
      sample(0, -179),
      sample(0, -178),
    ];
    const runs = splitOrbitSamplesByChordGap(pts, 10_000_000);
    expect(runs.length).toBe(1);
  });

  it('splitOrbitSamplesByChordGap: отделяет участок после большого скачка по хорде', () => {
    const pts: OrbitSample[] = [
      sample(0, 0, 400),
      sample(0, 1, 400),
      sample(0, 179, 400),
      sample(0, -179, 400),
      sample(0, -178, 400),
    ];
    expect(orbitSampleChordMeters(pts[1]!, pts[2]!)).toBeGreaterThan(10_000_000);
    const runs = splitOrbitSamplesByChordGap(pts, 10_000_000);
    expect(runs.length).toBe(2);
    expect(runs[0]!.length).toBe(2);
    expect(runs[1]!.length).toBe(3);
  });
});
