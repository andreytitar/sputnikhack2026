export type NoradId = number;

export interface TleEntry {
  noradId: NoradId;
  name: string;
  line1: string;
  line2: string;
}

export interface GeodeticDeg {
  lat: number;
  lon: number;
  altKm: number;
}

export interface PropagationResult {
  noradId: NoradId;
  ok: boolean;
  geo?: GeodeticDeg;
  error?: string;
}

export interface OrbitSample {
  tMs: number;
  lat: number;
  lon: number;
  altKm: number;
}
