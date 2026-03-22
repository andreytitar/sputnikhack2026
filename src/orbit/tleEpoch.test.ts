import { describe, it, expect } from 'vitest';
import { getTleCatalogEpochStats, parseTleEpochUtcMs } from './tleEpoch';

describe('tleEpoch', () => {
  it('parses ISS sample epoch (2024 DOY 120.5 → Apr 29 12:00 UTC)', () => {
    const l1 = '1 25544U 98067A   24120.50000000  .00000000  00000-0  00000-0 0  9990';
    const ms = parseTleEpochUtcMs(l1);
    expect(ms).not.toBeNull();
    expect(new Date(ms!).toISOString()).toBe('2024-04-29T12:00:00.000Z');
  });

  it('aggregates catalog stats', () => {
    const entries = [
      { line1: '1 25544U 98067A   24120.50000000  .00000000  00000-0  00000-0 0  9990' },
      { line1: '1 25544U 98067A   24121.00000000  .00000000  00000-0  00000-0 0  9990' },
    ];
    const s = getTleCatalogEpochStats(entries);
    expect(s).not.toBeNull();
    expect(s!.count).toBe(2);
    expect(s!.minMs).toBeLessThan(s!.maxMs);
  });
});
