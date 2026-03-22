import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { useEffect, useState } from 'react';
import { useThrottledSimTimeMs } from '../../hooks/useThrottledSimTimeMs';
import { findPassesNearPointWorker } from '../../workers/passWorkerClient';
import { useAppStore } from '../../store/useAppStore';

dayjs.extend(utc);

interface Notification {
  id: string;
  satName: string;
  timeMs: number;
  angleDeg: number;
}

export function PassNotification() {
  const tleList = useAppStore((s) => s.tleList);
  const selectedSatId = useAppStore((s) => s.selectedSatId);
  const pickLat = useAppStore((s) => s.pickLat);
  const pickLon = useAppStore((s) => s.pickLon);
  const passNearPointAngleDeg = useAppStore((s) => s.passNearPointAngleDeg);
  const simUiMs = useThrottledSimTimeMs(5_000);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setTick((x) => x + 1);
  }, [selectedSatId, pickLat, pickLon, passNearPointAngleDeg]);

  useEffect(() => {
    if (selectedSatId == null || pickLat == null || pickLon == null) {
      return;
    }

    const id = window.setInterval(() => {
      setTick((x) => x + 1);
    }, 45_000);

    return () => window.clearInterval(id);
  }, [selectedSatId, pickLat, pickLon, passNearPointAngleDeg]);

  useEffect(() => {
    if (selectedSatId == null || pickLat == null || pickLon == null) {
      return;
    }

    const simTimeMs = useAppStore.getState().simTimeMs;
    const entry = tleList.find((t) => t.noradId === selectedSatId);
    if (!entry) return;

    const t0 = simTimeMs;
    const t1 = simTimeMs + 60 * 60 * 1000;
    let cancelled = false;
    const notifyWithinDeg = Math.max(5, passNearPointAngleDeg * 0.55);
    findPassesNearPointWorker([entry], pickLat, pickLon, t0, t1, 30_000, passNearPointAngleDeg)
      .then((passes) => {
        if (cancelled) return;
        if (passes.length > 0 && passes[0].minAngleDeg < notifyWithinDeg) {
          const pass = passes[0];
          const diffMin = Math.round((pass.closestTimeMs - simTimeMs) / 60_000);
          if (diffMin > 0 && diffMin <= 10) {
            const nid = `${pass.noradId}-${pass.closestTimeMs}`;
            setNotifications((prev) => {
              if (prev.some((n) => n.id === nid)) return prev;
              return [
                ...prev,
                {
                  id: nid,
                  satName: pass.name,
                  timeMs: pass.closestTimeMs,
                  angleDeg: pass.minAngleDeg,
                },
              ];
            });
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedSatId, pickLat, pickLon, tleList, tick, passNearPointAngleDeg]);

  useEffect(() => {
    if (notifications.length === 0) return;
    const timer = setTimeout(() => {
      setNotifications((prev) => prev.slice(1));
    }, 8000);
    return () => clearTimeout(timer);
  }, [notifications]);

  if (notifications.length === 0) return null;

  const n = notifications[0];
  const diffMin = Math.round((n.timeMs - simUiMs) / 60_000);

  return (
    <div className="notification">
      <div className="notification-title">Приближается пролёт</div>
      <div className="notification-body">
        {n.satName} пройдёт над точкой через ~{diffMin} мин (Δ {n.angleDeg.toFixed(1)}°)
        <br />
        <small>{dayjs.utc(n.timeMs).format('HH:mm:ss')} UTC</small>
      </div>
    </div>
  );
}
