declare module 'satellite.js' {
  export interface SatRec {
    satnum: string;
    error: number;
    no?: number;
    eccentricity?: number;
    ecco?: number;
  }

  export interface EciVec3 {
    x: number;
    y: number;
    z: number;
  }

  export interface PositionAndVelocity {
    position: EciVec3;
    velocity: EciVec3;
  }

  export interface Geodetic {
    longitude: number;
    latitude: number;
    height: number;
  }

  export function twoline2satrec(line1: string, line2: string): SatRec;
  export function propagate(satrec: SatRec, date?: Date): PositionAndVelocity | boolean;
  export function gstime(date: Date): number;
  export function eciToGeodetic(eci: EciVec3, gmst: number): Geodetic;
}
