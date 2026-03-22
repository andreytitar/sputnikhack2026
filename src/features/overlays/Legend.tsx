import { memo, useCallback, useMemo } from 'react';
import {
  ALTITUDE_BAND_COLORS,
  ALTITUDE_BAND_LABELS,
  ALTITUDE_LEGEND_BANDS,
  type AltitudeColorBand,
} from '../../orbit/altitudeColor';
import {
  CAPABILITY_COLORS,
  CAPABILITY_LABELS,
  type CapabilityCategory,
} from '../../orbit/capabilityHeuristics';
import { operatorCountryColorCss } from '../../orbit/countryColor';
import {
  ORBIT_REGIME_COLORS,
  ORBIT_REGIME_LABELS,
  type OrbitRegime,
} from '../../orbit/orbitRegime';
import { buildSatellitePaintCache } from '../../orbit/satellitePaintCache';
import { useAppStore, type ColorScheme } from '../../store/useAppStore';

export function resolveColor(key: string, defaultColor: string, overrides: Record<string, string>): string {
  return overrides[key] ?? defaultColor;
}

const REGIME_ORDER: OrbitRegime[] = ['LEO', 'MEO', 'GEO', 'HEO'];
const CAP_ORDER: CapabilityCategory[] = [
  'weather',
  'navigation',
  'communication',
  'remote_sensing',
  'crewed',
  'other',
];

const LEGEND_TITLE_BY_SCHEME: Record<ColorScheme, string> = {
  altitude: 'Высота орбиты',
  regime: 'Тип орбиты',
  capability: 'Назначение',
  country: 'Страна / оператор',
};

const MAX_COUNTRY_ROWS = 18;

function emptyAltitudeBands(): Record<AltitudeColorBand, number> {
  return {
    invalid: 0,
    vleo: 0,
    leo: 0,
    leo_mid: 0,
    leo_high: 0,
    meo: 0,
    heo_geo: 0,
  };
}

type LegendStats =
  | { scheme: 'altitude'; total: number; byBand: Record<AltitudeColorBand, number> }
  | { scheme: 'regime'; total: number; byRegime: Record<OrbitRegime, number> }
  | { scheme: 'capability'; total: number; byCap: Record<CapabilityCategory, number> }
  | { scheme: 'country'; total: number; rows: { label: string; color: string; count: number }[] };

