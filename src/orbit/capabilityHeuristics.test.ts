import { describe, it, expect } from 'vitest';
import {
  capabilityFromName,
  parseNoradCapabilityJson,
} from './capabilityHeuristics';

describe('capabilityFromName', () => {
  it('detects weather from GOES', () => {
    expect(capabilityFromName('GOES 18', 51850, {})).toBe('weather');
  });

  it('detects communication from STARLINK', () => {
    expect(capabilityFromName('STARLINK-1234', 12345, {})).toBe('communication');
  });

  it('uses NORAD override from JSON map', () => {
    expect(capabilityFromName('ANY NAME', 25544, { 25544: 'navigation' })).toBe('navigation');
  });
});

describe('parseNoradCapabilityJson', () => {
  it('parses valid entries and skips invalid', () => {
    const m = parseNoradCapabilityJson({
      '25544': 'crewed',
      'bad': 'weather',
      '999': 'not-a-cat',
    });
    expect(m[25544]).toBe('crewed');
    expect(m[999]).toBeUndefined();
  });
});
