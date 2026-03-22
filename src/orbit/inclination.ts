import { twoline2satrec } from 'satellite.js';
import { validateTlePair } from './tle';

export type InclinationBand = 'equatorial' | 'low' | 'medium' | 'high' | 'retrograde';

export function getInclinationDeg(line1: string, line2: string): number {
  if (!validateTlePair(line1, line2)) return 0;
  try {
    const satrec = twoline2satrec(line1, line2) as { inclo?: number };
    if (satrec.inclo != null) {
      return (satrec.inclo * 180) / Math.PI;
    }
  } catch {
  }
  return 0;
}

export function getInclinationBand(incDeg: number): InclinationBand {
  if (incDeg < 30) return 'equatorial';
  if (incDeg < 60) return 'low';
  if (incDeg < 90) return 'medium';
  if (incDeg < 120) return 'high';
  return 'retrograde';
}

export const INCLINATION_COLORS: Record<InclinationBand, string> = {
  equatorial: '#ff4444',
  low: '#ff8800',
  medium: '#ffff00',
  high: '#44ff44',
  retrograde: '#4488ff',
};

export const INCLINATION_LABELS: Record<InclinationBand, string> = {
  equatorial: 'Экваториальная (0°–30°)',
  low: 'Низкая (30°–60°)',
  medium: 'Средняя (60°–90°)',
  high: 'Высокая (90°–120°)',
  retrograde: 'Ретроградная (120°–180°)',
};
