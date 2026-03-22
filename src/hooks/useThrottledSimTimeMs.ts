import { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore';

export function useThrottledSimTimeMs(intervalMs: number): number {
  const [t, setT] = useState(() => useAppStore.getState().simTimeMs);

  useEffect(() => {
    setT(useAppStore.getState().simTimeMs);
    const id = window.setInterval(() => {
      setT(useAppStore.getState().simTimeMs);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return t;
}
