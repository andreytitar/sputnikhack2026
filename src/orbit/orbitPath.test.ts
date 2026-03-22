import { describe, it, expect } from 'vitest';
import { computeOrbitPath } from './orbitPath';

describe('computeOrbitPath', () => {
  const l1 = '1 25544U 98067A   24120.50000000  .00000000  00000-0  00000-0 0  9990';
  const l2 =
    '2 25544  51.6416  12.3456 0001234 123.4567 234.5678 15.12345678901234';
  const t = Date.UTC(2024, 5, 15, 12, 0, 0);

  it('режим frozen даёт почти замкнутую дугу по долготе', () => {
    const path = computeOrbitPath(l1, l2, t, undefined, 80, 'frozen');
    expect(path.length).toBeGreaterThan(10);
    const a = path[0]!;
    const b = path[path.length - 1]!;
    expect(Math.abs(a.lon - b.lon)).toBeLessThan(2);
    expect(Math.abs(a.lat - b.lat)).toBeLessThan(2);
  });

  it('режим ecef даёт разомкнутую траекторию (сдвиг долготы за виток)', () => {
    const path = computeOrbitPath(l1, l2, t, undefined, 80, 'ecef');
    expect(path.length).toBeGreaterThan(10);
    const a = path[0]!;
    const b = path[path.length - 1]!;
    expect(Math.abs(a.lon - b.lon)).toBeGreaterThan(15);
  });
});
