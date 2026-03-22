import { describe, it, expect } from 'vitest';
import { MAX_DISPLAY_HEIGHT_ABOVE_ELLIPSOID_M } from './sceneLimits';
import { altitudePixelExtra, altitudeDisplayMultiplier, displayHeightMeters } from './altitudeVisual';

describe('altitudeVisual', () => {
  it('displayHeightMeters: линейные множители, пропорции сохраняются', () => {
    const a = displayHeightMeters(400, 'standard');
    const b = displayHeightMeters(800, 'standard');
    expect(b / a).toBeCloseTo(2, 5);
    expect(a).toBeCloseTo(400_000 * altitudeDisplayMultiplier('standard'), 5);
    expect(displayHeightMeters(400, 'amplified') / displayHeightMeters(400, 'standard')).toBeCloseTo(
      altitudeDisplayMultiplier('amplified') / altitudeDisplayMultiplier('standard'),
      5,
    );
    expect(displayHeightMeters(0, 'standard')).toBe(0);
  });

  it('displayHeightMeters: потолок для экстремальной визуальной высоты (стабильность Cesium)', () => {
    expect(displayHeightMeters(50_000, 'amplified')).toBe(MAX_DISPLAY_HEIGHT_ABOVE_ELLIPSOID_M);
  });

  it('altitudePixelExtra grows with regime', () => {
    const leoLow = altitudePixelExtra(350);
    const leoHigh = altitudePixelExtra(600);
    expect(leoHigh).toBeGreaterThan(leoLow);
    expect(altitudePixelExtra(36_000)).toBeGreaterThan(altitudePixelExtra(800));
  });
});
