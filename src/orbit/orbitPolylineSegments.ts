import type { OrbitSample } from './types';

const WGS84_A = 6378137;
const WGS84_E2 = 0.006694379990141316;

const D2R = Math.PI / 180;

function llhToEcefMeters(latDeg: number, lonDeg: number, heightM: number): [number, number, number] {
  const φ = latDeg * D2R;
  const λ = lonDeg * D2R;
  const sinφ = Math.sin(φ);
  const cosφ = Math.cos(φ);
  const N = WGS84_A / Math.sqrt(1 - WGS84_E2 * sinφ * sinφ);
  const x = (N + heightM) * cosφ * Math.cos(λ);
  const y = (N + heightM) * cosφ * Math.sin(λ);
  const z = (N * (1 - WGS84_E2) + heightM) * sinφ;
  return [x, y, z];
}

export function orbitSampleChordMeters(a: OrbitSample, b: OrbitSample): number {
  const ha = a.altKm * 1000;
  const hb = b.altKm * 1000;
  const [x1, y1, z1] = llhToEcefMeters(a.lat, a.lon, ha);
  const [x2, y2, z2] = llhToEcefMeters(b.lat, b.lon, hb);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function splitOrbitSamplesByChordGap(
  samples: OrbitSample[],
  maxChordMeters: number,
): OrbitSample[][] {
  if (samples.length < 2) return samples.length === 1 ? [[samples[0]!]] : [];

  const runs: OrbitSample[][] = [];
  let run: OrbitSample[] = [samples[0]!];

  for (let i = 1; i < samples.length; i++) {
    const prev = samples[i - 1]!;
    const cur = samples[i]!;
    const d = orbitSampleChordMeters(prev, cur);
    if (d > maxChordMeters) {
      if (run.length >= 2) runs.push(run);
      run = [cur];
    } else {
      run.push(cur);
    }
  }
  if (run.length >= 2) runs.push(run);
  return runs;
}
