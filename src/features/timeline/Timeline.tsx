import { memo, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { useAppStore } from '../../store/useAppStore';
import {
  IconChevronDown,
  IconChevronUp,
  IconEarthGlobe,
  IconMoonGlobe,
  IconSkipBack,
  IconSkipFwd,
  IconStepBack,
  IconStepFwd,
} from './TimelineIcons';

dayjs.extend(utc);

const SPEED_PRESETS = [
  { v: -86_400, label: '−1д' },
  { v: -3600, label: '−1ч' },
  { v: -600, label: '−10м' },
  { v: -60, label: '−1м' },
  { v: -1, label: '−1с' },
  { v: 1, label: '+1с' },
  { v: 60, label: '+1м' },
  { v: 600, label: '+10м' },
  { v: 3600, label: '+1ч' },
  { v: 86_400, label: '+1д' },
] as const;

const NEG_PRESETS = SPEED_PRESETS.filter((p) => p.v < 0);
const POS_PRESETS = SPEED_PRESETS.filter((p) => p.v > 0);

function formatSpeedLabel(s: number): string {
  if (s === 0) return 'Пауза по времени (0×)';
  const abs = Math.abs(s);
  const dir = s < 0 ? 'Назад' : 'Вперёд';
  if (abs >= 86_400) return `${dir} ×${(abs / 86_400).toFixed(abs % 86_400 === 0 ? 0 : 1)} сут/с`;
  if (abs >= 3600) return `${dir} ×${(abs / 3600).toFixed(abs % 3600 === 0 ? 0 : 1)} ч/с`;
  if (abs >= 60) return `${dir} ×${(abs / 60).toFixed(abs % 60 === 0 ? 0 : 1)} мин/с`;
  return `${dir} ×${abs} с/с`;
}

const TimelineClockPlaying = memo(function TimelineClockPlaying() {
  const timeRef = useRef<HTMLTimeElement>(null);
  const valueRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let id = 0;
    const tick = () => {
      const ms = useAppStore.getState().simTimeMs;
      const iso = new Date(ms).toISOString();
      const label = dayjs.utc(ms).format('YYYY-MM-DD HH:mm:ss');
      if (timeRef.current) timeRef.current.dateTime = iso;
      if (valueRef.current) valueRef.current.textContent = label;
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <time ref={timeRef} className="timeline-clock" dateTime="">
      <span className="timeline-clock-label">Симуляция UTC</span>
      <span ref={valueRef} className="timeline-clock-value" />
    </time>
  );
});

const TimelineClockPaused = memo(function TimelineClockPaused() {
  const simTimeMs = useAppStore((s) => s.simTimeMs);
  const label = dayjs.utc(simTimeMs).format('YYYY-MM-DD HH:mm:ss');
  return (
    <time className="timeline-clock" dateTime={new Date(simTimeMs).toISOString()}>
      <span className="timeline-clock-label">Симуляция UTC</span>
      <span className="timeline-clock-value">{label}</span>
    </time>
  );
});

function TimelineUtcClock() {
  const playing = useAppStore((s) => s.playing);
  return playing ? <TimelineClockPlaying /> : <TimelineClockPaused />;
}

function chipClass(speed: number, v: number): string {
  return `chip ${speed === v ? 'active' : ''} ${v < 0 ? 'chip-back' : v > 0 ? 'chip-fwd' : ''}`;
}

const SCRUB_STEPS = 10_000;

const TimelineScrubber = memo(function TimelineScrubber() {
  const simTimeMs = useAppStore((s) => s.simTimeMs);
  const setSimTimeMs = useAppStore((s) => s.setSimTimeMs);
  const setPlaying = useAppStore((s) => s.setPlaying);
  const winStart = useAppStore((s) => s.timelineWindowStartMs);
  const winEnd = useAppStore((s) => s.timelineWindowEndMs);
  const resetTimelineWindowToCalendarNow = useAppStore((s) => s.resetTimelineWindowToCalendarNow);
  const centerTimelineWindowOnSim = useAppStore((s) => s.centerTimelineWindowOnSim);

  const historyRef = useRef<number[]>([]);
  const skipHistoryPushRef = useRef(false);
  const [, bumpUndoUi] = useReducer((n: number) => n + 1, 0);

  const span = Math.max(60_000, winEnd - winStart);
  const ratio = Math.max(0, Math.min(1, (simTimeMs - winStart) / span));
  const sliderValue = Math.round(ratio * SCRUB_STEPS);

  const pushHistoryIfNeeded = useCallback((previousMs: number) => {
    if (skipHistoryPushRef.current) {
      skipHistoryPushRef.current = false;
      return;
    }
    const h = historyRef.current;
    const last = h[h.length - 1];
    if (last !== previousMs) {
      h.push(previousMs);
      if (h.length > 48) h.shift();
      bumpUndoUi();
    }
  }, []);

  const scrubAnchorRef = useRef<number | null>(null);

  const beginScrubGesture = useCallback(() => {
    scrubAnchorRef.current = useAppStore.getState().simTimeMs;
  }, []);

  const finishScrubGesture = useCallback(() => {
    const anchor = scrubAnchorRef.current;
    scrubAnchorRef.current = null;
    if (anchor == null) return;
    const end = useAppStore.getState().simTimeMs;
    if (end !== anchor) pushHistoryIfNeeded(anchor);
  }, [pushHistoryIfNeeded]);

  const onRangeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const st = useAppStore.getState();
    const s = st.timelineWindowStartMs;
    const e0 = st.timelineWindowEndMs;
    const sp = Math.max(60_000, e0 - s);
    const clamped = Math.max(0, Math.min(1, Number(e.target.value) / SCRUB_STEPS));
    const next = s + clamped * sp;
    st.setPlaying(false);
    st.setSimTimeMs(next);
  }, []);

  const undoTime = useCallback(() => {
    const h = historyRef.current;
    const prev = h.pop();
    if (prev == null) return;
    skipHistoryPushRef.current = true;
    setPlaying(false);
    setSimTimeMs(prev);
    bumpUndoUi();
  }, [setPlaying, setSimTimeMs]);

  const jumpCalendarNow = useCallback(() => {
    const cur = useAppStore.getState().simTimeMs;
    pushHistoryIfNeeded(cur);
    resetTimelineWindowToCalendarNow();
  }, [pushHistoryIfNeeded, resetTimelineWindowToCalendarNow]);

  const labelStart = dayjs.utc(winStart).format('YYYY-MM-DD');
  const labelEnd = dayjs.utc(winEnd).format('YYYY-MM-DD');
  const canUndo = historyRef.current.length > 0;

  return (
    <div className="timeline-scrubber" role="group" aria-label="Ползунок времени симуляции">
      <div className="timeline-scrubber__head">
        <span className="timeline-scrubber__hint">
          Окно: {labelStart} — {labelEnd} UTC (перетащите ползунок; воспроизведение остановится)
        </span>
        <div className="timeline-scrubber__actions">
          <button
            type="button"
            className="timeline-scrubber__btn"
            onClick={undoTime}
            disabled={!canUndo}
            title="Вернуть время до последнего перетаскивания ползунка"
          >
            Назад
          </button>
          <button
            type="button"
            className="timeline-scrubber__btn"
            onClick={() => {
              const st = useAppStore.getState();
              pushHistoryIfNeeded(st.simTimeMs);
              setPlaying(false);
              setSimTimeMs(Date.now());
            }}
            title="Установить симуляцию на текущие календарные дату и время (UTC по часам браузера)"
          >
            Сейчас
          </button>
          <button
            type="button"
            className="timeline-scrubber__btn"
            onClick={() => {
              centerTimelineWindowOnSim();
            }}
            title="Подогнать левую и правую границу ползунка вокруг текущего времени симуляции (±8 сут)"
          >
            Окно ±8 сут
          </button>
          <button
            type="button"
            className="timeline-scrubber__btn timeline-scrubber__btn--secondary"
            onClick={jumpCalendarNow}
            title="Сбросить окно на «сегодня ± две недели» и время на календарное сейчас"
          >
            Сброс окна
          </button>
        </div>
      </div>
      <input
        type="range"
        className="timeline-scrubber__range"
        min={0}
        max={SCRUB_STEPS}
        step={1}
        value={sliderValue}
        onChange={onRangeChange}
        onPointerDown={beginScrubGesture}
        onPointerUp={finishScrubGesture}
        onPointerCancel={finishScrubGesture}
        aria-label="Время симуляции в выбранном окне"
      />
    </div>
  );
});

