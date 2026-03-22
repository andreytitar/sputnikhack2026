import { useMemo, useState } from 'react';
import { CAPABILITY_LABELS } from '../../orbit/capabilityHeuristics';
import { getInclinationDeg, getInclinationBand, type InclinationBand } from '../../orbit/inclination';
import { orbitRegimeFromTle, ORBIT_REGIME_LABELS, type OrbitRegime } from '../../orbit/orbitRegime';
import { constellationPlaneGroupLabel } from '../../orbit/constellationPlane';
import { getCountryForTle, getSatInfo } from '../../orbit/satInfo';
import { buildSatellitePaintCache } from '../../orbit/satellitePaintCache';
import { useAppStore } from '../../store/useAppStore';

interface GroupStats {
  name: string;
  count: number;
  minAltKm: number | null;
  maxAltKm: number | null;
  minInclinationDeg: number | null;
  maxInclinationDeg: number | null;
  byRegime: Record<OrbitRegime, number>;
  byInclination: Record<InclinationBand, number>;
}

function bumpMinMax(curMin: number | null, curMax: number | null, v: number): [number | null, number | null] {
  if (!Number.isFinite(v)) return [curMin, curMax];
  if (curMin === null || curMax === null) return [v, v];
  return [Math.min(curMin, v), Math.max(curMax, v)];
}

function formatAltRange(minKm: number | null, maxKm: number | null): string {
  if (minKm == null || maxKm == null) return '—';
  const a = minKm.toFixed(0);
  const b = maxKm.toFixed(0);
  return minKm === maxKm ? a : `${a}–${b}`;
}

function formatIncRange(minDeg: number | null, maxDeg: number | null): string {
  if (minDeg == null || maxDeg == null) return '—';
  const a = minDeg.toFixed(1);
  const b = maxDeg.toFixed(1);
  return minDeg === maxDeg ? a : `${a}–${b}`;
}

type GroupBy = 'country' | 'capability' | 'regime' | 'constellation_plane';

export function GroupCompare() {
  const tleList = useAppStore((s) => s.tleList);
  const activeIds = useAppStore((s) => s.effectiveActiveIds);
  const noradCapabilityOverrides = useAppStore((s) => s.noradCapabilityOverrides);

  const [groupBy, setGroupBy] = useState<GroupBy>('capability');
  const [expanded, setExpanded] = useState(false);

  const tleByNorad = useMemo(() => new Map(tleList.map((t) => [t.noradId, t])), [tleList]);
  const paintByNorad = useMemo(
    () => buildSatellitePaintCache(tleList, noradCapabilityOverrides),
    [tleList, noradCapabilityOverrides],
  );

  const groups = useMemo<GroupStats[]>(() => {
    const map = new Map<string, GroupStats>();

    for (const id of activeIds) {
      const entry = tleByNorad.get(id);
      if (!entry) continue;

      let groupName: string;
      if (groupBy === 'country') {
        groupName = getCountryForTle(entry.line1, entry.name);
      } else if (groupBy === 'constellation_plane') {
        groupName = constellationPlaneGroupLabel(entry.name, entry.line1, entry.line2);
      } else if (groupBy === 'capability') {
        const cap = paintByNorad.get(id)?.capability ?? 'other';
        groupName = CAPABILITY_LABELS[cap];
      } else {
        const regime = paintByNorad.get(id)?.regime ?? orbitRegimeFromTle(entry.line1, entry.line2);
        groupName = ORBIT_REGIME_LABELS[regime];
      }

      let g = map.get(groupName);
      if (!g) {
        g = {
          name: groupName,
          count: 0,
          minAltKm: null,
          maxAltKm: null,
          minInclinationDeg: null,
          maxInclinationDeg: null,
          byRegime: { LEO: 0, MEO: 0, GEO: 0, HEO: 0 },
          byInclination: { equatorial: 0, low: 0, medium: 0, high: 0, retrograde: 0 },
        };
        map.set(groupName, g);
      }

      g.count++;

      const info = getSatInfo(entry.noradId, entry.name, entry.line1, entry.line2);
      if (info.avgAltKm > 0 && Number.isFinite(info.avgAltKm)) {
        [g.minAltKm, g.maxAltKm] = bumpMinMax(g.minAltKm, g.maxAltKm, info.avgAltKm);
      }

      const incDeg = getInclinationDeg(entry.line1, entry.line2);
      if (Number.isFinite(incDeg)) {
        [g.minInclinationDeg, g.maxInclinationDeg] = bumpMinMax(
          g.minInclinationDeg,
          g.maxInclinationDeg,
          incDeg,
        );
      }

      const regime = orbitRegimeFromTle(entry.line1, entry.line2);
      g.byRegime[regime]++;

      const band = getInclinationBand(incDeg);
      g.byInclination[band]++;
    }

    return [...map.values()].sort((a, b) => b.count - a.count);
  }, [tleByNorad, paintByNorad, activeIds, groupBy]);

  if (tleList.length === 0) return null;

  return (
    <div className={`group-compare ${expanded ? 'expanded' : ''}`}>
      <div className="group-compare-header" onClick={() => setExpanded(!expanded)}>
        <span className="group-compare-title">Сравнение группировок</span>
        <span className="group-compare-toggle">{expanded ? '▼' : '▲'}</span>
      </div>

      {expanded && (
        <div className="group-compare-body">
          <div className="group-compare-controls">
            <label>Группировать по:</label>
            <select value={groupBy} onChange={(e) => setGroupBy(e.target.value as GroupBy)}>
              <option value="capability">Назначению</option>
              <option value="country">Стране</option>
              <option value="regime">Типу орбиты</option>
              <option value="constellation_plane">Starlink / OneWeb (RAAN)</option>
            </select>
          </div>

          <div className="group-compare-table-wrap">
            <table className="group-compare-table">
              <thead>
                <tr>
                  <th>Группа</th>
                  <th>Кол-во</th>
                  <th>Высота, км (min–max)</th>
                  <th>Наклонение, ° (min–max)</th>
                  <th>LEO</th>
                  <th>MEO</th>
                  <th>GEO</th>
                  <th>HEO</th>
                </tr>
              </thead>
              <tbody>
                {groups.slice(0, 15).map((g) => (
                  <tr key={g.name}>
                    <td className="group-name">{g.name}</td>
                    <td>{g.count}</td>
                    <td>{formatAltRange(g.minAltKm, g.maxAltKm)}</td>
                    <td>{formatIncRange(g.minInclinationDeg, g.maxInclinationDeg)}</td>
                    <td>{g.byRegime.LEO || '—'}</td>
                    <td>{g.byRegime.MEO || '—'}</td>
                    <td>{g.byRegime.GEO || '—'}</td>
                    <td>{g.byRegime.HEO || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {groups.length > 15 && (
            <p className="group-compare-more">+ ещё {groups.length - 15} групп</p>
          )}
        </div>
      )}
    </div>
  );
}
