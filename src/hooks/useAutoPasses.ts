import { useEffect, useMemo, useRef, useState } from 'react';
import { findPassesNearPointWorker } from '../workers/passWorkerClient';
import { MAX_PASS_SEARCH_SATS } from '../orbit/sceneLimits';
import { useAppStore } from '../store/useAppStore';

export type PassRow = {
  noradId: number;
  name: string;
  closestTimeMs: number;
  minAngleDeg: number;
};

export function useAutoPasses() {
  const pickLat = useAppStore((s) => s.pickLat);
  const pickLon = useAppStore((s) => s.pickLon);
  const tleList = useAppStore((s) => s.tleList);
  const playing = useAppStore((s) => s.playing);
  const simTimeMs = useAppStore((s) => s.simTimeMs);
  const passNearPointAngleDeg = useAppStore((s) => s.passNearPointAngleDeg);

  const mapActiveKey = useAppStore((s) => [...s.effectiveActiveIds].sort((a, b) => a - b).join(','));

  const passTimeKey = useMemo(() => {
    if (playing) {
      return Math.floor(simTimeMs / (10 * 60 * 1000));
    }
    return Math.floor(simTimeMs / 1000);
  }, [playing, simTimeMs]);

  const [manualTick, setManualTick] = useState(0);
  const [passBusy, setPassBusy] = useState(false);
  const [passRows, setPassRows] = useState<PassRow[]>([]);
  const genRef = useRef(0);

  useEffect(() => {
    void manualTick;
    if (pickLat == null || pickLon == null) {
      setPassRows([]);
      setPassBusy(false);
      return;
    }

    const mapIds = useAppStore.getState().effectiveActiveIds;
    const entries = tleList.filter((t) => mapIds.has(t.noradId)).slice(0, MAX_PASS_SEARCH_SATS);
    if (entries.length === 0) {
      setPassRows([]);
      setPassBusy(false);
      return;
    }

    const myGen = ++genRef.current;
    setPassBusy(true);

    const t0 = useAppStore.getState().simTimeMs;
    const t1 = t0 + 24 * 3600 * 1000;
    const stepMs = entries.length > 120 ? 120_000 : 60_000;

    findPassesNearPointWorker(entries, pickLat, pickLon, t0, t1, stepMs, passNearPointAngleDeg)
      .then((rows) => {
        if (genRef.current !== myGen) return;
        rows.sort((a, b) => a.closestTimeMs - b.closestTimeMs);
        setPassRows(rows.slice(0, 100));
        setPassBusy(false);
      })
      .catch(() => {
        if (genRef.current !== myGen) return;
        setPassRows([]);
        setPassBusy(false);
      });

    return () => {
      genRef.current += 1;
    };
  }, [pickLat, pickLon, mapActiveKey, tleList, passTimeKey, manualTick, passNearPointAngleDeg]);

  const refreshNow = () => setManualTick((n) => n + 1);

  return { passRows, passBusy, refreshNow };
}
