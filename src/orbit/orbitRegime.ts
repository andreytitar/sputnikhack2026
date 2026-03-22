import { twoline2satrec } from 'satellite.js';
import { validateTlePair } from './tle';

export type OrbitRegime = 'LEO' | 'MEO' | 'GEO' | 'HEO';

const R_EARTH_KM = 6378.137;
const MU_KM3_S2 = 398600.4418;

type SatRecLike = {
  error: number;
  no?: number;
  ecco?: number;
};

export function orbitRegimeFromTle(line1: string, line2: string): OrbitRegime {
  if (!validateTlePair(line1, line2)) return 'LEO';
  let satrec: SatRecLike;
  try {
    satrec = twoline2satrec(line1, line2) as SatRecLike;
  } catch {
    return 'LEO';
  }
  if (satrec.error !== 0) return 'LEO';

  const no = satrec.no;
  if (no == null || !Number.isFinite(no) || no <= 0) return 'LEO';

  const nRadPerSec = no / 60;
  const periodSec = (2 * Math.PI) / nRadPerSec;
  const aKm = Math.cbrt((MU_KM3_S2 * periodSec * periodSec) / (4 * Math.PI * Math.PI));
  const e = satrec.ecco ?? 0;
  const hAvg = aKm - R_EARTH_KM;
  const revsPerDay = 86400 / periodSec;

  if (revsPerDay >= 0.95 && revsPerDay <= 1.08) return 'GEO';
  if (hAvg < 2200) return 'LEO';
  if (hAvg < 33_000 && e < 0.65) return 'MEO';
  return 'HEO';
}

export const ORBIT_REGIME_LABELS: Record<OrbitRegime, string> = {
  LEO: 'LEO (низкая орбита)',
  MEO: 'MEO (средняя)',
  GEO: 'GEO / ГСО',
  HEO: 'HEO / высокая / эксцентрич.',
};

export const ORBIT_REGIME_COLORS: Record<OrbitRegime, string> = {
  LEO: '#22c55e',
  MEO: '#fbbf24',
  GEO: '#f472b6',
  HEO: '#a78bfa',
};
