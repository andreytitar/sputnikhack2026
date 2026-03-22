import { describe, it, expect } from 'vitest';
import { getAltitudeColorBand, getMeanAltitudeKmFromTle } from './altitudeColor';

const ISS_L1 = '1 25544U 98067A   26079.29132166  .00008293  00000+0  16183-3 0  9997';
const ISS_L2 = '2 25544  51.6345  19.9496 0006354 211.1385 148.9228 15.48390544557973';

const MSG_L1 = '1 28912U 05049B   26079.49619696  .00000131  00000+0  00000+0 0  9997';
const MSG_L2 = '2 28912   9.1606  55.0194 0000299 148.9044 198.4206  1.00269876  6106';

describe('altitudeColor', () => {
  it('ISS mean altitude is LEO range', () => {
    const h = getMeanAltitudeKmFromTle(ISS_L1, ISS_L2);
    expect(h).toBeGreaterThan(350);
    expect(h).toBeLessThan(500);
    expect(getAltitudeColorBand(h)).toBe('leo');
  });

  it('GEO sample mean altitude is GEO/HEO band', () => {
    const h = getMeanAltitudeKmFromTle(MSG_L1, MSG_L2);
    expect(h).toBeGreaterThan(30_000);
    expect(getAltitudeColorBand(h)).toBe('heo_geo');
  });

  it('invalid TLE yields 0 and invalid band', () => {
    expect(getMeanAltitudeKmFromTle('not-a-tle', 'neither')).toBe(0);
    expect(getAltitudeColorBand(0)).toBe('invalid');
  });
});
