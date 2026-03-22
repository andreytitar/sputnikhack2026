import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { CapabilityCategory } from '../orbit/capabilityHeuristics';
import type { OrbitRegime } from '../orbit/orbitRegime';
import type { SatAltitudeDisplayMode } from '../orbit/altitudeVisual';
import type { OrbitPathMode } from '../orbit/orbitPath';
import { clampPassNearPointAngleDeg, PASS_NEAR_POINT_DEFAULT_ANGLE_DEG } from '../orbit/passes';
import {
  clampMaxRenderedSatellites,
  DEFAULT_MAX_RENDERED_SATELLITES,
} from '../orbit/sceneLimits';
import type { TleEntry } from '../orbit/types';
import { clampLeftPanelWidth, DEFAULT_SIDE_PANEL_WIDTH_PX } from '../layout/sidePanelWidths';
import {
  clampFootprintWorkElevationDeg,
  FOOTPRINT_WORK_ELEVATION_DEFAULT,
} from '../orbit/footprintElevation';
import { fetchTleText } from '../orbit/catalogs';
import { computeEffectiveActiveIds, isSatelliteLaunchedAtSimTimeMs } from '../orbit/satInfo';
import { parseTleCatalog } from '../orbit/tle';
import { sanitizeTleCatalog } from '../orbit/tleSanitize';

const MS_DAY = 86_400_000;

function initialTimelineWindow(): { start: number; end: number } {
  const now = Date.now();
  return { start: now - 14 * MS_DAY, end: now + 3 * MS_DAY };
}

