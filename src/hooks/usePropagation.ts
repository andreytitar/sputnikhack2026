import { useEffect, useRef } from 'react';
import type { PropagationResult, TleEntry } from '../orbit/types';
import { noradIdsForPointRender } from '../orbit/renderedSatIds';
import { WORKER_ITEMS_PER_BATCH } from '../orbit/sceneLimits';
import { useAppStore } from '../store/useAppStore';
import { propagateBatchChunked } from '../workers/orbitWorkerClient';

function buildWorkerItems(
  tleList: TleEntry[],
  activeIds: Set<number>,
  selectedSatId: number | null,
  maxRendered: number,
) {
  const ids = noradIdsForPointRender(activeIds, tleList, selectedSatId, maxRendered);
  if (ids.length === 0) return [];
  const byNorad = new Map(tleList.map((e) => [e.noradId, e]));
  const out: { noradId: number; line1: string; line2: string }[] = [];
  for (const id of ids) {
    const e = byNorad.get(id);
    if (e) out.push({ noradId: e.noradId, line1: e.line1, line2: e.line2 });
  }
  return out;
}

function resultsToRecord(results: PropagationResult[]) {
  const rec: Record<number, { lat: number; lon: number; altKm: number }> = {};
  for (const r of results) {
    if (r.ok && r.geo) {
      rec[r.noradId] = { lat: r.geo.lat, lon: r.geo.lon, altKm: r.geo.altKm };
    }
  }
  return rec;
}

export function usePropagation() {
  const simTimeMs = useAppStore((s) => s.simTimeMs);
  const playing = useAppStore((s) => s.playing);
  const tleList = useAppStore((s) => s.tleList);
  const activeIds = useAppStore((s) => s.effectiveActiveIds);
  const selectedSatId = useAppStore((s) => s.selectedSatId);
  const maxRenderedSatellites = useAppStore((s) => s.maxRenderedSatellites);
  const setSatPositions = useAppStore((s) => s.setSatPositions);
  const gen = useRef(0);
  const playEffectGen = useRef(0);

  useEffect(() => {
    if (playing) return;

    const items = buildWorkerItems(tleList, activeIds, selectedSatId, maxRenderedSatellites);
    if (items.length === 0) {
      setSatPositions({});
      return;
    }

    const my = ++gen.current;
    const t = window.setTimeout(() => {
      propagateBatchChunked(simTimeMs, items, WORKER_ITEMS_PER_BATCH).then((results) => {
        if (gen.current !== my) return;
        setSatPositions(resultsToRecord(results));
      });
    }, 100);

    return () => {
      window.clearTimeout(t);
    };
  }, [playing, simTimeMs, tleList, activeIds, selectedSatId, maxRenderedSatellites, setSatPositions]);

  useEffect(() => {
    if (!playing) return;

    let cancelled = false;
    let rafId = 0;
    const myEffect = ++playEffectGen.current;

    const step = () => {
      if (cancelled) return;
      rafId = requestAnimationFrame(() => {
        if (cancelled) return;
        if (playEffectGen.current !== myEffect) return;

        const st = useAppStore.getState();
        if (!st.playing) return;

        const tAtRequest = st.simTimeMs;
        const liveItems = buildWorkerItems(
          st.tleList,
          st.effectiveActiveIds,
          st.selectedSatId,
          st.maxRenderedSatellites,
        );
        if (liveItems.length === 0) {
          setSatPositions({});
          step();
          return;
        }

        void propagateBatchChunked(tAtRequest, liveItems, WORKER_ITEMS_PER_BATCH).then((results) => {
          if (cancelled) return;
          if (playEffectGen.current !== myEffect) return;
          if (!useAppStore.getState().playing) return;

          setSatPositions(resultsToRecord(results));
          step();
        });
      });
    };

    step();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [playing, tleList, activeIds, selectedSatId, maxRenderedSatellites, setSatPositions]);
}

