import { twoline2satrec } from 'satellite.js';
import { validateTlePair } from './tle';

export function raanDegFromTle(line1: string, line2: string): number | null {
  if (!validateTlePair(line1, line2)) return null;
  try {
    const s = twoline2satrec(line1, line2) as { nodeo?: number };
    if (s.nodeo == null || !Number.isFinite(s.nodeo)) return null;
    return ((s.nodeo * 180) / Math.PI + 360) % 360;
  } catch {
    return null;
  }
}

function mod360(x: number): number {
  return ((x % 360) + 360) % 360;
}

export function constellationPlaneGroupLabel(name: string, line1: string, line2: string): string {
  const raan = raanDegFromTle(line1, line2);
  if (raan == null) return 'Прочие';

  if (/^STARLINK/i.test(name)) {
    const n = 18;
    const b = Math.floor(mod360(raan) / (360 / n));
    return `Starlink: сектор RAAN ~${b + 1}/${n}`;
  }
  if (/^ONEWEB/i.test(name)) {
    const n = 12;
    const b = Math.floor(mod360(raan) / (360 / n));
    return `OneWeb: сектор RAAN ~${b + 1}/${n}`;
  }
  return 'Прочие (не Starlink/OneWeb)';
}
