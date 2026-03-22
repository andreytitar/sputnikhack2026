import type { PropagationResult } from '../orbit/types';
import type { PropagatePayload, PropagateResultMsg } from './orbit.worker';

let worker: Worker | null = null;
let seq = 0;

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./orbit.worker.ts', import.meta.url), { type: 'module' });
  }
  return worker;
}

export function propagateBatch(
  timeMs: number,
  items: { noradId: number; line1: string; line2: string }[],
): Promise<PropagationResult[]> {
  const requestId = ++seq;
  return new Promise((resolve, reject) => {
    const w = getWorker();
    const onMsg = (ev: MessageEvent<PropagateResultMsg>) => {
      const data = ev.data;
      if (data.type === 'propagate_result' && data.requestId === requestId) {
        w.removeEventListener('message', onMsg);
        w.removeEventListener('error', onErr);
        resolve(data.results);
      }
    };
    const onErr = (e: ErrorEvent) => {
      w.removeEventListener('message', onMsg);
      w.removeEventListener('error', onErr);
      reject(e.error ?? new Error(String(e.message)));
    };
    w.addEventListener('message', onMsg);
    w.addEventListener('error', onErr);
    const payload: PropagatePayload = { type: 'propagate', requestId, timeMs, items };
    w.postMessage(payload);
  });
}

export async function propagateBatchChunked(
  timeMs: number,
  items: { noradId: number; line1: string; line2: string }[],
  chunkSize: number,
): Promise<PropagationResult[]> {
  if (items.length === 0) return [];
  if (items.length <= chunkSize) {
    return propagateBatch(timeMs, items);
  }
  const out: PropagationResult[] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    const part = await propagateBatch(timeMs, chunk);
    out.push(...part);
  }
  return out;
}
