import { describe, it, expect } from 'vitest';
import { footprintHalfAngleDeg, isPointCoveredByFootprint } from './footprint';
import { launchYearFromLine1 } from './satInfo';
import { sanitizeTleCatalog } from './tleSanitize';
import { parseTleCatalog } from './tle';

describe('launchYearFromLine1', () => {
  it('parses COSPAR year from ISS line', () => {
    const l1 = '1 25544U 98067A   24120.50000000  .00000000  00000-0  00000-0 0  9990';
    expect(launchYearFromLine1(l1)).toBe(1998);
  });
});

describe('footprint coverage', () => {
  it('covers nadir point', () => {
    const alt = 400;
    const lim = footprintHalfAngleDeg(alt, 0);
    expect(lim).toBeGreaterThan(5);
    expect(isPointCoveredByFootprint(10, 20, alt, 10, 20, 0)).toBe(true);
  });

  it('does not cover far point', () => {
    const alt = 400;
    expect(isPointCoveredByFootprint(0, 0, alt, 80, 0, 0)).toBe(false);
  });
});

describe('sanitizeTleCatalog', () => {
  it('keeps valid ISS TLE', () => {
    const text = `ISS (ZARYA)
1 25544U 98067A   24120.50000000  .00000000  00000-0  00000-0 0  9990
2 25544  51.6416 208.9163 0002000  69.9862  22.7633 15.50000000000000`;
    const parsed = parseTleCatalog(text);
    const out = sanitizeTleCatalog(parsed);
    expect(out.length).toBeGreaterThanOrEqual(1);
    expect(out[0]!.noradId).toBe(25544);
  });

  it('keeps first of duplicate NORAD', () => {
    const text = `A
1 25544U 98067A   24120.50000000  .00000000  00000-0  00000-0 0  9990
2 25544  51.6416 208.9163 0002000  69.9862  22.7633 15.50000000000000
B
1 25544U 98067A   24120.50000000  .00000000  00000-0  00000-0 0  9990
2 25544  51.6416 208.9163 0002000  69.9862  22.7633 15.50000000000000`;
    const parsed = parseTleCatalog(text);
    const out = sanitizeTleCatalog(parsed);
    expect(out.filter((e) => e.noradId === 25544).length).toBe(1);
  });
});
