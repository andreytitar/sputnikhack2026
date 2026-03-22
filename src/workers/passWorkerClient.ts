import type { PassWindow } from '../orbit/passes';
import type { FindPassesPayload, FindPassesResultMsg } from './pass.worker';

let worker: Worker | null = null;
let seq = 0;

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./pass.worker.ts', import.meta.url), { type: 'module' });
  }
  return worker;
}

export function findPassesNearPointWorker(
  entries: { noradId: number; name: string; line1: string; line2: string }[],
  lat: number,
  lon: number,
  t0Ms: number,
  t1Ms: number,
  stepMs: number,
  maxAngleDeg: number,
): Promise<PassWindow[]> {
  const requestId = ++seq;
  return new Promise((resolve, reject) => {
    const w = getWorker();
    const onMsg = (ev: MessageEvent<FindPassesResultMsg>) => {
      const data = ev.data;
      if (data.type === 'find_passes_result' && data.requestId === requestId) {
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
    const payload: FindPassesPayload = {
      type: 'find_passes',
      requestId,
      lat,
      lon,
      t0Ms,
      t1Ms,
      stepMs,
      maxAngleDeg,
      entries,
    };
    w.postMessage(payload);
  });
}