function setsEqual(a: Set<number>, b: Set<number>): boolean {
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

export type OrbitRegimeFilter = 'all' | OrbitRegime;
export type CapabilityFilter = 'all' | CapabilityCategory;

export type SatelliteListSortMode = 'catalog' | 'name' | 'norad' | 'country' | 'launchYear' | 'altKm';

export type ColorScheme = 'altitude' | 'regime' | 'capability' | 'country';

export interface AppState {
  simTimeMs: number;
  speed: number;
  playing: boolean;
  catalogUrl: string;
  tleList: TleEntry[];
  loadError: string | null;
  loading: boolean;
  /** Выбранные пользователем NORAD (намерение); не сбрасываются при смене даты симуляции. */
  activeIds: Set<number>;
  /** activeIds ∩ уже запущенные на дату симуляции — для карты, воркеров и легенды. */
  effectiveActiveIds: Set<number>;
  search: string;
  orbitRegimeFilter: OrbitRegimeFilter;
  capabilityFilter: CapabilityFilter;
  noradCapabilityOverrides: Record<number, CapabilityCategory>;
  pickLat: number | null;
  pickLon: number | null;
  selectedSatId: number | null;
  countryFilter: string;
  satPositions: Record<number, { lat: number; lon: number; altKm: number }>;
  showOrbits: boolean;
  orbitPathMode: OrbitPathMode;
  showFootprint: boolean;
  showConstellationCoverage: boolean;
  footprintWorkElevationDeg: number;
  showSatelliteBeamFootprint: boolean;
  showGeoBeamFootprintDemo: boolean;
  sceneMode: '3D' | '2D';
  colorScheme: ColorScheme;
  satAltitudeDisplayMode: SatAltitudeDisplayMode;
  satPointPixelScale: number;
  maxRenderedSatellites: number;
  listSortMode: SatelliteListSortMode;
  altFilterMinKm: number | null;
  altFilterMaxKm: number | null;
  launchYearMin: number | null;
  launchYearMax: number | null;
  customColorOverrides: Record<string, string>;
  setCustomColor: (key: string, color: string) => void;
  resetCustomColors: () => void;
  passNearPointAngleDeg: number;
  focusLeftCatalogNonce: number;
  leftPanelWidthPx: number;
  timelineCollapsed: boolean;
  /** Границы ползунка времени (UTC ms). */
  timelineWindowStartMs: number;
  timelineWindowEndMs: number;
  setSatPositions: (p: Record<number, { lat: number; lon: number; altKm: number }>) => void;
  setSceneMode: (m: '3D' | '2D') => void;
  setColorScheme: (s: ColorScheme) => void;
  setShowOrbits: (v: boolean) => void;
  setOrbitPathMode: (m: OrbitPathMode) => void;
  setShowFootprint: (v: boolean) => void;
  setShowConstellationCoverage: (v: boolean) => void;
  setFootprintWorkElevationDeg: (v: number) => void;
  setShowSatelliteBeamFootprint: (v: boolean) => void;
  setShowGeoBeamFootprintDemo: (v: boolean) => void;
  setSimTimeMs: (t: number) => void;
  setSpeed: (s: number) => void;
  setPlaying: (p: boolean) => void;
  setCatalogUrl: (u: string) => void;
  setTleList: (list: TleEntry[]) => void;
  setLoadState: (loading: boolean, err: string | null) => void;
  toggleId: (id: number) => void;
  selectAllVisible: (ids: number[]) => void;
  clearSelection: () => void;
  setSearch: (s: string) => void;
  setPick: (lat: number | null, lon: number | null) => void;
  setSelectedSatId: (id: number | null) => void;
  setCountryFilter: (c: string) => void;
  setOrbitRegimeFilter: (f: OrbitRegimeFilter) => void;
  setCapabilityFilter: (f: CapabilityFilter) => void;
  setNoradCapabilityOverrides: (m: Record<number, CapabilityCategory>) => void;
  setSatAltitudeDisplayMode: (m: SatAltitudeDisplayMode) => void;
  setSatPointPixelScale: (v: number) => void;
  setMaxRenderedSatellites: (n: number) => void;
  setListSortMode: (m: SatelliteListSortMode) => void;
  setAltFilterMinKm: (v: number | null) => void;
  setAltFilterMaxKm: (v: number | null) => void;
  setLaunchYearMin: (v: number | null) => void;
  setLaunchYearMax: (v: number | null) => void;
  setPassNearPointAngleDeg: (v: number) => void;
  requestFocusLeftCatalog: () => void;
  setLeftPanelWidthPx: (w: number) => void;
  setTimelineCollapsed: (v: boolean) => void;
  setTimelineWindow: (startMs: number, endMs: number) => void;
  /** Окно: 14 сут назад от календарного «сейчас», 3 сут вперёд; время симуляции = now. */
  resetTimelineWindowToCalendarNow: () => void;
  /** Центрировать окно вокруг текущего simTimeMs (±8 сут). */
  centerTimelineWindowOnSim: () => void;
}

export const useAppStore = create<AppState>()(
  subscribeWithSelector((set, get) => {
  const tw0 = initialTimelineWindow();
  return {
  simTimeMs: Date.now(),
  speed: 600,
  playing: false,
  catalogUrl: '/tle/starlink.txt',
  tleList: [],
  loadError: null,
  loading: false,
  activeIds: new Set(),
  effectiveActiveIds: new Set(),
  search: '',
  orbitRegimeFilter: 'all',
  capabilityFilter: 'all',
  noradCapabilityOverrides: {},
  pickLat: null,
  pickLon: null,
  selectedSatId: null,
  countryFilter: 'all',
  satPositions: {},
  showOrbits: true,
  orbitPathMode: 'frozen',
  showFootprint: true,
  showConstellationCoverage: false,
  footprintWorkElevationDeg: FOOTPRINT_WORK_ELEVATION_DEFAULT,
  showSatelliteBeamFootprint: false,
  showGeoBeamFootprintDemo: false,
  sceneMode: '3D',
  colorScheme: 'regime',
  satAltitudeDisplayMode: 'standard',
  satPointPixelScale: 1,
  maxRenderedSatellites: DEFAULT_MAX_RENDERED_SATELLITES,
  listSortMode: 'catalog',
  altFilterMinKm: null,
  altFilterMaxKm: null,
  launchYearMin: null,
  launchYearMax: null,
  customColorOverrides: {},
  setCustomColor: (key, color) =>
    set((s) => ({ customColorOverrides: { ...s.customColorOverrides, [key]: color } })),
  resetCustomColors: () => set({ customColorOverrides: {} }),
  passNearPointAngleDeg: PASS_NEAR_POINT_DEFAULT_ANGLE_DEG,
  focusLeftCatalogNonce: 0,
  leftPanelWidthPx: DEFAULT_SIDE_PANEL_WIDTH_PX,
  timelineCollapsed: false,
  timelineWindowStartMs: tw0.start,
  timelineWindowEndMs: tw0.end,
  setSatPositions: (p) => set({ satPositions: p }),
  setSceneMode: (m) => set({ sceneMode: m }),
  setColorScheme: (s) => set({ colorScheme: s }),
  setShowOrbits: (v) => set({ showOrbits: v }),
  setOrbitPathMode: (m) => set({ orbitPathMode: m }),
  setShowFootprint: (v) => set({ showFootprint: v }),
  setShowConstellationCoverage: (v) => set({ showConstellationCoverage: v }),
  setFootprintWorkElevationDeg: (v) => set({ footprintWorkElevationDeg: clampFootprintWorkElevationDeg(v) }),
  setShowSatelliteBeamFootprint: (v) => set({ showSatelliteBeamFootprint: v }),
  setShowGeoBeamFootprintDemo: (v) => set({ showGeoBeamFootprintDemo: v }),
  setSimTimeMs: (t) => set({ simTimeMs: t }),
  setSpeed: (s) =>
    set({
      speed: Math.max(-86_400, Math.min(86_400, Math.round(Number(s)))),
    }),
  setPlaying: (p) => set({ playing: p }),
  setCatalogUrl: (u) => set({ catalogUrl: u }),
  setTleList: (list) => set({ tleList: list }),
  setLoadState: (loading, err) => set({ loading, loadError: err }),
  toggleId: (id) => {
    const st = get();
    const cur = new Set(st.activeIds);
    if (cur.has(id)) {
      cur.delete(id);
      set({ activeIds: cur });
      return;
    }
    const entry = st.tleList.find((e) => e.noradId === id);
    if (entry && !isSatelliteLaunchedAtSimTimeMs(entry.line1, st.simTimeMs)) {
      return;
    }
    cur.add(id);
    set({ activeIds: cur });
  },
  selectAllVisible: (ids) => set({ activeIds: new Set(ids) }),
  clearSelection: () => set({ activeIds: new Set() }),
  setSearch: (s) => set({ search: s }),
  setPick: (lat, lon) => set({ pickLat: lat, pickLon: lon }),
  setSelectedSatId: (id) => set({ selectedSatId: id }),
  setCountryFilter: (c) => set({ countryFilter: c }),
  setOrbitRegimeFilter: (f) => set({ orbitRegimeFilter: f }),
  setCapabilityFilter: (f) => set({ capabilityFilter: f }),
  setNoradCapabilityOverrides: (m) => set({ noradCapabilityOverrides: m }),
  setSatAltitudeDisplayMode: (m) => set({ satAltitudeDisplayMode: m }),
  setSatPointPixelScale: (v) =>
    set({ satPointPixelScale: Math.max(0.5, Math.min(5, Number(v) || 1)) }),
  setMaxRenderedSatellites: (n) => set({ maxRenderedSatellites: clampMaxRenderedSatellites(n) }),
  setListSortMode: (m) => set({ listSortMode: m }),
  setAltFilterMinKm: (v) => set({ altFilterMinKm: v }),
  setAltFilterMaxKm: (v) => set({ altFilterMaxKm: v }),
  setLaunchYearMin: (v) =>
    set({
      launchYearMin:
        v == null || typeof v !== 'number' || !Number.isFinite(v) ? null : Math.round(v),
    }),
  setLaunchYearMax: (v) =>
    set({
      launchYearMax:
        v == null || typeof v !== 'number' || !Number.isFinite(v) ? null : Math.round(v),
    }),
  setPassNearPointAngleDeg: (v) => set({ passNearPointAngleDeg: clampPassNearPointAngleDeg(v) }),
  requestFocusLeftCatalog: () =>
    set((s) => ({ focusLeftCatalogNonce: s.focusLeftCatalogNonce + 1 })),
  setLeftPanelWidthPx: (w) => {
    if (typeof window === 'undefined') return;
    set({
      leftPanelWidthPx: clampLeftPanelWidth(w, window.innerWidth),
    });
  },
  setTimelineCollapsed: (v) => set({ timelineCollapsed: v }),
  setTimelineWindow: (startMs, endMs) => {
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs - startMs < 60_000) return;
    set({ timelineWindowStartMs: startMs, timelineWindowEndMs: endMs });
  },
  resetTimelineWindowToCalendarNow: () => {
    const now = Date.now();
    set({
      timelineWindowStartMs: now - 14 * MS_DAY,
      timelineWindowEndMs: now + 3 * MS_DAY,
      simTimeMs: now,
      playing: false,
    });
  },
  centerTimelineWindowOnSim: () => {
    const { simTimeMs } = get();
    const half = 8 * MS_DAY;
    set({
      timelineWindowStartMs: simTimeMs - half,
      timelineWindowEndMs: simTimeMs + half,
    });
  },
};
}),
);

