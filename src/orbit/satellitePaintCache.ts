import { getAltitudeColorBand, getMeanAltitudeKmFromTle, type AltitudeColorBand } from './altitudeColor';
import { capabilityFromName, type CapabilityCategory } from './capabilityHeuristics';
import { operatorCountryColorCss } from './countryColor';
import { orbitRegimeFromTle, type OrbitRegime } from './orbitRegime';
import { getOperatorOrCountry } from './satInfo';
import type { TleEntry } from './types';

export type SatellitePaintSnap = {
  regime: OrbitRegime;
  altBand: AltitudeColorBand;
  capability: CapabilityCategory;
  countryLabel: string;
  countryColorCss: string;
};

export function buildSatellitePaintCache(
  tleList: readonly TleEntry[],
  noradCapabilityOverrides: Record<number, CapabilityCategory>,
): Map<number, SatellitePaintSnap> {
  const m = new Map<number, SatellitePaintSnap>();
  for (const t of tleList) {
    const { line1, line2 } = t;
    const altKm = getMeanAltitudeKmFromTle(line1, line2);
    const label = getOperatorOrCountry(t.name, line1);
    m.set(t.noradId, {
      regime: orbitRegimeFromTle(line1, line2),
      altBand: getAltitudeColorBand(altKm),
      capability: capabilityFromName(t.name, t.noradId, noradCapabilityOverrides),
      countryLabel: label,
      countryColorCss: operatorCountryColorCss(label),
    });
  }
  return m;
}
