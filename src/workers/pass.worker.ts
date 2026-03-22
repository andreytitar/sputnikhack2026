import { findPassesNearPoint } from '../orbit/passes';
import type { PassWindow } from '../orbit/passes';

export interface FindPassesPayload {
  type: 'find_passes';
  requestId: number;
  lat: number;
  lon: number;
  t0Ms: number;
  t1Ms: number;
  stepMs: number;
  maxAngleDeg: number;
  entries: { noradId: number; name: string; line1: string; line2: string }[];
}

export type PassWorkerIn = FindPassesPayload;

export interface FindPassesResultMsg {
  type: 'find_passes_result';
  requestId: number;
  results: PassWindow[];
}

self.onmessage = (ev: MessageEvent<PassWorkerIn>) => {
  const msg = ev.data;
  if (msg.type === 'find_passes') {
    const results = findPassesNearPoint(
      msg.entries,
      msg.lat,
      msg.lon,
      msg.t0Ms,
      msg.t1Ms,
      msg.stepMs,
      msg.maxAngleDeg,
    );
    const out: FindPassesResultMsg = {
      type: 'find_passes_result',
      requestId: msg.requestId,
      results,
    };
    self.postMessage(out);
  }
};
