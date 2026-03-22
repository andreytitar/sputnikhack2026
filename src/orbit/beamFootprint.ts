import type { FootprintPoint } from './footprint';

const R_KM = 6371;

export type Vec3 = { x: number; y: number; z: number };

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function len(v: Vec3): number {
  return Math.sqrt(dot(v, v));
}

function normalize(v: Vec3): Vec3 {
  const L = len(v);
  if (L < 1e-15) return { x: 0, y: 0, z: 1 };
  return { x: v.x / L, y: v.y / L, z: v.z / L };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function scale(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function satEcefKm(latDeg: number, lonDeg: number, altKm: number): Vec3 {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const r = R_KM + altKm;
  const cl = Math.cos(lat);
  return {
    x: r * cl * Math.cos(lon),
    y: r * cl * Math.sin(lon),
    z: r * Math.sin(lat),
  };
}

function ecefToLatLonDeg(p: Vec3): FootprintPoint {
  const L = len(p);
  if (L < 1e-9) return { lat: 0, lon: 0 };
  const z = p.z / L;
  const lat = Math.asin(Math.min(1, Math.max(-1, z)));
  const lon = Math.atan2(p.y, p.x);
  return { lat: (lat * 180) / Math.PI, lon: (lon * 180) / Math.PI };
}

function enuBasis(latDeg: number, lonDeg: number): { east: Vec3; north: Vec3; up: Vec3 } {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const cl = Math.cos(lat);
  const sl = Math.sin(lat);
  const co = Math.cos(lon);
  const so = Math.sin(lon);
  const up: Vec3 = { x: cl * co, y: cl * so, z: sl };
  let east: Vec3 = { x: -so, y: co, z: 0 };
  east = normalize(add(east, scale(up, -dot(east, up))));
  const north = normalize(cross(up, east));
  return { east, north, up };
}

export function beamAxisFromNadir(
  latDeg: number,
  lonDeg: number,
  tiltFromNadirDeg: number,
  azimuthFromNorthDeg: number,
): Vec3 {
  const { east, north, up } = enuBasis(latDeg, lonDeg);
  const nadir: Vec3 = scale(up, -1);
  const tilt = (tiltFromNadirDeg * Math.PI) / 180;
  const az = (azimuthFromNorthDeg * Math.PI) / 180;
  const toward = add(scale(north, Math.cos(az)), scale(east, Math.sin(az)));
  const tw = normalize(toward);
  return normalize(add(scale(nadir, Math.cos(tilt)), scale(tw, Math.sin(tilt))));
}

function raySphereSmallestPositiveT(origin: Vec3, dir: Vec3, radiusKm: number): number | null {
  const a = 1;
  const b = 2 * dot(origin, dir);
  const c = dot(origin, origin) - radiusKm * radiusKm;
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const s = Math.sqrt(disc);
  const t1 = (-b - s) / (2 * a);
  const t2 = (-b + s) / (2 * a);
  const eps = 1e-6;
  const candidates = [t1, t2].filter((t) => t > eps);
  if (candidates.length === 0) return null;
  return Math.min(...candidates);
}

function orthonormalPerp(axis: Vec3): { e1: Vec3; e2: Vec3 } {
  let tmp: Vec3 =
    Math.abs(axis.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  const e1 = normalize(cross(axis, tmp));
  const e2 = normalize(cross(axis, e1));
  return { e1, e2 };
}

export function computeBeamFootprintRing(
  satLatDeg: number,
  satLonDeg: number,
  altKm: number,
  tiltFromNadirDeg: number,
  azimuthFromNorthDeg: number,
  beamHalfAngleDeg: number,
  samples = 72,
): FootprintPoint[] {
  const S = satEcefKm(satLatDeg, satLonDeg, altKm);
  const axis = beamAxisFromNadir(satLatDeg, satLonDeg, tiltFromNadirDeg, azimuthFromNorthDeg);
  const half = (beamHalfAngleDeg * Math.PI) / 180;
  const { e1, e2 } = orthonormalPerp(axis);

  const pts: FootprintPoint[] = [];
  for (let i = 0; i <= samples; i++) {
    const phi = (2 * Math.PI * i) / samples;
    const dir = normalize(
      add(
        add(scale(axis, Math.cos(half)), scale(e1, Math.sin(half) * Math.cos(phi))),
        scale(e2, Math.sin(half) * Math.sin(phi)),
      ),
    );
    const t = raySphereSmallestPositiveT(S, dir, R_KM);
    if (t == null) continue;
    const P = add(S, scale(dir, t));
    pts.push(ecefToLatLonDeg(P));
  }
  return pts.length >= 3 ? pts : [];
}

export interface GeoBeamLevelPreset {
  beamHalfAngleDeg: number;
  label: string;
}

export const GEO_BEAM_SIGNAL_LEVELS: GeoBeamLevelPreset[] = [
  { beamHalfAngleDeg: 2.5, label: 'номинал' },
  { beamHalfAngleDeg: 3.15, label: '−3 dB (условно)' },
  { beamHalfAngleDeg: 3.95, label: '−6 dB (условно)' },
];

export const GEO_DEMO_BEAM_AZIMUTHS_DEG = [0, 120, 240] as const;
