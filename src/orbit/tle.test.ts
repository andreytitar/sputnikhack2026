import { describe, it, expect } from 'vitest';
import { parseNoradFromLine1, parseTleCatalog } from './tle';

describe('tle', () => {
  it('parses NORAD from line 1', () => {
    const l1 = '1 25544U 98067A   24120.50000000  .00000000  00000-0  00000-0 0  9990';
    expect(parseNoradFromLine1(l1)).toBe(25544);
  });

  it('parses CelesTrak triple', () => {
    const text = [
      'ISS (ZARYA)',
      '1 25544U 98067A   24120.50000000  .00000000  00000-0  00000-0 0  9990',
      '2 25544  51.6416  12.3456 0001234 123.4567 234.5678 15.12345678901234',
    ].join('\n');
    const r = parseTleCatalog(text);
    expect(r.length).toBe(1);
    expect(r[0].noradId).toBe(25544);
    expect(r[0].line1[0]).toBe('1');
    expect(r[0].line2[0]).toBe('2');
  });
});
