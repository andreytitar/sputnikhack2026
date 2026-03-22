import type { SatRec } from 'satellite.js';
import { propagateSatrecGeodetic, satrecFromLines } from '../orbit/engine';
import type { PropagationResult } from '../orbit/types';

export interface PropagatePayload {
  type: 'propagate';
  requestId: number;
  timeMs: number;
  items: { noradId: number; line1: string; line2: string }[];
}

export type WorkerIn = PropagatePayload;

export interface PropagateResultMsg {
  type: 'propagate_result';
  requestId: number;
  timeMs: number;
  results: PropagationResult[];
}

type SatrecCacheEntry = {
  line1: string;
  line2: string;
  satrec: SatRec;
};

const satrecCache = new Map<number, SatrecCacheEntry>();

function getCachedSatrec(noradId: number, line1: string, line2: string): SatRec | null {
  const cached = satrecCache.get(noradId);
  if (cached && cached.line1 === line1 && cached.line2 === line2) {
    return cached.satrec;
  }
  const satrec = satrecFromLines(line1, line2);
  if (!satrec) {
    satrecCache.delete(noradId);
    return null;
  }
  satrecCache.set(noradId, { line1, line2, satrec });
  return satrec;
}

function propagateOneCached(
  noradId: number,
  line1: string,
  line2: string,
  timeMs: number,
): PropagationResult {
  const satrec = getCachedSatrec(noradId, line1, line2);
  if (!satrec) return { noradId, ok: false, error: 'bad_tle' };
  const geo = propagateSatrecGeodetic(satrec, timeMs);
  if (!geo) return { noradId, ok: false, error: 'propagate_failed' };
  return { noradId, ok: true, geo };
}

self.onmessage = (ev: MessageEvent<WorkerIn>) => {
  const msg = ev.data;
  if (msg.type === 'propagate') {
    const results: PropagationResult[] = [];
    for (const it of msg.items) {
      results.push(propagateOneCached(it.noradId, it.line1, it.line2, msg.timeMs));
    }
    const out: PropagateResultMsg = {
      type: 'propagate_result',
      requestId: msg.requestId,
      timeMs: msg.timeMs,
      results,
    };
    self.postMessage(out);
  }
};
