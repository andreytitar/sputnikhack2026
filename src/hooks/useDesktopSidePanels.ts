import { useSyncExternalStore } from 'react';

const QUERY = '(min-width: 961px)';

function subscribe(onChange: () => void): () => void {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

function getSnapshot(): boolean {
  return window.matchMedia(QUERY).matches;
}

export function useDesktopSidePanels(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => true);
}
