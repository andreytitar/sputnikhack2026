import { lazy, Suspense, useEffect, useMemo } from 'react';
import { PassNotification } from '@/features/overlays/PassNotification';
import { SatCard } from '@/features/overlays/SatCard';
import { SidePanel } from '@/features/side-panel/SidePanel';
import { Timeline } from '@/features/timeline/Timeline';
import { usePropagation } from '@/hooks/usePropagation';
import { useAppStore } from '@/store/useAppStore';

const CesiumGlobe = lazy(async () => {
  const m = await import('@/features/globe/CesiumGlobe');
  return { default: m.CesiumGlobe };
});

export function OrbitShell() {
  usePropagation();

  useEffect(() => {
    const onResize = () => {
      const st = useAppStore.getState();
      st.setLeftPanelWidthPx(st.leftPanelWidthPx);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const selectedSatId = useAppStore((s) => s.selectedSatId);
  const setSelectedSatId = useAppStore((s) => s.setSelectedSatId);
  const tleList = useAppStore((s) => s.tleList);

  const selectedEntry = useMemo(
    () => (selectedSatId == null ? null : (tleList.find((t) => t.noradId === selectedSatId) ?? null)),
    [tleList, selectedSatId],
  );

  return (
    <div className="app-root">
      <SidePanel />
      <div className="globe-col">
        <div className="globe-wrap">
          <Suspense fallback={<div className="globe-skeleton" aria-hidden />}>
            <CesiumGlobe />
          </Suspense>
          {selectedEntry && <SatCard entry={selectedEntry} onClose={() => setSelectedSatId(null)} />}
        </div>
        <Timeline />
      </div>
      <PassNotification />
    </div>
  );
}
