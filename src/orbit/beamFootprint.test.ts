import { describe, expect, it } from 'vitest';
import { computeBeamFootprintRing, satEcefKm } from './beamFootprint';

describe('beamFootprint', () => {
  it('satEcefKm has expected magnitude above Earth radius', () => {
    const p = satEcefKm(0, 0, 400);
    const r = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z);
    expect(r).toBeCloseTo(6371 + 400, 3);
  });

  it('computeBeamFootprintRing returns closed ring for LEO-like sat', () => {
    const ring = computeBeamFootprintRing(51.5, 37.5, 550, 5, 45, 2.5, 24);
    expect(ring.length).toBeGreaterThanOrEqual(4);
    const first = ring[0];
    const last = ring[ring.length - 1];
    expect(first.lat).toBeCloseTo(last.lat, 4);
    expect(first.lon).toBeCloseTo(last.lon, 4);
  });
});
