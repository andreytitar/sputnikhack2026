import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { memo, useEffect, useState } from 'react';
import { findPassesNearPointWorker } from '../../workers/passWorkerClient';
import { getSatInfo, type SatInfo } from '../../orbit/satInfo';
import type { TleEntry } from '../../orbit/types';
import { useAppStore } from '../../store/useAppStore';

dayjs.extend(utc);

interface Props {
  entry: TleEntry;
  onClose: () => void;
}

export const SatCard = memo(function SatCard({ entry, onClose }: Props) {
  const simPassBucket = useAppStore((s) => Math.floor(s.simTimeMs / 180_000));
  const pos = useAppStore((s) => s.satPositions[entry.noradId]);
  const pickLat = useAppStore((s) => s.pickLat);
  const pickLon = useAppStore((s) => s.pickLon);
  const passNearPointAngleDeg = useAppStore((s) => s.passNearPointAngleDeg);

  const [info, setInfo] = useState<SatInfo | null>(null);
  const [nextPass, setNextPass] = useState<{ timeMs: number; angleDeg: number } | null>(null);

  useEffect(() => {
    const i = getSatInfo(entry.noradId, entry.name, entry.line1, entry.line2);
    setInfo(i);
  }, [entry]);

  useEffect(() => {
    if (pickLat == null || pickLon == null) {
      setNextPass(null);
      return;
    }
    const simTimeMs = useAppStore.getState().simTimeMs;
    const t0 = simTimeMs;
    const t1 = simTimeMs + 24 * 3600 * 1000;
    let cancelled = false;
    findPassesNearPointWorker([entry], pickLat, pickLon, t0, t1, 60_000, passNearPointAngleDeg)
      .then((passes) => {
        if (cancelled) return;
        if (passes.length > 0) {
          setNextPass({ timeMs: passes[0].closestTimeMs, angleDeg: passes[0].minAngleDeg });
        } else {
          setNextPass(null);
        }
      })
      .catch(() => {
        if (!cancelled) setNextPass(null);
      });
    return () => {
      cancelled = true;
    };
  }, [entry, pickLat, pickLon, simPassBucket, passNearPointAngleDeg]);

  if (!info) return null;

  return (
    <div className="sat-card">
      <button type="button" className="sat-card-close" onClick={onClose}>
        ×
      </button>
      <h3>{info.name}</h3>
      <table className="sat-card-table">
        <tbody>
          <tr>
            <td>NORAD ID</td>
            <td>{info.noradId}</td>
          </tr>
          <tr>
            <td>INTLDES</td>
            <td>{info.intldes || '—'}</td>
          </tr>
          <tr>
            <td>Страна/оператор</td>
            <td>{info.country}</td>
          </tr>
          <tr>
            <td>Тип орбиты</td>
            <td>{info.regimeLabel}</td>
          </tr>
          <tr>
            <td>Высота (ср.)</td>
            <td>{info.avgAltKm.toFixed(0)} км</td>
          </tr>
          <tr>
            <td>Период</td>
            <td>{info.periodMin.toFixed(1)} мин</td>
          </tr>
          <tr>
            <td>Эксцентриситет</td>
            <td>{info.eccentricity.toFixed(4)}</td>
          </tr>
          <tr>
            <td>Наклонение</td>
            <td>{info.inclination.toFixed(2)}°</td>
          </tr>
          {pos && (
            <>
              <tr>
                <td>Широта</td>
                <td>{pos.lat.toFixed(4)}°</td>
              </tr>
              <tr>
                <td>Долгота</td>
                <td>{pos.lon.toFixed(4)}°</td>
              </tr>
              <tr>
                <td>Текущая высота</td>
                <td>{pos.altKm.toFixed(0)} км</td>
              </tr>
            </>
          )}
          {pickLat != null && pickLon != null ? (
            nextPass ? (
              <tr>
                <td>Ближ. пролёт над точкой</td>
                <td>
                  {dayjs.utc(nextPass.timeMs).format('MM-DD HH:mm')} (Δ {nextPass.angleDeg.toFixed(1)}°)
                </td>
              </tr>
            ) : (
              <tr>
                <td>Ближ. пролёт над точкой</td>
                <td style={{ color: 'var(--text-muted)' }}>Не найден (24 ч)</td>
              </tr>
            )
          ) : (
            <tr>
              <td>Ближ. пролёт над точкой</td>
              <td style={{ color: 'var(--text-muted)' }}>Кликните по глобусу</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
});
