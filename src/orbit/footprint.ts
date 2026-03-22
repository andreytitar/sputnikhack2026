import { greatCircleDeg } from './passes';

const R_EARTH_KM = 6371;

export interface FootprintPoint {
  lat: number;
  lon: number;
}

export function computeFootprint(
  satLatDeg: number,
  satLonDeg: number,
  altKm: number,
  minElevationDeg = 0,
  samples = 72,
): FootprintPoint[] {
  const satLatRad = (satLatDeg * Math.PI) / 180;
  const satLonRad = (satLonDeg * Math.PI) / 180;

  const elevRad = (minElevationDeg * Math.PI) / 180;
  const rho = Math.acos(R_EARTH_KM / (R_EARTH_KM + altKm) * Math.cos(elevRad)) - elevRad;

  const points: FootprintPoint[] = [];
  for (let i = 0; i <= samples; i++) {
    const bearing = (2 * Math.PI * i) / samples;

    const lat2 = Math.asin(
      Math.sin(satLatRad) * Math.cos(rho) +
        Math.cos(satLatRad) * Math.sin(rho) * Math.cos(bearing),
    );

    const dLon = Math.atan2(
      Math.sin(bearing) * Math.sin(rho) * Math.cos(satLatRad),
      Math.cos(rho) - Math.sin(satLatRad) * Math.sin(lat2),
    );

    const lon2 = satLonRad + dLon;

    points.push({
      lat: (lat2 * 180) / Math.PI,
      lon: (lon2 * 180) / Math.PI,
    });
  }

  return points;
}

export function footprintHalfAngleDeg(altKm: number, minElevationDeg = 0): number {
  const elevRad = (minElevationDeg * Math.PI) / 180;
  const rho = Math.acos((R_EARTH_KM / (R_EARTH_KM + altKm)) * Math.cos(elevRad)) - elevRad;
  return (rho * 180) / Math.PI;
}

export function isPointCoveredByFootprint(
  satLatDeg: number,
  satLonDeg: number,
  altKm: number,
  ptLatDeg: number,
  ptLonDeg: number,
  minElevationDeg = 0,
): boolean {
  const limit = footprintHalfAngleDeg(altKm, minElevationDeg);
  return greatCircleDeg(satLatDeg, satLonDeg, ptLatDeg, ptLonDeg) <= limit;
}
