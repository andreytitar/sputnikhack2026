import {
  FOOTPRINT_WORK_ELEVATION_MAX,
  FOOTPRINT_WORK_ELEVATION_MIN,
} from '../../orbit/footprintElevation';
import {
  MANY_SATELLITES_HINT_THRESHOLD,
  MAX_COVERAGE_FOOTPRINTS,
  MAX_MAX_RENDERED_SATELLITES,
  MIN_MAX_RENDERED_SATELLITES,
} from '../../orbit/sceneLimits';
import { altitudeDisplayMultiplier } from '../../orbit/altitudeVisual';
import type { OrbitPathMode } from '../../orbit/orbitPath';
import { useAppStore } from '../../store/useAppStore';
import { SectionTitle } from '@/shared/ui/SectionTitle';

export function MapDisplaySection() {
  const mapActiveIds = useAppStore((s) => s.effectiveActiveIds);
  const showOrbits = useAppStore((s) => s.showOrbits);
  const setShowOrbits = useAppStore((s) => s.setShowOrbits);
  const orbitPathMode = useAppStore((s) => s.orbitPathMode);
  const setOrbitPathMode = useAppStore((s) => s.setOrbitPathMode);
  const showFootprint = useAppStore((s) => s.showFootprint);
  const setShowFootprint = useAppStore((s) => s.setShowFootprint);
  const footprintWorkElevationDeg = useAppStore((s) => s.footprintWorkElevationDeg);
  const setFootprintWorkElevationDeg = useAppStore((s) => s.setFootprintWorkElevationDeg);
  const showSatelliteBeamFootprint = useAppStore((s) => s.showSatelliteBeamFootprint);
  const setShowSatelliteBeamFootprint = useAppStore((s) => s.setShowSatelliteBeamFootprint);
  const showGeoBeamFootprintDemo = useAppStore((s) => s.showGeoBeamFootprintDemo);
  const setShowGeoBeamFootprintDemo = useAppStore((s) => s.setShowGeoBeamFootprintDemo);
  const showConstellationCoverage = useAppStore((s) => s.showConstellationCoverage);
  const setShowConstellationCoverage = useAppStore((s) => s.setShowConstellationCoverage);
  const satPointPixelScale = useAppStore((s) => s.satPointPixelScale);
  const setSatPointPixelScale = useAppStore((s) => s.setSatPointPixelScale);
  const maxRenderedSatellites = useAppStore((s) => s.maxRenderedSatellites);
  const setMaxRenderedSatellites = useAppStore((s) => s.setMaxRenderedSatellites);
  const satAltitudeDisplayMode = useAppStore((s) => s.satAltitudeDisplayMode);
  const setSatAltitudeDisplayMode = useAppStore((s) => s.setSatAltitudeDisplayMode);

  return (
    <section className="panel" aria-labelledby="sec-map-display">
      <SectionTitle id="sec-map-display">Отображение на карте</SectionTitle>
      <label className="row" style={{ marginTop: '0.15rem' }}>
        <input type="checkbox" checked={showOrbits} onChange={(e) => setShowOrbits(e.target.checked)} />
        <span className="name">Орбита выбранного (клик по точке на карте)</span>
      </label>
      <label className="field-label" style={{ marginTop: '0.5rem' }}>
        Линия орбиты
      </label>
      <select
        className="select"
        value={orbitPathMode}
        disabled={!showOrbits}
        onChange={(e) => setOrbitPathMode(e.target.value as OrbitPathMode)}
      >
        <option value="frozen">Замкнутая дуга (один GMST, «кольцо»)</option>
        <option value="ecef">Реальная траектория (ECEF, как на картах)</option>
      </select>
      <p className="field-hint" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
        Серая линия — орбита в выбранном режиме. Оранжевая — подспутниковая траектория за период относительно
        вращающейся Земли (куда «бежит» след на карте). Для ГСО дополнительно голубая дуга: сдвиг поверхности на
        восток за 2 ч по сидерическому дню (спутник почти неподвижен над диском).
      </p>

      <h3 className="panel-subsection-title" style={{ marginTop: '0.65rem' }}>
        Радиовидимость (выбранный спутник)
      </h3>
      <p className="field-hint" style={{ marginTop: '0.15rem', marginBottom: '0.35rem' }}>
        ТЗ п.1: зона геометрической видимости (0° места) и внутренний контур при рабочем минимуме угла места.
      </p>
      <label className="row">
        <input type="checkbox" checked={showFootprint} onChange={(e) => setShowFootprint(e.target.checked)} />
        <span className="name">Показать зоны радиовидимости</span>
      </label>
      <label className="field-label" style={{ marginTop: '0.45rem' }} htmlFor="footprint-work-elev-range">
        Рабочий мин. угол места (внутренний контур), °
      </label>
      <input
        id="footprint-work-elev-range"
        type="range"
        className="input range-sat-point-scale"
        min={FOOTPRINT_WORK_ELEVATION_MIN}
        max={FOOTPRINT_WORK_ELEVATION_MAX}
        step={1}
        value={footprintWorkElevationDeg}
        disabled={!showFootprint}
        onChange={(e) => setFootprintWorkElevationDeg(Number(e.target.value))}
        aria-label="Минимальный угол места для рабочей зоны связи"
      />
      <p className="field-hint" style={{ marginTop: '0.2rem', marginBottom: 0 }}>
        Внешний контур — 0°; внутренний — сеанс при ≥{footprintWorkElevationDeg}°. Тот же порог в подсказке «зона к точке
        на Земле» (вкладка «Сценарии»).
      </p>

      <h3 className="panel-subsection-title" style={{ marginTop: '0.75rem' }}>
        Покрытие
      </h3>
      <p className="field-hint" style={{ marginTop: '0.15rem', marginBottom: '0.35rem' }}>
        ТЗ п.2: не путать со сферической радиовидимостью — ниже упрощённые контуры по углу места и отдельно демо луча.
      </p>
      <label className="row">
        <input
          type="checkbox"
          checked={showConstellationCoverage}
          onChange={(e) => setShowConstellationCoverage(e.target.checked)}
        />
        <span className="name">
          Активные на карте: упрощённое покрытие по мин. углу места (до {MAX_COVERAGE_FOOTPRINTS} объектов)
        </span>
      </label>
      <p className="field-hint" style={{ marginTop: '0.15rem', marginBottom: 0 }}>
        Можно включать одновременно с радиовидимостью: для выбранного спутника остаются контуры ТЗ п.1, остальные
        активные — слой п.2 без дублирования внутреннего контура.
      </p>
      <p className="field-label" style={{ marginTop: '0.5rem', marginBottom: '0.25rem' }}>
        Покрытие направленным лучом (демо)
      </p>
      <p className="field-hint" style={{ marginTop: 0, marginBottom: '0.3rem' }}>
        Конус луча от спутника, не сферическая капа; для ГСО — несколько лучей и условные уровни сигнала.
      </p>
      <label className="row">
        <input
          type="checkbox"
          checked={showSatelliteBeamFootprint}
          onChange={(e) => setShowSatelliteBeamFootprint(e.target.checked)}
        />
        <span className="name">Одиночный луч (5° ширина, смещение от надира; не ГСО)</span>
      </label>
      <label className="row">
        <input
          type="checkbox"
          checked={showGeoBeamFootprintDemo}
          onChange={(e) => setShowGeoBeamFootprintDemo(e.target.checked)}
        />
        <span className="name">
          ГСО: несколько лучей и уровни «сигнала» (если выбран спутник GEO)
        </span>
      </label>
      <p className="field-hint" style={{ marginTop: '0.15rem', marginBottom: 0 }}>
        При демо ГСО одиночный луч отключается. Лучи не заменяют контуры радиовидимости по углу места.
      </p>
      <div
        className="sat-point-scale-block"
        role="group"
        aria-labelledby="sat-point-scale-title"
      >
        <h4 id="sat-point-scale-title" className="sat-point-scale-block__title">
          Размер точек на карте
        </h4>
        <p className="sat-point-scale-block__hint">
          Базовый размер зависит от высоты орбиты; этот ползунок — только общий множитель размера точек.
        </p>
        <label htmlFor="sat-point-scale-range" className="sat-point-scale-block__value-label">
          <span className="sat-point-scale-block__value-lead">Масштаб точек</span>
          <span className="sat-point-scale-block__value-num" aria-live="polite">
            {satPointPixelScale.toFixed(2)}×
          </span>
          <span className="sat-point-scale-block__value-cap">макс. 5×</span>
        </label>
        <input
          id="sat-point-scale-range"
          type="range"
          className="input range-sat-point-scale"
          min={0.5}
          max={5}
          step={0.05}
          value={satPointPixelScale}
          onChange={(e) => setSatPointPixelScale(Number(e.target.value))}
          aria-valuemin={0.5}
          aria-valuemax={5}
          aria-valuenow={satPointPixelScale}
          aria-valuetext={`${satPointPixelScale.toFixed(2)}×`}
          aria-label="Масштаб размера точек спутников на карте"
        />
      </div>
      <label className="field-label" style={{ marginTop: '0.75rem' }}>
        Одновременно на карте (пропагация + точки): {maxRenderedSatellites.toLocaleString('ru-RU')} спутн.
      </label>
      <input
        type="range"
        className="input"
        min={MIN_MAX_RENDERED_SATELLITES}
        max={MAX_MAX_RENDERED_SATELLITES}
        step={100}
        value={maxRenderedSatellites}
        onChange={(e) => setMaxRenderedSatellites(Number(e.target.value))}
        aria-label="Максимум спутников на карте"
      />
      <p className="field-hint" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
        Выбранный NORAD всегда в приоритете; остальные — по порядку в каталоге. Меньше значение — выше FPS.
      </p>
      {mapActiveIds.size > maxRenderedSatellites && (
        <p className="field-hint" style={{ marginTop: '0.5rem', color: 'var(--accent, #93c5fd)' }} role="status">
          На карте до {maxRenderedSatellites.toLocaleString('ru-RU')} из {mapActiveIds.size.toLocaleString('ru-RU')} выбранных.
        </p>
      )}
      {mapActiveIds.size >= MANY_SATELLITES_HINT_THRESHOLD && mapActiveIds.size <= maxRenderedSatellites && (
        <p className="field-hint" style={{ marginTop: '0.35rem', marginBottom: 0 }} role="status">
          Выбрано много спутников ({mapActiveIds.size.toLocaleString('ru-RU')}) — при лагах уменьшите лимит выше.
        </p>
      )}
      <label className="field-label" style={{ marginTop: '0.75rem' }}>
        Высота на 2D/3D карте
      </label>
      <div className="mode-switch">
        <button
          type="button"
          className={`btn ${satAltitudeDisplayMode === 'standard' ? 'primary' : ''}`}
          onClick={() => setSatAltitudeDisplayMode('standard')}
          title="Базовый масштаб"
        >
          ×{altitudeDisplayMultiplier('standard')} обычный
        </button>
        <button
          type="button"
          className={`btn ${satAltitudeDisplayMode === 'amplified' ? 'primary' : ''}`}
          onClick={() => setSatAltitudeDisplayMode('amplified')}
          title="Высоты визуально увеличены"
        >
          ×{altitudeDisplayMultiplier('amplified')} выше
        </button>
      </div>
    </section>
  );
}
