import type { NoradId, TleEntry } from './types';

function trimLine(s: string): string {
  return s.replace(/\r$/, '').trimEnd();
}

const MIN_TLE_LINE = 62;

export function parseTleCatalog(text: string): TleEntry[] {
  const lines = text
    .split(/\r?\n/)
    .map(trimLine)
    .filter((l) => l.length > 0);

  const out: TleEntry[] = [];

  for (let i = 0; i + 1 < lines.length; i++) {
    const l1 = lines[i];
    const l2 = lines[i + 1];
    if (l1[0] !== '1' || l2[0] !== '2' || l1.length < MIN_TLE_LINE || l2.length < MIN_TLE_LINE) {
      continue;
    }
    const norad = parseNoradFromLine1(l1);
    if (norad == null) continue;
    const prev = i > 0 ? lines[i - 1] : '';
    const name =
      prev && prev[0] !== '1' && prev[0] !== '2'
        ? prev.slice(0, 24).trim()
        : `NORAD-${norad}`;
    out.push({
      noradId: norad,
      name: name || `NORAD-${norad}`,
      line1: l1,
      line2: l2,
    });
    i += 1;
  }

  return out;
}

export function parseNoradFromLine1(line1: string): NoradId | null {
  const raw = line1.slice(2, 7).trim();
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n : null;
}

export function validateTlePair(line1: string, line2: string): boolean {
  return (
    line1.length >= MIN_TLE_LINE &&
    line2.length >= MIN_TLE_LINE &&
    line1[0] === '1' &&
    line2[0] === '2'
  );
}
