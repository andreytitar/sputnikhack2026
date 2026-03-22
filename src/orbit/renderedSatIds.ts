import type { TleEntry } from './types';

export function noradIdsForPointRender(
  activeIds: Set<number>,
  tleList: readonly TleEntry[],
  selectedSatId: number | null,
  max: number,
): number[] {
  const out: number[] = [];
  const seen = new Set<number>();
  if (selectedSatId != null && activeIds.has(selectedSatId)) {
    out.push(selectedSatId);
    seen.add(selectedSatId);
  }
  for (const e of tleList) {
    if (out.length >= max) break;
    if (!activeIds.has(e.noradId)) continue;
    if (seen.has(e.noradId)) continue;
    out.push(e.noradId);
    seen.add(e.noradId);
  }
  return out;
}