export const Legend = memo(function Legend() {
  const tleList = useAppStore((s) => s.tleList);
  const activeIds = useAppStore((s) => s.effectiveActiveIds);
  const colorScheme = useAppStore((s) => s.colorScheme);
  const setColorScheme = useAppStore((s) => s.setColorScheme);
  const noradCapabilityOverrides = useAppStore((s) => s.noradCapabilityOverrides);
  const customColorOverrides = useAppStore((s) => s.customColorOverrides);
  const setCustomColor = useAppStore((s) => s.setCustomColor);
  const resetCustomColors = useAppStore((s) => s.resetCustomColors);

  const hasOverrides = useMemo(() => Object.keys(customColorOverrides).length > 0, [customColorOverrides]);

  const onColorChange = useCallback(
    (key: string, hex: string) => setCustomColor(key, hex),
    [setCustomColor],
  );

  const paintByNorad = useMemo(
    () => buildSatellitePaintCache(tleList, noradCapabilityOverrides),
    [tleList, noradCapabilityOverrides],
  );

  const stats = useMemo<LegendStats>(() => {
    if (colorScheme === 'altitude') {
      const byBand = emptyAltitudeBands();
      let total = 0;
      for (const id of activeIds) {
        const snap = paintByNorad.get(id);
        if (!snap) continue;
        total++;
        byBand[snap.altBand]++;
      }
      return { scheme: 'altitude', total, byBand };
    }

    if (colorScheme === 'regime') {
      const byRegime: Record<OrbitRegime, number> = { LEO: 0, MEO: 0, GEO: 0, HEO: 0 };
      let total = 0;
      for (const id of activeIds) {
        const snap = paintByNorad.get(id);
        if (!snap) continue;
        total++;
        byRegime[snap.regime]++;
      }
      return { scheme: 'regime', total, byRegime };
    }

    if (colorScheme === 'capability') {
      const byCap: Record<CapabilityCategory, number> = {
        weather: 0,
        navigation: 0,
        communication: 0,
        remote_sensing: 0,
        crewed: 0,
        other: 0,
      };
      let total = 0;
      for (const id of activeIds) {
        const snap = paintByNorad.get(id);
        if (!snap) continue;
        total++;
        byCap[snap.capability]++;
      }
      return { scheme: 'capability', total, byCap };
    }

    const counts = new Map<string, number>();
    let total = 0;
    for (const id of activeIds) {
      const snap = paintByNorad.get(id);
      if (!snap) continue;
      total++;
      counts.set(snap.countryLabel, (counts.get(snap.countryLabel) ?? 0) + 1);
    }
    const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    const rows: { label: string; color: string; count: number }[] = [];
    if (sorted.length <= MAX_COUNTRY_ROWS) {
      for (const [label, count] of sorted) {
        rows.push({ label, color: operatorCountryColorCss(label), count });
      }
    } else {
      let rest = 0;
      for (let i = 0; i < sorted.length; i++) {
        const [label, count] = sorted[i];
        if (i < MAX_COUNTRY_ROWS) {
          rows.push({ label, color: operatorCountryColorCss(label), count });
        } else {
          rest += count;
        }
      }
      if (rest > 0) {
        rows.push({
          label: `Прочие (${sorted.length - MAX_COUNTRY_ROWS} меток)`,
          color: '#64748b',
          count: rest,
        });
      }
    }
    return { scheme: 'country', total, rows };
  }, [paintByNorad, activeIds, colorScheme]);

  return (
    <div className="legend legend--compact">
      <div className="legend-summary legend-summary--static">
        <span className="legend-title">{LEGEND_TITLE_BY_SCHEME[colorScheme]}</span>
      </div>
      <div className="legend-body">
        <div className="legend-header">
          <label htmlFor="legend-color-scheme" className="visually-hidden">
            Режим цвета точек
          </label>
          <select
            id="legend-color-scheme"
            className="legend-select"
            value={colorScheme}
            onChange={(e) => setColorScheme(e.target.value as ColorScheme)}
          >
            <option value="regime">По типу орбиты (LEO / MEO / GEO / HEO)</option>
            <option value="altitude">По высоте орбиты</option>
            <option value="capability">По назначению</option>
            <option value="country">По стране / оператору</option>
          </select>
          {hasOverrides && (
            <button
              type="button"
              className="btn legend-reset-colors"
              onClick={resetCustomColors}
              title="Вернуть все цвета к стандартным"
            >
              Сбросить цвета
            </button>
          )}
        </div>

        {stats.scheme === 'altitude' && (
          <>
            <div className="legend-items">
              {ALTITUDE_LEGEND_BANDS.map((band) => {
                const c = resolveColor(`alt-${band}`, ALTITUDE_BAND_COLORS[band], customColorOverrides);
                return (
                  <div key={band} className="legend-item">
                    <label className="legend-color-pick" style={{ backgroundColor: c }}>
                      <input
                        type="color"
                        value={c}
                        onChange={(e) => onColorChange(`alt-${band}`, e.target.value)}
                        title={`Изменить цвет: ${ALTITUDE_BAND_LABELS[band]}`}
                      />
                    </label>
                    <span className="legend-label">{ALTITUDE_BAND_LABELS[band]}</span>
                    <span className="legend-count">{stats.byBand[band]}</span>
                  </div>
                );
              })}
              {stats.byBand.invalid > 0 && (() => {
                const c = resolveColor('alt-invalid', ALTITUDE_BAND_COLORS.invalid, customColorOverrides);
                return (
                  <div key="invalid" className="legend-item">
                    <label className="legend-color-pick" style={{ backgroundColor: c }}>
                      <input
                        type="color"
                        value={c}
                        onChange={(e) => onColorChange('alt-invalid', e.target.value)}
                        title="Изменить цвет: нет данных"
                      />
                    </label>
                    <span className="legend-label">{ALTITUDE_BAND_LABELS.invalid}</span>
                    <span className="legend-count">{stats.byBand.invalid}</span>
                  </div>
                );
              })()}
            </div>
            <div className="legend-stats">
              <div className="legend-stat-title">Распределение ({stats.total} спутников)</div>
              {[...ALTITUDE_LEGEND_BANDS, ...(stats.byBand.invalid > 0 ? (['invalid'] as const) : [])].map(
                (band) => {
                  const count = stats.byBand[band];
                  const pct =
                    stats.total > 0 ? ((count / stats.total) * 100).toFixed(1) : '0.0';
                  const c = resolveColor(`alt-${band}`, ALTITUDE_BAND_COLORS[band], customColorOverrides);
                  return (
                    <div key={band} className="legend-stat-row">
                      <span>{ALTITUDE_BAND_LABELS[band].split('—')[0].trim()}</span>
                      <span className="legend-stat-bar">
                        <span
                          className="legend-stat-fill"
                          style={{
                            width: `${stats.total > 0 ? (count / stats.total) * 100 : 0}%`,
                            backgroundColor: c,
                          }}
                        />
                      </span>
                      <span className="legend-stat-pct">{pct}%</span>
                    </div>
                  );
                },
              )}
            </div>
          </>
        )}

        {stats.scheme === 'regime' && (
          <>
            <div className="legend-items">
              {REGIME_ORDER.map((regime) => {
                const c = resolveColor(`reg-${regime}`, ORBIT_REGIME_COLORS[regime], customColorOverrides);
                return (
                  <div key={regime} className="legend-item">
                    <label className="legend-color-pick" style={{ backgroundColor: c }}>
                      <input
                        type="color"
                        value={c}
                        onChange={(e) => onColorChange(`reg-${regime}`, e.target.value)}
                        title={`Изменить цвет: ${ORBIT_REGIME_LABELS[regime]}`}
                      />
                    </label>
                    <span className="legend-label">{ORBIT_REGIME_LABELS[regime]}</span>
                    <span className="legend-count">{stats.byRegime[regime]}</span>
                  </div>
                );
              })}
            </div>
            <div className="legend-stats">
              <div className="legend-stat-title">Распределение ({stats.total} спутников)</div>
              {REGIME_ORDER.map((regime) => {
                const count = stats.byRegime[regime];
                const pct =
                  stats.total > 0 ? ((count / stats.total) * 100).toFixed(1) : '0.0';
                const c = resolveColor(`reg-${regime}`, ORBIT_REGIME_COLORS[regime], customColorOverrides);
                return (
                  <div key={regime} className="legend-stat-row">
                    <span>{regime}</span>
                    <span className="legend-stat-bar">
                      <span
                        className="legend-stat-fill"
                        style={{
                          width: `${stats.total > 0 ? (count / stats.total) * 100 : 0}%`,
                          backgroundColor: c,
                        }}
                      />
                    </span>
                    <span className="legend-stat-pct">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {stats.scheme === 'capability' && (
          <>
            <div className="legend-items">
              {CAP_ORDER.map((cap) => {
                const c = resolveColor(`cap-${cap}`, CAPABILITY_COLORS[cap], customColorOverrides);
                return (
                  <div key={cap} className="legend-item">
                    <label className="legend-color-pick" style={{ backgroundColor: c }}>
                      <input
                        type="color"
                        value={c}
                        onChange={(e) => onColorChange(`cap-${cap}`, e.target.value)}
                        title={`Изменить цвет: ${CAPABILITY_LABELS[cap]}`}
                      />
                    </label>
                    <span className="legend-label">{CAPABILITY_LABELS[cap]}</span>
                    <span className="legend-count">{stats.byCap[cap]}</span>
                  </div>
                );
              })}
            </div>
            <div className="legend-stats">
              <div className="legend-stat-title">Распределение ({stats.total} спутников)</div>
              {CAP_ORDER.map((cap) => {
                const count = stats.byCap[cap];
                const pct =
                  stats.total > 0 ? ((count / stats.total) * 100).toFixed(1) : '0.0';
                const c = resolveColor(`cap-${cap}`, CAPABILITY_COLORS[cap], customColorOverrides);
                return (
                  <div key={cap} className="legend-stat-row">
                    <span>{CAPABILITY_LABELS[cap].split('(')[0].trim()}</span>
                    <span className="legend-stat-bar">
                      <span
                        className="legend-stat-fill"
                        style={{
                          width: `${stats.total > 0 ? (count / stats.total) * 100 : 0}%`,
                          backgroundColor: c,
                        }}
                      />
                    </span>
                    <span className="legend-stat-pct">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {stats.scheme === 'country' && (
          <>
            <div className="legend-items">
              {stats.rows.map((row, i) => (
                <div key={`${i}-${row.label}`} className="legend-item">
                  <span className="legend-dot" style={{ backgroundColor: row.color }} />
                  <span className="legend-label">{row.label}</span>
                  <span className="legend-count">{row.count}</span>
                </div>
              ))}
            </div>
            <div className="legend-stats">
              <div className="legend-stat-title">Распределение ({stats.total} спутников)</div>
              {stats.rows.map((row, i) => {
                const pct =
                  stats.total > 0 ? ((row.count / stats.total) * 100).toFixed(1) : '0.0';
                return (
                  <div key={`stat-${i}-${row.label}`} className="legend-stat-row">
                    <span>{row.label.length > 22 ? `${row.label.slice(0, 20)}…` : row.label}</span>
                    <span className="legend-stat-bar">
                      <span
                        className="legend-stat-fill"
                        style={{
                          width: `${stats.total > 0 ? (row.count / stats.total) * 100 : 0}%`,
                          backgroundColor: row.color,
                        }}
                      />
                    </span>
                    <span className="legend-stat-pct">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
});
