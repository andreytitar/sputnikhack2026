import { satrecFromLines } from './engine';
import { validateTlePair } from './tle';

const R_EARTH_KM = 6378.137;
const MU_KM3_S2 = 398600.4418;

export type AltitudeColorBand =
  | 'invalid'
  | 'vleo'
  | 'leo'
  | 'leo_mid'
  | 'leo_high'
  | 'meo'
  | 'heo_geo';

export function getMeanAltitudeKmFromTle(line1: string, line2: string): number {
  if (!validateTlePair(line1, line2)) return 0;
  const satrec = satrecFromLines(line1, line2) as { error?: number; no?: number } | null;
  if (!satrec || satrec.error !== 0) return 0;
  const no = satrec.no;
  if (no == null || !Number.isFinite(no) || no <= 0) return 0;
  const nRadPerSec = no / 60;
  const periodSec = (2 * Math.PI) / nRadPerSec;
  const aKm = Math.cbrt((MU_KM3_S2 * periodSec * periodSec) / (4 * Math.PI * Math.PI));
  return aKm - R_EARTH_KM;
}

export function getAltitudeColorBand(altKm: number): AltitudeColorBand {
  if (!Number.isFinite(altKm) || altKm <= 0) return 'invalid';
  if (altKm < 400) return 'vleo';
  if (altKm < 800) return 'leo';
  if (altKm < 1500) return 'leo_mid';
  if (altKm < 2200) return 'leo_high';
  if (altKm < 25_000) return 'meo';
  return 'heo_geo';
}

export const ALTITUDE_BAND_COLORS: Record<AltitudeColorBand, string> = {
  invalid: '#737373',
  vleo: '#06b6d4',
  leo: '#22c55e',
  leo_mid: '#84cc16',
  leo_high: '#eab308',
  meo: '#f97316',
  heo_geo: '#dc2626',
};

export const ALTITUDE_BAND_LABELS: Record<AltitudeColorBand, string> = {
  invalid: 'Нет данных',
  vleo: 'До 400 км (VLEO / низкая LEO)',
  leo: '400–800 км',
  leo_mid: '800–1500 км',
  leo_high: '1500–2200 км (верхняя LEO)',
  meo: '2200–25 000 км (MEO)',
  heo_geo: 'Свыше 25 000 км (HEO / GEO)',
};

export const ALTITUDE_LEGEND_BANDS: AltitudeColorBand[] = [
  'vleo',
  'leo',
  'leo_mid',
  'leo_high',
  'meo',
  'heo_geo',
];
