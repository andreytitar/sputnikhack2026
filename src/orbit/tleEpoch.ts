export function parseTleEpochUtcMs(line1: string): number | null {
  const line = line1.trim();
  if (line.length < 32) return null;
  const raw = line.slice(18, 32).trim().replace(/\s+/g, '');
  const m = /^(\d{2})(\d{3}\.\d+)$/.exec(raw);
  if (!m) return null;
  const yy = parseInt(m[1], 10);
  const doy = parseFloat(m[2]);
  if (!Number.isFinite(yy) || !Number.isFinite(doy) || doy < 1) return null;
  const year = yy < 57 ? 2000 + yy : 1900 + yy;
  const wholeDay = Math.floor(doy);
  const frac = doy - wholeDay;
  const jan1 = Date.UTC(year, 0, 1);
  return jan1 + (wholeDay - 1 + frac) * 86_400_000;
}

export interface TleCatalogEpochStats {
  minMs: number;
  maxMs: number;
  count: number;
}

export function getTleCatalogEpochStats(entries: { line1: string }[]): TleCatalogEpochStats | null {
  let minMs = Number.POSITIVE_INFINITY;
  let maxMs = Number.NEGATIVE_INFINITY;
  let count = 0;
  for (const e of entries) {
    const ms = parseTleEpochUtcMs(e.line1);
    if (ms == null) continue;
    count++;
    if (ms < minMs) minMs = ms;
    if (ms > maxMs) maxMs = ms;
  }
  if (count === 0) return null;
  return { minMs, maxMs, count };
}
