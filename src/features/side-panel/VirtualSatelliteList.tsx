import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isSatelliteLaunchedAtSimTimeMs, launchYearFromLine1 } from '../../orbit/satInfo';
import type { TleEntry } from '../../orbit/types';

const ROW_H = 36;
const OVERSCAN = 10;

const RowInner = memo(function RowInner({
  t,
  checked,
  launchedAtSim,
  onToggle,
  onSelectName,
}: {
  t: TleEntry;
  checked: boolean;
  launchedAtSim: boolean;
  onToggle: () => void;
  onSelectName: () => void;
}) {
  const launchYear = launchYearFromLine1(t.line1);
  const prelaunchTitle = launchedAtSim
    ? undefined
    : 'По году запуска из TLE этот аппарат ещё не на орбите в выбранное время симуляции — включить нельзя';
  return (
    <label
      className={`row virtual-sat-row${launchedAtSim ? '' : ' virtual-sat-row--prelaunch'}`}
      title={prelaunchTitle}
    >
      <input type="checkbox" checked={checked} disabled={!launchedAtSim} onChange={onToggle} />
      <span
        className="name"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onSelectName();
        }}
        style={{ cursor: 'pointer', textDecoration: 'underline dotted' }}
      >
        {t.name}
      </span>
      <span
        className="sat-launch-year"
        title="Год запуска по COSPAR из строки 1 TLE"
        aria-label={launchYear != null ? `Год запуска ${launchYear}` : 'Год запуска неизвестен'}
      >
        {launchYear != null ? launchYear : '—'}
      </span>
      <span className="norad">{t.noradId}</span>
    </label>
  );
});

export function VirtualSatelliteList({
  items,
  heightPx,
  mapActiveIds,
  simTimeMs,
  toggleId,
  setSelectedSatId,
}: {
  items: readonly TleEntry[];
  heightPx: number;
  mapActiveIds: Set<number>;
  simTimeMs: number;
  toggleId: (id: number) => void;
  setSelectedSatId: (id: number) => void;
}) {
  const [scrollTop, setScrollTop] = useState(0);
  const scrollRafRef = useRef<number | null>(null);
  const pendingScrollRef = useRef(0);

  const onScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    pendingScrollRef.current = e.currentTarget.scrollTop;
    if (scrollRafRef.current != null) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      setScrollTop(pendingScrollRef.current);
    });
  }, []);

  useEffect(
    () => () => {
      if (scrollRafRef.current != null) cancelAnimationFrame(scrollRafRef.current);
    },
    [],
  );

  const totalH = items.length * ROW_H;
  const start = Math.max(0, Math.floor(scrollTop / ROW_H) - OVERSCAN);
  const end = Math.min(items.length, Math.ceil((scrollTop + heightPx) / ROW_H) + OVERSCAN);

  const slice = useMemo(() => items.slice(start, end), [items, start, end]);

  const rows: ReactNode[] = useMemo(() => {
    const out: ReactNode[] = [];
    for (let i = 0; i < slice.length; i++) {
      const t = slice[i]!;
      out.push(
        <div key={t.noradId} className="virtual-sat-row-wrap" style={{ height: ROW_H }}>
          <RowInner
            t={t}
            checked={mapActiveIds.has(t.noradId)}
            launchedAtSim={isSatelliteLaunchedAtSimTimeMs(t.line1, simTimeMs)}
            onToggle={() => toggleId(t.noradId)}
            onSelectName={() => {
              if (isSatelliteLaunchedAtSimTimeMs(t.line1, simTimeMs)) setSelectedSatId(t.noradId);
            }}
          />
        </div>,
      );
    }
    return out;
  }, [slice, start, mapActiveIds, simTimeMs, toggleId, setSelectedSatId]);

  return (
    <div
      className="virtual-list-viewport"
      style={{ height: heightPx, overflow: 'auto', contain: 'strict' }}
      onScroll={onScroll}
    >
      <div style={{ height: totalH, position: 'relative' }}>
        <div
          className="virtual-list-inner"
          style={{
            position: 'absolute',
            top: start * ROW_H,
            left: 0,
            right: 0,
          }}
        >
          {rows}
        </div>
      </div>
    </div>
  );
}