function parseUtcDateTimeMs(dateStr: string, timeStr: string): number | null {
  const ds = dateStr.trim();
  const ts = timeStr.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ds)) return null;
  if (!/^\d{1,2}:\d{2}(:\d{2})?$/.test(ts)) return null;
  const parts = ts.split(':').map((x) => parseInt(x, 10));
  if (parts.some((n) => !Number.isFinite(n))) return null;
  const [hh, mm, ss = 0] = parts;
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59 || ss < 0 || ss > 59) return null;
  const iso = `${ds}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  const d = dayjs.utc(iso);
  return d.isValid() ? d.valueOf() : null;
}

const TimelineManualUtc = memo(function TimelineManualUtc() {
  const simTimeMs = useAppStore((s) => s.simTimeMs);
  const setSimTimeMs = useAppStore((s) => s.setSimTimeMs);
  const setPlaying = useAppStore((s) => s.setPlaying);

  const [dateStr, setDateStr] = useState(() => dayjs.utc(useAppStore.getState().simTimeMs).format('YYYY-MM-DD'));
  const [timeStr, setTimeStr] = useState(() => dayjs.utc(useAppStore.getState().simTimeMs).format('HH:mm:ss'));
  const [dirty, setDirty] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (dirty) return;
    setDateStr(dayjs.utc(simTimeMs).format('YYYY-MM-DD'));
    setTimeStr(dayjs.utc(simTimeMs).format('HH:mm:ss'));
    setErr(null);
  }, [simTimeMs, dirty]);

  const apply = useCallback(() => {
    const ms = parseUtcDateTimeMs(dateStr, timeStr);
    if (ms == null) {
      setErr('Проверьте формат: дата ГГГГ-ММ-ДД, время ЧЧ:ММ или ЧЧ:ММ:СС (UTC)');
      return;
    }
    setErr(null);
    setSimTimeMs(ms);
    setPlaying(false);
    setDirty(false);
  }, [dateStr, timeStr, setSimTimeMs, setPlaying]);

  const syncFromSim = useCallback(() => {
    const t = useAppStore.getState().simTimeMs;
    setDateStr(dayjs.utc(t).format('YYYY-MM-DD'));
    setTimeStr(dayjs.utc(t).format('HH:mm:ss'));
    setDirty(false);
    setErr(null);
  }, []);

  return (
    <div className="timeline-manual-utc" role="group" aria-labelledby="timeline-manual-utc-title">
      <div className="timeline-manual-utc__row">
        <span id="timeline-manual-utc-title" className="timeline-manual-utc__title">
          Точное время симуляции (UTC)
        </span>
        <span className="timeline-manual-utc__hint">все поля — всемирное координированное время, не местное</span>
      </div>
      <div className="timeline-manual-utc__fields">
        <label className="timeline-manual-utc__field">
          <span className="timeline-manual-utc__label">Дата</span>
          <input
            type="date"
            className="input timeline-manual-utc__input"
            value={dateStr}
            onChange={(e) => {
              setDirty(true);
              setDateStr(e.target.value);
              setErr(null);
            }}
            aria-label="Дата по UTC"
          />
        </label>
        <label className="timeline-manual-utc__field">
          <span className="timeline-manual-utc__label">Время</span>
          <input
            type="time"
            step={1}
            className="input timeline-manual-utc__input"
            value={timeStr}
            onChange={(e) => {
              setDirty(true);
              setTimeStr(e.target.value);
              setErr(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') apply();
            }}
            aria-label="Время суток по UTC, с секундами"
          />
        </label>
        <div className="timeline-manual-utc__actions">
          <button type="button" className="timeline-manual-utc__apply" onClick={apply}>
            Применить
          </button>
          <button type="button" className="timeline-manual-utc__secondary" onClick={syncFromSim} title="Подставить текущее время симуляции из ползунка и часов">
            Как в симуляции
          </button>
        </div>
      </div>
      {err ? (
        <p className="timeline-manual-utc__err" role="alert">
          {err}
        </p>
      ) : null}
    </div>
  );
});

export function Timeline() {
  const setSimTimeMs = useAppStore((s) => s.setSimTimeMs);
  const speed = useAppStore((s) => s.speed);
  const setSpeed = useAppStore((s) => s.setSpeed);
  const playing = useAppStore((s) => s.playing);
  const setPlaying = useAppStore((s) => s.setPlaying);
  const sceneMode = useAppStore((s) => s.sceneMode);
  const setSceneMode = useAppStore((s) => s.setSceneMode);
  const timelineCollapsed = useAppStore((s) => s.timelineCollapsed);
  const setTimelineCollapsed = useAppStore((s) => s.setTimelineCollapsed);

  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const st = useAppStore.getState();
      st.setSimTimeMs(st.simTimeMs + dt * speedRef.current * 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const speedText = useMemo(() => formatSpeedLabel(speed), [speed]);

  const jump = (deltaMs: number) => {
    const st = useAppStore.getState();
    setSimTimeMs(st.simTimeMs + deltaMs);
  };

  return (
    <footer className={`timeline timeline--bottom ${timelineCollapsed ? 'timeline--collapsed' : ''}`}>
      <div className="timeline-accent-line" aria-hidden />
      <button
        type="button"
        className="timeline-collapse-toggle"
        onClick={() => setTimelineCollapsed(!timelineCollapsed)}
        aria-expanded={!timelineCollapsed}
        aria-controls="timeline-dock-panel"
        aria-label={timelineCollapsed ? 'Показать панель времени' : 'Свернуть панель времени'}
        title={timelineCollapsed ? 'Показать панель времени' : 'Свернуть панель времени'}
      >
        {timelineCollapsed ? <IconChevronUp className="timeline-collapse-toggle__icon" /> : <IconChevronDown className="timeline-collapse-toggle__icon" />}
        {timelineCollapsed ? <span className="timeline-collapse-toggle__label">Панель времени</span> : null}
      </button>
      <div
        id="timeline-dock-panel"
        className={`timeline-dock${timelineCollapsed ? ' timeline-dock--hidden' : ''}`}
        aria-hidden={timelineCollapsed}
      >
        <div className="timeline-dock__inner">
          <div className="timeline-dock__controls" role="group" aria-label="Скорость и воспроизведение">
            <div className="timeline-chip-strip timeline-chip-strip--neg" aria-label="Отрицательная скорость">
              {NEG_PRESETS.map(({ v, label: pl }) => (
                <button key={pl} type="button" className={chipClass(speed, v)} onClick={() => setSpeed(v)}>
                  {pl}
                </button>
              ))}
            </div>
            <div className="timeline-play-stack">
              <div className="timeline-dock__scene">
                <div className="timeline-scene" role="group" aria-label="Режим сцены">
                  <button
                    type="button"
                    className={`scene-pill ${sceneMode === '3D' ? 'active' : ''}`}
                    onClick={() => setSceneMode('3D')}
                  >
                    3D
                  </button>
                  <button
                    type="button"
                    className={`scene-pill ${sceneMode === '2D' ? 'active' : ''}`}
                    onClick={() => setSceneMode('2D')}
                  >
                    2D
                  </button>
                </div>
              </div>
              <div className="timeline-transport-block">
                <div className="timeline-dock__clock">
                  <TimelineUtcClock />
                </div>
                <div className="timeline-transport" role="toolbar" aria-label="Сдвиг времени и запуск проекции">
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => jump(-3600_000)}
                    title="Минус 1 час"
                    aria-label="Минус один час"
                  >
                    <IconSkipBack className="timeline-icon" />
                  </button>
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => jump(-60_000)}
                    title="Минус 1 минута"
                    aria-label="Минус одна минута"
                  >
                    <IconStepBack className="timeline-icon" />
                  </button>
                  <button
                    type="button"
                    className={`btn-play ${playing ? 'active' : ''} ${playing && speed < 0 ? 'reverse' : ''}`}
                    onClick={() => setPlaying(!playing)}
                    title={playing ? 'Пауза (время идёт — Земля)' : 'Запуск проекции — текущее положение Земли'}
                    aria-label={playing ? 'Пауза' : 'Запуск проекции времени'}
                  >
                    {playing ? (
                      <IconEarthGlobe className="timeline-icon-celestial" />
                    ) : (
                      <IconMoonGlobe className="timeline-icon-celestial" />
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => jump(60_000)}
                    title="Плюс 1 минута"
                    aria-label="Плюс одна минута"
                  >
                    <IconStepFwd className="timeline-icon" />
                  </button>
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => jump(3600_000)}
                    title="Плюс 1 час"
                    aria-label="Плюс один час"
                  >
                    <IconSkipFwd className="timeline-icon" />
                  </button>
                </div>
              </div>
            </div>
            <div className="timeline-chip-strip timeline-chip-strip--pos" aria-label="Положительная скорость">
              {POS_PRESETS.map(({ v, label: pl }) => (
                <button key={pl} type="button" className={chipClass(speed, v)} onClick={() => setSpeed(v)}>
                  {pl}
                </button>
              ))}
            </div>
          </div>
          <TimelineScrubber />
          <TimelineManualUtc />
          <div className="timeline-dock__speed-foot">
            <span
              className={`timeline-speed-badge timeline-speed-badge--corner ${speed < 0 ? 'back' : speed > 0 ? 'fwd' : 'zero'}`}
              title={speedText}
              role="status"
              aria-live="polite"
            >
              {speedText}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
