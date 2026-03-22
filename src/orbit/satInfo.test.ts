import { describe, expect, it } from 'vitest';
import {
  computeEffectiveActiveIds,
  getCountryFilterOptions,
  getOperatorOrCountry,
  isSatelliteLaunchedAtSimTimeMs,
  matchesCountryFilter,
} from './satInfo';
import type { TleEntry } from './types';

describe('countryFromIntldes via getOperatorOrCountry', () => {
  it('does not treat COSPAR piece letters as ISO country codes', () => {
    const line1 = '1 99999U 98123AR 24001.00000000  .00000000  00000+0  00000+0 0  9990';
    const name = 'TEST SAT';
    expect(getOperatorOrCountry(name, line1)).toBe('Неизвестно');
  });

  it('still uses operator heuristics when name matches', () => {
    const line1 = '1 44714U 19074B   26080.51885660  .00012617  00000+0  41507-3 0  9992';
    expect(getOperatorOrCountry('STARLINK-1008', line1)).toBe('SpaceX (США)');
  });
});

describe('matchesCountryFilter', () => {
  const starlinkLine =
    '1 44714U 19074B   26080.51885660  .00012617  00000+0  41507-3 0  9992';

  it('matches operator label exactly', () => {
    expect(matchesCountryFilter('STARLINK-1', starlinkLine, 'SpaceX (США)')).toBe(true);
  });

  it('matches aggregate region from parentheses', () => {
    expect(matchesCountryFilter('STARLINK-1', starlinkLine, 'США')).toBe(true);
  });

  it('does not match wrong region', () => {
    expect(matchesCountryFilter('STARLINK-1', starlinkLine, 'Россия')).toBe(false);
  });
});

describe('getCountryFilterOptions', () => {
  const line =
    '1 44714U 19074B   26080.51885660  .00012617  00000+0  41507-3 0  9992';

  it('hides operators/regions with only one satellite by default', () => {
    const opts = getCountryFilterOptions([{ name: 'STARLINK-1', line1: line }]);
    expect(opts).not.toContain('SpaceX (США)');
    expect(opts).not.toContain('США');
  });

  it('includes labels when count reaches minimum (2+)', () => {
    const two = [
      { name: 'STARLINK-1', line1: line },
      { name: 'STARLINK-2', line1: line },
    ];
    const opts = getCountryFilterOptions(two);
    expect(opts).toContain('SpaceX (США)');
    expect(opts).toContain('США');
  });

  it('respects explicit minSatellites override', () => {
    const three = [
      { name: 'STARLINK-1', line1: line },
      { name: 'STARLINK-2', line1: line },
    ];
    expect(getCountryFilterOptions(three, 3)).not.toContain('США');
    expect(getCountryFilterOptions(three, 2)).toContain('США');
  });
});

describe('isSatelliteLaunchedAtSimTimeMs', () => {
  const line1 = '1 44714U 19074B   26080.51885660  .00012617  00000+0  41507-3 0  9992';

  it('is false before 1 Jan UTC of launch year from COSPAR', () => {
    expect(isSatelliteLaunchedAtSimTimeMs(line1, Date.UTC(2018, 11, 31, 23, 59, 59))).toBe(false);
  });

  it('is true from 1 Jan UTC of launch year', () => {
    expect(isSatelliteLaunchedAtSimTimeMs(line1, Date.UTC(2019, 0, 1))).toBe(true);
  });

  it('treats unknown launch year as always launched', () => {
    const noLeadingYearDigits =
      '1 99999U XX000000 24001.00000000  .00000000  00000+0  00000+0 0  9990';
    expect(isSatelliteLaunchedAtSimTimeMs(noLeadingYearDigits, Date.UTC(1970, 0, 1))).toBe(true);
  });
});

describe('computeEffectiveActiveIds', () => {
  const l2019 =
    '1 44714U 19074B   26080.51885660  .00012617  00000+0  41507-3 0  9992';
  const l1998 =
    '1 25544U 98067A   24001.00000000  .00000000  00000+0  00000+0 0  9990';
  const t2019: TleEntry = { noradId: 1, name: 'A', line1: l2019, line2: '2 ...' };
  const t1998: TleEntry = { noradId: 2, name: 'B', line1: l1998, line2: '2 ...' };

  it('drops not-yet-launched from intent set for early sim time', () => {
    const t = Date.UTC(2010, 0, 1);
    const eff = computeEffectiveActiveIds(new Set([1, 2]), [t2019, t1998], t);
    expect(eff.has(1)).toBe(false);
    expect(eff.has(2)).toBe(true);
  });

  it('restores later-launched when sim time advances', () => {
    const intent = new Set([1, 2]);
    const early = computeEffectiveActiveIds(intent, [t2019, t1998], Date.UTC(2010, 0, 1));
    const late = computeEffectiveActiveIds(intent, [t2019, t1998], Date.UTC(2020, 0, 1));
    expect(early.has(1)).toBe(false);
    expect(late.has(1)).toBe(true);
  });
});
