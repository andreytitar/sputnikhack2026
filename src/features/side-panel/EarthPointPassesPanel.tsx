import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { memo, useMemo } from 'react';
import { useAutoPasses } from '../../hooks/useAutoPasses';
import { useThrottledSimTimeMs } from '../../hooks/useThrottledSimTimeMs';
import { findNextFootprintCoverageTime } from '../../orbit/footprintCoverage';
import {
  PASS_NEAR_POINT_ANGLE_MAX,
  PASS_NEAR_POINT_ANGLE_MIN,
  passNearPointSurfaceRadiusMeters,
} from '../../orbit/passes';
import { useAppStore } from '../../store/useAppStore';
import { SectionTitle } from '@/shared/ui/SectionTitle';

dayjs.extend(utc);

const FOOTPRINT_SEARCH_HORIZON_MS = 48 * 3600 * 1000;
const FOOTPRINT_STEP_MS = 25_000;

function formatDuration(ms: number): string {
  if (ms < 60_000) return `${Math.round(ms / 1000)} с`;
  const m = Math.round(ms / 60_000);
  if (m < 120) return `${m} мин`;
  const h = Math.floor(m / 60);
  const rm = m % 60;
  return rm > 0 ? `${h} ч ${rm} мин` : `${h} ч`;
}

export const EarthPointPassesPanel = memo(function EarthPointPassesPanel() {
  const pickLat = useAppStore((s) => s.pickLat);
  const pickLon = useAppStore((s) => s.pickLon);
  const selectedSatId = useAppStore((s) => s.selectedSatId);
  const simTimeMs = useAppStore((s) => s.simTimeMs);
  const playing = useAppStore((s) => s.playing);
  const simTimeThrottled = useThrottledSimTimeMs(10_000);
  const tleList = useAppStore((s) => s.tleList);
  const passNearPointAngleDeg = useAppStore((s) => s.passNearPointAngleDeg);
  const setPassNearPointAngleDeg = useAppStore((s) => s.setPassNearPointAngleDeg);
  const footprintWorkElevationDeg = useAppStore((s) => s.footprintWorkElevationDeg);
  const { passRows, passBusy, refreshNow } = useAutoPasses();

  const zoneRadiusKm = useMemo(
    () => Math.round(passNearPointSurfaceRadiusMeters(passNearPointAngleDeg) / 1000),
    [passNearPointAngleDeg],
  );

  const selectedFootprintLine = useMemo(() => {
    if (selectedSatId == null || pickLat == null || pickLon == null) return null;
    const baseTimeMs = playing ? simTimeThrottled : simTimeMs;
    const entry = tleList.find((t) => t.noradId === selectedSatId);
    if (!entry) return null;
    const r = findNextFootprintCoverageTime(
      entry.line1,
      entry.line2,
      pickLat,
      pickLon,
      baseTimeMs,
      FOOTPRINT_SEARCH_HORIZON_MS,
      FOOTPRINT_STEP_MS,
      footprintWorkElevationDeg,
    );
    if (r.kind === 'inside') {
      return `Выбранный спутник: точка уже в рабочей зоне (мин. угол места ≥${footprintWorkElevationDeg}°, как на карте).`;
    }
    if (r.kind === 'at') {
      const dt = r.timeMs - baseTimeMs;
      return `Выбранный спутник (${entry.name.trim()}): рабочая зона (≥${footprintWorkElevationDeg}°) достигнет точки примерно через ${formatDuration(dt)} (${dayjs.utc(r.timeMs).format('MM-DD HH:mm')} UTC).`;
    }
    return `Выбранный спутник (${entry.name.trim()}): за ${FOOTPRINT_SEARCH_HORIZON_MS / 3600_000} ч рабочая зона (≥${footprintWorkElevationDeg}° места) ни разу не накроет точку — в этом смысле «сеанса» здесь не будет (геометрия 0° на карте шире; см. вкладку «Карта»).`;
  }, [
    selectedSatId,
    pickLat,
    pickLon,
    simTimeMs,
    simTimeThrottled,
    playing,
    tleList,
    footprintWorkElevationDeg,
  ]);

  return (
    <div className="panel panel-earth-point" role="region" aria-labelledby="sec-earth-title">
      <SectionTitle id="sec-earth-title">Точка на Земле</SectionTitle>
      <label className="field-label" htmlFor="pass-zone-radius-range" style={{ marginTop: '0.15rem' }}>
        Радиус зоны пролёта от маркера
      </label>
      <input
        id="pass-zone-radius-range"
        className="input range-sat-point-scale"
        type="range"
        min={PASS_NEAR_POINT_ANGLE_MIN}
        max={PASS_NEAR_POINT_ANGLE_MAX}
        step={1}
        value={passNearPointAngleDeg}
        onChange={(e) => setPassNearPointAngleDeg(Number(e.target.value))}
        aria-label="Угол зоны пролёта в градусах по дуге большого круга"
      />
      <p className="field-hint" style={{ marginTop: '0.2rem', marginBottom: '0.45rem' }}>
        ±{passNearPointAngleDeg}° — около {zoneRadiusKm.toLocaleString('ru-RU')} км по поверхности; так же считаются
        пролёты и красный круг на глобусе.
      </p>
      <p
        className={`coords coords-chip ${pickLat != null && pickLon != null ? 'coords-chip-active' : ''}`}
        aria-live="polite"
      >
        {pickLat != null && pickLon != null
          ? `${pickLat.toFixed(4)}°, ${pickLon.toFixed(4)}°`
          : 'Точка не выбрана'}
      </p>
      {pickLat != null && pickLon != null && (
        <p className="field-hint" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
          Клик по глобусу задаёт новую точку; ещё раз по маркеру, красной зоне или почти в том же месте на
          суше — снимает маркер и круг. Размер круга — ползунок выше.
        </p>
      )}
      {selectedFootprintLine && (
        <p className="panel-hint" style={{ marginTop: '0.5rem', lineHeight: 1.45 }} aria-live="polite">
          {selectedFootprintLine}
        </p>
      )}
      <button
        type="button"
        className="btn primary"
        disabled={passBusy || pickLat == null || pickLon == null}
        onClick={() => refreshNow()}
        style={{ marginTop: '0.75rem' }}
      >
        {passBusy ? 'Считаю…' : 'Обновить пролёты сейчас'}
      </button>
      {passRows.length > 0 && (
        <div className="mini-table-scroll" role="region" aria-label="Таблица пролётов" tabIndex={0}>
          <table className="mini-table">
            <thead>
              <tr>
                <th>Спутник</th>
                <th>NORAD</th>
                <th>Ближайшее (UTC)</th>
                <th>Δ°</th>
              </tr>
            </thead>
            <tbody>
              {passRows.map((r) => (
                <tr key={r.noradId}>
                  <td className="mini-table-name" title={r.name}>
                    {r.name}
                  </td>
                  <td>{r.noradId}</td>
                  <td className="mini-table-mono">{dayjs.utc(r.closestTimeMs).format('MM-DD HH:mm')}</td>
                  <td className="mini-table-mono">{r.minAngleDeg.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
});