function syncEffectiveActiveIdsFromState(): void {
  const st = useAppStore.getState();
  const next = computeEffectiveActiveIds(st.activeIds, st.tleList, st.simTimeMs);
  let sel = st.selectedSatId;
  if (sel != null && !next.has(sel)) sel = null;
  const patch: Partial<AppState> = {};
  if (!setsEqual(next, st.effectiveActiveIds)) patch.effectiveActiveIds = next;
  if (sel !== st.selectedSatId) patch.selectedSatId = sel;
  if (Object.keys(patch).length > 0) useAppStore.setState(patch);
}

useAppStore.setState((s) => ({
  effectiveActiveIds: computeEffectiveActiveIds(s.activeIds, s.tleList, s.simTimeMs),
}));

useAppStore.subscribe(
  (s) => [s.activeIds, s.tleList, s.simTimeMs] as const,
  () => {
    syncEffectiveActiveIdsFromState();
  },
  {
    equalityFn: (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2],
  },
);

export async function loadCatalogFromUrl(url?: string): Promise<void> {
  const s = useAppStore.getState();
  const target = url ?? s.catalogUrl;
  if (url && url !== s.catalogUrl) s.setCatalogUrl(url);
  s.setLoadState(true, null);
  try {
    const { text } = await fetchTleText(target);
    const parsed = parseTleCatalog(text);
    const all = sanitizeTleCatalog(parsed);
    if (all.length === 0) {
      s.setLoadState(false, 'Не удалось разобрать TLE (пустой или неподдерживаемый формат).');
      s.setTleList([]);
      return;
    }
    s.setTleList(all);
    s.selectAllVisible(all.map((x) => x.noradId));
    s.setLoadState(false, null);
  } catch (e) {
    s.setLoadState(false, e instanceof Error ? e.message : String(e));
    s.setTleList([]);
  }
}
