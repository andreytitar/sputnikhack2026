import { useEffect, useRef } from 'react';
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import {
  GEO_BEAM_SIGNAL_LEVELS,
  GEO_DEMO_BEAM_AZIMUTHS_DEG,
  computeBeamFootprintRing,
} from '../../orbit/beamFootprint';
import { computeFootprint } from '../../orbit/footprint';
import { CAPABILITY_COLORS } from '../../orbit/capabilityHeuristics';
import {
  ALTITUDE_BAND_COLORS,
  getAltitudeColorBand,
  getMeanAltitudeKmFromTle,
} from '../../orbit/altitudeColor';
import { operatorCountryColorCss } from '../../orbit/countryColor';
import { ORBIT_REGIME_COLORS, orbitRegimeFromTle } from '../../orbit/orbitRegime';
import { buildSatellitePaintCache, type SatellitePaintSnap } from '../../orbit/satellitePaintCache';
import { getOperatorOrCountry } from '../../orbit/satInfo';
import { altitudePixelExtra, displayHeightMeters, type SatAltitudeDisplayMode } from '../../orbit/altitudeVisual';
import { computeOrbitPath, orbitalPeriodMs, type OrbitPathMode } from '../../orbit/orbitPath';
import { splitOrbitSamplesByChordGap } from '../../orbit/orbitPolylineSegments';
import {
  MAX_COVERAGE_FOOTPRINTS,
  ORBIT_REBUILD_MIN_WALL_MS_WHILE_PLAYING,
  ORBIT_SAMPLES_PAUSED,
  ORBIT_SAMPLES_WHILE_PLAYING,
} from '../../orbit/sceneLimits';
import { propagateGeodetic } from '../../orbit/engine';
import { passNearPointSurfaceRadiusMeters } from '../../orbit/passes';
import { noradIdsForPointRender } from '../../orbit/renderedSatIds';
import type { OrbitSample, TleEntry } from '../../orbit/types';
import { resolveColor } from '../overlays/Legend';
import { shallow } from 'zustand/shallow';
import { useAppStore, type AppState } from '../../store/useAppStore';
import { createProceduralStarSkyBoxSources } from './starSkyBox';

const EARTH_MEAN_RADIUS_M_FOR_CIRCLE = 6371008.8;

function geodesicCircleDegrees(
  centerLonDeg: number,
  centerLatDeg: number,
  radiusMeters: number,
  segments: number,
): { lon: number; lat: number }[] {
  const δ = radiusMeters / EARTH_MEAN_RADIUS_M_FOR_CIRCLE;
  const lat1 = (centerLatDeg * Math.PI) / 180;
  const lon1 = (centerLonDeg * Math.PI) / 180;
  const pts: { lon: number; lat: number }[] = [];
  for (let i = 0; i <= segments; i++) {
    const θ = (i / segments) * Cesium.Math.TWO_PI;
    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(δ) + Math.cos(lat1) * Math.sin(δ) * Math.cos(θ),
    );
    const lon2 =
      lon1 +
      Math.atan2(
        Math.sin(θ) * Math.sin(δ) * Math.cos(lat1),
        Math.cos(δ) - Math.sin(lat1) * Math.sin(lat2),
      );
    pts.push({ lat: (lat2 * 180) / Math.PI, lon: (lon2 * 180) / Math.PI });
  }
  return pts;
}

function resolvePositionForFootprint(
  noradId: number,
  satPositions: Record<number, { lat: number; lon: number; altKm: number }>,
  playing: boolean,
  simTimeMs: number,
  tleList: TleEntry[],
): { lat: number; lon: number; altKm: number } | undefined {
  const entry = tleList.find((e) => e.noradId === noradId);
  if (playing && entry) {
    const r = propagateGeodetic(entry.line1, entry.line2, simTimeMs);
    if (r.ok) return { lat: r.geo.lat, lon: r.geo.lon, altKm: r.geo.altKm };
    return undefined;
  }
  const fromWorker = satPositions[noradId];
  if (fromWorker) return fromWorker;
  if (entry) {
    const r = propagateGeodetic(entry.line1, entry.line2, simTimeMs);
    if (r.ok) return { lat: r.geo.lat, lon: r.geo.lon, altKm: r.geo.altKm };
  }
  return undefined;
}

const POINT_SIZE_BASE = 1.5;
const SELECTED_POINT_SIZE = 6;
const NEAR_SCALAR_SELECTED = new Cesium.NearFarScalar(1e6, 1.2, 8e7, 0.4);
const NEAR_SCALAR_BY_ALTITUDE = new Cesium.NearFarScalar(8e5, 1.6, 4.5e7, 0.75);
const ORBIT_COLOR = Cesium.Color.fromCssColorString('#d4d4d8').withAlpha(0.88);
/** Подспутниковый след за период: координаты на вращающейся Земле (ITRF), не путать с кольцом орбиты. */
const GROUND_TRACK_COLOR = Cesium.Color.fromCssColorString('#fb923c').withAlpha(0.9);
/** Для ГСО: направление «куда уезжает поверхность» за пару часов (сидерический оборот). */
const GEO_SPIN_REF_COLOR = Cesium.Color.fromCssColorString('#38bdf8').withAlpha(0.88);
const GROUND_TRACK_ABOVE_ELLIPSOID_M = 4_200;
const GEO_SPIN_REF_DURATION_MS = 2 * 3600 * 1000;
const MIN_ZOOM_M = 120_000;
const MAX_ZOOM_M = 220_000_000;
const MAX_ZOOM_2D_M = 180_000_000;
const MAX_ORBIT_POLYLINE_CHORD_M = 10_000_000;

function applyCameraControls(viewer: Cesium.Viewer, sceneMode: '3D' | '2D'): void {
  const ctrl = viewer.scene.screenSpaceCameraController;
  ctrl.inertiaSpin = 0.3;
  ctrl.inertiaTranslate = sceneMode === '2D' ? 0.28 : 0;
  ctrl.inertiaZoom = 0.5;
  ctrl.enableRotate = true;
  ctrl.rotateEventTypes = Cesium.CameraEventType.LEFT_DRAG;
  ctrl.enableTranslate = true;
  ctrl.enableTilt = false;
  ctrl.enableLook = false;
  ctrl.enableZoom = true;
  ctrl.zoomEventTypes = [Cesium.CameraEventType.WHEEL, Cesium.CameraEventType.PINCH];
  ctrl.minimumZoomDistance = MIN_ZOOM_M;
  ctrl.maximumZoomDistance = sceneMode === '2D' ? MAX_ZOOM_2D_M : MAX_ZOOM_M;
}

function applyGlobeVisualForSceneMode(viewer: Cesium.Viewer, sceneMode: '3D' | '2D'): void {
  const g = viewer.scene.globe;
  if (sceneMode === '2D') {
    g.enableLighting = false;
    g.showGroundAtmosphere = false;
    if (viewer.scene.skyAtmosphere) {
      viewer.scene.skyAtmosphere.show = false;
    }
  } else {
    g.enableLighting = true;
    g.showGroundAtmosphere = true;
    if (viewer.scene.skyAtmosphere) {
      viewer.scene.skyAtmosphere.show = true;
    }
  }
  viewer.scene.requestRender();
}

function orthographicFrustumPlanes(
  frustum: Cesium.Camera['frustum'],
): { left: number; right: number; top: number; bottom: number } | undefined {
  const f = frustum as {
    left?: number;
    right?: number;
    top?: number;
    bottom?: number;
    width?: number;
    aspectRatio?: number;
  };
  if (
    f.left != null &&
    f.right != null &&
    f.top != null &&
    f.bottom != null
  ) {
    return { left: f.left, right: f.right, top: f.top, bottom: f.bottom };
  }
  if (f.width != null && f.aspectRatio != null && f.aspectRatio > 0) {
    const halfW = f.width * 0.5;
    const halfH = (f.width / f.aspectRatio) * 0.5;
    return { left: -halfW, right: halfW, top: halfH, bottom: -halfH };
  }
  return undefined;
}

const SCENE2D_CAMERA_MAX_ABS_LATITUDE_RAD = Cesium.Math.toRadians(60);

function clampScene2DCameraVerticalIn2D(scene: Cesium.Scene): void {
  if (scene.mode !== Cesium.SceneMode.SCENE2D) return;

  const planes = orthographicFrustumPlanes(scene.camera.frustum);
  if (!planes) return;

  const maxCorner = scene.mapProjection.project(
    new Cesium.Cartographic(Math.PI, SCENE2D_CAMERA_MAX_ABS_LATITUDE_RAD),
  );

  const minY = -maxCorner.y - planes.bottom;
  const maxY = maxCorner.y - planes.top;

  if (!Number.isFinite(minY) || !Number.isFinite(maxY)) return;

  const cam = scene.camera;

  if (minY > maxY) {
    cam.zoomIn(1.04);
    if (cam.position.y !== 0) {
      cam.position.y = 0;
    }
    scene.requestRender();
    return;
  }

  const ny = Cesium.Math.clamp(cam.position.y, minY, maxY);
  if (ny !== cam.position.y) {
    cam.position.y = ny;
    scene.requestRender();
  }
}

function getSatColor(
  entry: TleEntry | undefined,
  colorScheme: string,
  isSelected: boolean,
  customColorOverrides: Record<string, string>,
  paintCache: Map<number, SatellitePaintSnap>,
): Cesium.Color {
  if (isSelected) return Cesium.Color.WHITE;
  if (!entry) return Cesium.Color.ORANGE;

  const snap = paintCache.get(entry.noradId);

  if (colorScheme === 'altitude') {
    if (snap) {
      return Cesium.Color.fromCssColorString(
        resolveColor(`alt-${snap.altBand}`, ALTITUDE_BAND_COLORS[snap.altBand], customColorOverrides),
      );
    }
    const altKm = getMeanAltitudeKmFromTle(entry.line1, entry.line2);
    const band = getAltitudeColorBand(altKm);
    return Cesium.Color.fromCssColorString(resolveColor(`alt-${band}`, ALTITUDE_BAND_COLORS[band], customColorOverrides));
  }
  if (colorScheme === 'regime') {
    if (snap) {
      return Cesium.Color.fromCssColorString(
        resolveColor(`reg-${snap.regime}`, ORBIT_REGIME_COLORS[snap.regime], customColorOverrides),
      );
    }
    const regime = orbitRegimeFromTle(entry.line1, entry.line2);
    return Cesium.Color.fromCssColorString(resolveColor(`reg-${regime}`, ORBIT_REGIME_COLORS[regime], customColorOverrides));
  }
  if (colorScheme === 'capability') {
    if (snap) {
      return Cesium.Color.fromCssColorString(
        resolveColor(`cap-${snap.capability}`, CAPABILITY_COLORS[snap.capability], customColorOverrides),
      );
    }
    return Cesium.Color.ORANGE;
  }
  if (colorScheme === 'country') {
    if (snap) {
      return Cesium.Color.fromCssColorString(snap.countryColorCss);
    }
    const label = getOperatorOrCountry(entry.name, entry.line1);
    return Cesium.Color.fromCssColorString(operatorCountryColorCss(label));
  }

  return Cesium.Color.ORANGE;
}

function activeIdsKey(ids: Set<number>): string {
  return [...ids].sort((a, b) => a - b).join(',');
}

function selectCesiumGlobeInputs(state: AppState) {
  return {
    tleList: state.tleList,
    satPositions: state.satPositions,
    simTimeMs: state.simTimeMs,
    pickLat: state.pickLat,
    pickLon: state.pickLon,
    sceneMode: state.sceneMode,
    activeIds: state.effectiveActiveIds,
    selectedSatId: state.selectedSatId,
    colorScheme: state.colorScheme,
    satAltitudeDisplayMode: state.satAltitudeDisplayMode,
    showFootprint: state.showFootprint,
    showConstellationCoverage: state.showConstellationCoverage,
    footprintWorkElevationDeg: state.footprintWorkElevationDeg,
    showSatelliteBeamFootprint: state.showSatelliteBeamFootprint,
    showGeoBeamFootprintDemo: state.showGeoBeamFootprintDemo,
    satPointPixelScale: state.satPointPixelScale,
    maxRenderedSatellites: state.maxRenderedSatellites,
    noradCapabilityOverrides: state.noradCapabilityOverrides,
    customColorOverrides: state.customColorOverrides,
    showOrbits: state.showOrbits,
    orbitPathMode: state.orbitPathMode,
    playing: state.playing,
    passNearPointAngleDeg: state.passNearPointAngleDeg,
  };
}

function syncPoints(
  points: Cesium.PointPrimitiveCollection,
  map: Map<number, Cesium.PointPrimitive>,
  idByPoint: Map<Cesium.PointPrimitive, number>,
  satPositions: Record<number, { lat: number; lon: number; altKm: number }>,
  activeIds: Set<number>,
  selectedSatId: number | null,
  tleList: TleEntry[],
  tleMap: Map<number, TleEntry>,
  colorScheme: string,
  paintCache: Map<number, SatellitePaintSnap>,
  altitudeMode: SatAltitudeDisplayMode,
  pointPixelScale: number,
  maxRenderedSatellites: number,
  customColorOverrides: Record<string, string>,
): void {
  const used = new Set<number>();

  if (activeIds.size === 0) {
    points.removeAll();
    map.clear();
    idByPoint.clear();
    return;
  }

  const toDraw = noradIdsForPointRender(activeIds, tleList, selectedSatId, maxRenderedSatellites);

  for (const id of toDraw) {
    const p = satPositions[id];
    if (!p) continue;
    used.add(id);
    const pos = Cesium.Cartesian3.fromDegrees(p.lon, p.lat, displayHeightMeters(p.altKm, altitudeMode));
    const isSelected = id === selectedSatId;
    const entry = tleMap.get(id);
    const color = getSatColor(entry, colorScheme, isSelected, customColorOverrides, paintCache);

    let pixelSize: number;
    let scaleByDistance: Cesium.NearFarScalar;
    if (isSelected) {
      pixelSize = SELECTED_POINT_SIZE;
      scaleByDistance = NEAR_SCALAR_SELECTED;
    } else {
      const altBoost = Math.min(5, Math.max(0, Math.log10(p.altKm + 80) - 1.45));
      const pxExtra = altitudePixelExtra(p.altKm);
      pixelSize = POINT_SIZE_BASE + pxExtra + altBoost;
      scaleByDistance = NEAR_SCALAR_BY_ALTITUDE;
    }
    pixelSize *= pointPixelScale;

    let pt = map.get(id);
    if (!pt) {
      pt = points.add({
        position: pos,
        color,
        pixelSize,
        outlineWidth: 0,
        scaleByDistance,
      });
      map.set(id, pt);
      idByPoint.set(pt, id);
    } else {
      pt.position = pos;
      pt.color = color;
      pt.pixelSize = pixelSize;
      if (pt.scaleByDistance !== scaleByDistance) {
        pt.scaleByDistance = scaleByDistance;
      }
    }
  }

  if (used.size === 0) {
    points.removeAll();
    map.clear();
    idByPoint.clear();
    return;
  }

  for (const [id, pt] of map) {
    if (!used.has(id)) {
      points.remove(pt);
      map.delete(id);
      idByPoint.delete(pt);
    }
  }
}

function removeFootprintEntity(
  viewer: Cesium.Viewer,
  entityRef: React.MutableRefObject<Cesium.Entity | null>,
): void {
  if (entityRef.current) {
    viewer.entities.remove(entityRef.current);
    entityRef.current = null;
  }
}

function createEarthPushpinCanvas(): HTMLCanvasElement {
  const scale = 2;
  const w = 56 * scale;
  const h = 76 * scale;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const cx = w / 2;
  const headR = 15 * scale;
  const headCY = h * 0.36;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 10 * scale;
  ctx.shadowOffsetX = 2 * scale;
  ctx.shadowOffsetY = 4 * scale;

  const needleTop = headCY + headR * 0.55;
  const needleBot = h - 1 * scale;
  const needleW = 5 * scale;
  ctx.beginPath();
  ctx.moveTo(cx, needleBot);
  ctx.lineTo(cx - needleW, needleTop);
  ctx.lineTo(cx + needleW, needleTop);
  ctx.closePath();
  const needleGrad = ctx.createLinearGradient(cx - needleW, needleTop, cx + needleW, needleBot);
  needleGrad.addColorStop(0, '#d4d4dc');
  needleGrad.addColorStop(0.45, '#a0a0ae');
  needleGrad.addColorStop(1, '#58585e');
  ctx.fillStyle = needleGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,10,10,0.5)';
  ctx.lineWidth = 1.2 * scale;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, headCY + headR * 0.15, headR * 1.12, headR * 0.55, 0, 0, Math.PI * 2);
  const baseGrad = ctx.createRadialGradient(cx, headCY, headR * 0.15, cx, headCY, headR * 1.15);
  baseGrad.addColorStop(0, '#f03040');
  baseGrad.addColorStop(0.6, '#cc1824');
  baseGrad.addColorStop(1, '#7a0e14');
  ctx.fillStyle = baseGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,10,15,0.6)';
  ctx.lineWidth = 1.4 * scale;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, headCY, headR, 0, Math.PI * 2);
  const sphereGrad = ctx.createRadialGradient(
    cx - headR * 0.3, headCY - headR * 0.35, headR * 0.1,
    cx, headCY, headR,
  );
  sphereGrad.addColorStop(0, '#ff5a64');
  sphereGrad.addColorStop(0.35, '#e8222e');
  sphereGrad.addColorStop(0.75, '#b81620');
  sphereGrad.addColorStop(1, '#6e0c12');
  ctx.fillStyle = sphereGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,10,15,0.55)';
  ctx.lineWidth = 1.2 * scale;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(cx - headR * 0.22, headCY - headR * 0.3, headR * 0.45, headR * 0.3, -0.35, 0, Math.PI * 2);
  const hlGrad = ctx.createRadialGradient(
    cx - headR * 0.25, headCY - headR * 0.35, 0,
    cx - headR * 0.22, headCY - headR * 0.3, headR * 0.45,
  );
  hlGrad.addColorStop(0, '#ffffff');
  hlGrad.addColorStop(0.7, 'rgba(255,255,255,0.3)');
  hlGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hlGrad;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(cx - headR * 0.28, headCY - headR * 0.38, headR * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.beginPath();
  ctx.ellipse(cx + headR * 0.15, headCY + headR * 0.6, headR * 0.4, headR * 0.12, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#ffaaaa';
  ctx.fill();
  ctx.restore();

  return canvas;
}

const FALLBACK_FOOTPRINT_HIERARCHY = new Cesium.PolygonHierarchy([
  Cesium.Cartesian3.fromDegrees(0, 0),
  Cesium.Cartesian3.fromDegrees(0, 0.02),
  Cesium.Cartesian3.fromDegrees(0.02, 0),
]);

const FOOTPRINT_POLYGON_HEIGHT_ABOVE_ELLIPSOID_M = 2_000;

const NADIR_MARKER_HEIGHT_ABOVE_ELLIPSOID_M = 2_800;

const FOOTPRINT_WORK_POLYGON_EXTRA_HEIGHT_M = 140;

const BEAM_POLYGON_BASE_EXTRA_M = 320;

const EARTH_PASS_ZONE_POLYGON_HEIGHT_M = FOOTPRINT_POLYGON_HEIGHT_ABOVE_ELLIPSOID_M + 180;

const EARTH_PICK_ENTITY_IDS = new Set(['orbit-monitor-earth-pick', 'orbit-monitor-earth-pick-zone']);

/** Повторный клик по глобусу почти в том же месте (если пикинг сущности не сработал). */
const EARTH_PICK_TOGGLE_CLEAR_SURFACE_METERS = 2_500;

function surfaceDistanceMeters(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const R = 6371008.8;
  const φ1 = (aLat * Math.PI) / 180;
  const φ2 = (bLat * Math.PI) / 180;
  const Δφ = ((bLat - aLat) * Math.PI) / 180;
  const Δλ = ((bLon - aLon) * Math.PI) / 180;
  const sinΔφ = Math.sin(Δφ / 2);
  const sinΔλ = Math.sin(Δλ / 2);
  const q = sinΔφ * sinΔφ + Math.cos(φ1) * Math.cos(φ2) * sinΔλ * sinΔλ;
  return R * 2 * Math.atan2(Math.sqrt(q), Math.sqrt(Math.max(0, 1 - q)));
}

function isPickedEarthPickVisual(picked: unknown): boolean {
  if (!picked || typeof picked !== 'object') return false;
  const id = (picked as { id?: unknown }).id;
  if (!id || typeof id !== 'object') return false;
  const entityId = (id as { id?: string }).id;
  return typeof entityId === 'string' && EARTH_PICK_ENTITY_IDS.has(entityId);
}

function syncEarthPickMarker(
  viewer: Cesium.Viewer,
  markerRef: React.MutableRefObject<Cesium.Entity | null>,
  zoneRef: React.MutableRefObject<Cesium.Entity | null>,
  pickLat: number | null,
  pickLon: number | null,
  passNearPointAngleDeg: number,
): void {
  if (markerRef.current) {
    viewer.entities.remove(markerRef.current);
    markerRef.current = null;
  }
  if (zoneRef.current) {
    viewer.entities.remove(zoneRef.current);
    zoneRef.current = null;
  }
  if (pickLat == null || pickLon == null) return;

  const groundPos = Cesium.Cartesian3.fromDegrees(pickLon, pickLat, 0);
  const pinCanvas = createEarthPushpinCanvas();

  markerRef.current = viewer.entities.add({
    id: 'orbit-monitor-earth-pick',
    name: 'Точка на Земле',
    position: groundPos,
    billboard: {
      image: pinCanvas,
      width: 38,
      height: 50,
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      color: Cesium.Color.WHITE,
    },
  });

  const zoneR = passNearPointSurfaceRadiusMeters(passNearPointAngleDeg);
  const zoneFill = Cesium.Color.fromCssColorString('#ef4444').withAlpha(0.35);
  const zoneOutline = Cesium.Color.fromCssColorString('#fecaca').withAlpha(0.9);
  const ring = geodesicCircleDegrees(pickLon, pickLat, zoneR, 96);
  const zoneHierarchy = new Cesium.PolygonHierarchy(
    ring.map((x) => Cesium.Cartesian3.fromDegrees(x.lon, x.lat)),
  );

  zoneRef.current = viewer.entities.add({
    id: 'orbit-monitor-earth-pick-zone',
    name: `Зона пролёта (±${passNearPointAngleDeg}°)`,
    polygon: {
      hierarchy: zoneHierarchy,
      height: EARTH_PASS_ZONE_POLYGON_HEIGHT_M,
      material: zoneFill,
      outline: true,
      outlineColor: zoneOutline,
      outlineWidth: 2,
    },
  });
  viewer.scene.requestRender();
}

type EntityUserData = { lastFp?: Cesium.PolygonHierarchy };

function entityUd(e: Cesium.Entity | null | undefined): EntityUserData {
  if (!e) return {};
  const x = e as unknown as { userData?: EntityUserData };
  if (!x.userData) x.userData = {};
  return x.userData;
}

function syncSelectedSatFootprints(
  viewer: Cesium.Viewer,
  geomRef: React.MutableRefObject<Cesium.Entity | null>,
  workRef: React.MutableRefObject<Cesium.Entity | null>,
  showFootprint: boolean,
  selectedSatId: number | null,
  _satPositions: Record<number, { lat: number; lon: number; altKm: number }>,
): void {
  if (!showFootprint || selectedSatId == null) {
    removeFootprintEntity(viewer, geomRef);
    removeFootprintEntity(viewer, workRef);
    return;
  }

  const geomHierarchyCallback = new Cesium.CallbackProperty(() => {
    const st = useAppStore.getState();
    if (!st.showFootprint || st.selectedSatId == null) {
      return FALLBACK_FOOTPRINT_HIERARCHY;
    }
    const p = resolvePositionForFootprint(
      st.selectedSatId,
      st.satPositions,
      st.playing,
      st.simTimeMs,
      st.tleList,
    );
    if (!p) {
      return entityUd(geomRef.current).lastFp ?? FALLBACK_FOOTPRINT_HIERARCHY;
    }
    const pts = computeFootprint(p.lat, p.lon, p.altKm, 0);
    if (pts.length < 3) {
      return entityUd(geomRef.current).lastFp ?? FALLBACK_FOOTPRINT_HIERARCHY;
    }
    const positions = pts.map((x) => Cesium.Cartesian3.fromDegrees(x.lon, x.lat));
    const hierarchy = new Cesium.PolygonHierarchy(positions);
    if (geomRef.current) {
      entityUd(geomRef.current).lastFp = hierarchy;
    }
    return hierarchy;
  }, false);

  const workHierarchyCallback = new Cesium.CallbackProperty(() => {
    const st = useAppStore.getState();
    if (!st.showFootprint || st.selectedSatId == null) {
      return FALLBACK_FOOTPRINT_HIERARCHY;
    }
    const p = resolvePositionForFootprint(
      st.selectedSatId,
      st.satPositions,
      st.playing,
      st.simTimeMs,
      st.tleList,
    );
    if (!p) {
      return entityUd(workRef.current).lastFp ?? FALLBACK_FOOTPRINT_HIERARCHY;
    }
    const elev = st.footprintWorkElevationDeg;
    const pts = computeFootprint(p.lat, p.lon, p.altKm, elev);
    if (pts.length < 3) {
      return entityUd(workRef.current).lastFp ?? FALLBACK_FOOTPRINT_HIERARCHY;
    }
    const positions = pts.map((x) => Cesium.Cartesian3.fromDegrees(x.lon, x.lat));
    const hierarchy = new Cesium.PolygonHierarchy(positions);
    if (workRef.current) {
      entityUd(workRef.current).lastFp = hierarchy;
    }
    return hierarchy;
  }, false);

  const workH =
    FOOTPRINT_POLYGON_HEIGHT_ABOVE_ELLIPSOID_M + FOOTPRINT_WORK_POLYGON_EXTRA_HEIGHT_M;

  if (!geomRef.current) {
    geomRef.current = viewer.entities.add({
      id: 'orbit-monitor-footprint-horizon',
      name: 'Радиовидимость: 0°',
      polygon: {
        hierarchy: geomHierarchyCallback as unknown as Cesium.Property,
        material: Cesium.Color.fromCssColorString('#38bdf8').withAlpha(0.14),
        outline: true,
        outlineColor: Cesium.Color.fromCssColorString('#7dd3fc').withAlpha(0.55),
        outlineWidth: 2,
        height: FOOTPRINT_POLYGON_HEIGHT_ABOVE_ELLIPSOID_M,
      },
    });
  } else {
    const poly = geomRef.current.polygon!;
    poly.hierarchy = geomHierarchyCallback as unknown as typeof poly.hierarchy;
    poly.height = new Cesium.ConstantProperty(FOOTPRINT_POLYGON_HEIGHT_ABOVE_ELLIPSOID_M);
    geomRef.current.show = true;
  }

  if (!workRef.current) {
    workRef.current = viewer.entities.add({
      id: 'orbit-monitor-footprint-work',
      name: 'Радиовидимость: рабочая зона',
      polygon: {
        hierarchy: workHierarchyCallback as unknown as Cesium.Property,
        material: Cesium.Color.fromCssColorString('#60a5fa').withAlpha(0.28),
        outline: true,
        outlineColor: Cesium.Color.fromCssColorString('#93c5fd').withAlpha(0.82),
        outlineWidth: 2,
        height: workH,
      },
    });
  } else {
    const poly = workRef.current.polygon!;
    poly.hierarchy = workHierarchyCallback as unknown as typeof poly.hierarchy;
    poly.height = new Cesium.ConstantProperty(workH);
    workRef.current.show = true;
  }
}

function syncConstellationCoverage(
  viewer: Cesium.Viewer,
  mapRef: React.MutableRefObject<Map<number, Cesium.Entity>>,
  enabled: boolean,
  _satPositions: Record<number, { lat: number; lon: number; altKm: number }>,
  activeIds: Set<number>,
  tleList: TleEntry[],
  selectedSatId: number | null,
  showFootprint: boolean,
): void {
  if (!enabled) {
    for (const ent of mapRef.current.values()) {
      viewer.entities.remove(ent);
    }
    mapRef.current.clear();
    return;
  }

  const idsRaw = noradIdsForPointRender(activeIds, tleList, selectedSatId, MAX_COVERAGE_FOOTPRINTS);
  const ids =
    showFootprint && selectedSatId != null
      ? idsRaw.filter((id) => id !== selectedSatId)
      : idsRaw;
  const used = new Set(ids);

  for (const [id, ent] of [...mapRef.current.entries()]) {
    if (!used.has(id)) {
      viewer.entities.remove(ent);
      mapRef.current.delete(id);
    }
  }

  for (const id of ids) {
    const sel = id === selectedSatId;
    const fillColor = sel ? '#60a5fa' : '#22d3ee';
    const fillA = sel ? 0.3 : 0.15;
    const outColor = sel ? '#93c5fd' : '#67e8f9';
    const outA = sel ? 0.8 : 0.5;

    const noradId = id;
    const hierarchyCallback = new Cesium.CallbackProperty(() => {
      const st = useAppStore.getState();
      if (!st.showConstellationCoverage) return FALLBACK_FOOTPRINT_HIERARCHY;
      const p = resolvePositionForFootprint(
        noradId,
        st.satPositions,
        st.playing,
        st.simTimeMs,
        st.tleList,
      );
      if (!p) {
        const ent = mapRef.current.get(noradId);
        return entityUd(ent).lastFp ?? FALLBACK_FOOTPRINT_HIERARCHY;
      }
      const elev = st.footprintWorkElevationDeg;
      const pts = computeFootprint(p.lat, p.lon, p.altKm, elev, 36);
      if (pts.length < 3) {
        const ent = mapRef.current.get(noradId);
        return entityUd(ent).lastFp ?? FALLBACK_FOOTPRINT_HIERARCHY;
      }
      const positions = pts.map((x) => Cesium.Cartesian3.fromDegrees(x.lon, x.lat));
      const hierarchy = new Cesium.PolygonHierarchy(positions);
      const ent = mapRef.current.get(noradId);
      if (ent) {
        entityUd(ent).lastFp = hierarchy;
      }
      return hierarchy;
    }, false);

    let ent = mapRef.current.get(id);
    if (!ent) {
      ent = viewer.entities.add({
        name: `Покрытие (ТЗ п.2): NORAD ${id}`,
        polygon: {
          hierarchy: hierarchyCallback as unknown as Cesium.Property,
          material: Cesium.Color.fromCssColorString(fillColor).withAlpha(fillA),
          outline: true,
          outlineColor: Cesium.Color.fromCssColorString(outColor).withAlpha(outA),
          outlineWidth: sel ? 2 : 1,
          height: FOOTPRINT_POLYGON_HEIGHT_ABOVE_ELLIPSOID_M,
        },
      });
      mapRef.current.set(id, ent);
    } else {
      const poly = ent.polygon!;
      poly.hierarchy = hierarchyCallback as unknown as typeof poly.hierarchy;
      poly.height = new Cesium.ConstantProperty(FOOTPRINT_POLYGON_HEIGHT_ABOVE_ELLIPSOID_M);
      (poly.material as Cesium.ColorMaterialProperty).color = new Cesium.ConstantProperty(
        Cesium.Color.fromCssColorString(fillColor).withAlpha(fillA),
      );
      poly.outlineColor = new Cesium.ConstantProperty(
        Cesium.Color.fromCssColorString(outColor).withAlpha(outA),
      ) as typeof poly.outlineColor;
      ent.name = `Покрытие (ТЗ п.2): NORAD ${id}`;
      ent.show = true;
    }
  }
}

function removeBeamFootprintEntities(
  viewer: Cesium.Viewer,
  mapRef: React.MutableRefObject<Map<string, Cesium.Entity>>,
): void {
  for (const ent of mapRef.current.values()) {
    viewer.entities.remove(ent);
  }
  mapRef.current.clear();
}

function syncBeamFootprintLayer(
  viewer: Cesium.Viewer,
  mapRef: React.MutableRefObject<Map<string, Cesium.Entity>>,
  selectedSatId: number | null,
  tleList: TleEntry[],
  _satPositions: Record<number, { lat: number; lon: number; altKm: number }>,
): void {
  const st = useAppStore.getState();
  const entry =
    selectedSatId != null ? tleList.find((e) => e.noradId === selectedSatId) : undefined;
  const regime = entry ? orbitRegimeFromTle(entry.line1, entry.line2) : null;
  const isGeo = regime === 'GEO';
  const geoOn =
    Boolean(st.showGeoBeamFootprintDemo && isGeo && selectedSatId != null && entry);
  const singleOn =
    Boolean(st.showSatelliteBeamFootprint && selectedSatId != null && entry && !geoOn);

  const desired = new Set<string>();

  const ensureKey = (
    key: string,
    hierarchyCallback: Cesium.CallbackProperty,
    heightM: number,
    fillHex: string,
    fillA: number,
    outlineHex: string,
    outlineA: number,
    outlineW: number,
    displayName?: string,
  ) => {
    desired.add(key);
    let ent = mapRef.current.get(key);
    if (!ent) {
      ent = viewer.entities.add({
        name: displayName ?? key,
        polygon: {
          hierarchy: hierarchyCallback as unknown as Cesium.Property,
          material: Cesium.Color.fromCssColorString(fillHex).withAlpha(fillA),
          outline: true,
          outlineColor: Cesium.Color.fromCssColorString(outlineHex).withAlpha(outlineA),
          outlineWidth: outlineW,
          height: heightM,
        },
      });
      mapRef.current.set(key, ent);
    } else {
      const poly = ent.polygon!;
      poly.hierarchy = hierarchyCallback as unknown as typeof poly.hierarchy;
      poly.height = new Cesium.ConstantProperty(heightM);
      (poly.material as Cesium.ColorMaterialProperty).color = new Cesium.ConstantProperty(
        Cesium.Color.fromCssColorString(fillHex).withAlpha(fillA),
      );
      poly.outlineColor = new Cesium.ConstantProperty(
        Cesium.Color.fromCssColorString(outlineHex).withAlpha(outlineA),
      ) as typeof poly.outlineColor;
      poly.outlineWidth = new Cesium.ConstantProperty(outlineW);
      ent.show = true;
      if (displayName != null) {
        ent.name = displayName;
      }
    }
  };

  if (!geoOn && !singleOn) {
    removeBeamFootprintEntities(viewer, mapRef);
    return;
  }

  if (geoOn && entry) {
    let azIdx = 0;
    for (const az of GEO_DEMO_BEAM_AZIMUTHS_DEG) {
      GEO_BEAM_SIGNAL_LEVELS.forEach((level, li) => {
        const key = `geo-beam-${az}-${li}`;
        const hue = azIdx === 0 ? '#a78bfa' : azIdx === 1 ? '#f472b6' : '#34d399';
        const hierarchyCallback = new Cesium.CallbackProperty(() => {
          const cur = useAppStore.getState();
          const en = cur.tleList.find((e) => e.noradId === cur.selectedSatId);
          if (
            !cur.showGeoBeamFootprintDemo ||
            !en ||
            orbitRegimeFromTle(en.line1, en.line2) !== 'GEO'
          ) {
            return FALLBACK_FOOTPRINT_HIERARCHY;
          }
          const p = resolvePositionForFootprint(
            cur.selectedSatId!,
            cur.satPositions,
            cur.playing,
            cur.simTimeMs,
            cur.tleList,
          );
          if (!p) {
            const ent = mapRef.current.get(key);
            return entityUd(ent).lastFp ?? FALLBACK_FOOTPRINT_HIERARCHY;
          }
          const pts = computeBeamFootprintRing(
            p.lat,
            p.lon,
            p.altKm,
            8,
            az,
            level.beamHalfAngleDeg,
            40,
          );
          if (pts.length < 3) {
            const ent = mapRef.current.get(key);
            return entityUd(ent).lastFp ?? FALLBACK_FOOTPRINT_HIERARCHY;
          }
          const positions = pts.map((x) => Cesium.Cartesian3.fromDegrees(x.lon, x.lat));
          const hierarchy = new Cesium.PolygonHierarchy(positions);
          const ent = mapRef.current.get(key);
          if (ent) entityUd(ent).lastFp = hierarchy;
          return hierarchy;
        }, false);
        const heightM =
          FOOTPRINT_POLYGON_HEIGHT_ABOVE_ELLIPSOID_M +
          BEAM_POLYGON_BASE_EXTRA_M +
          li * 50 +
          azIdx * 12;
        const fillA = 0.1 + (2 - li) * 0.06;
        ensureKey(
          key,
          hierarchyCallback,
          heightM,
          hue,
          fillA,
          '#e4e4e7',
          0.45,
          li === 0 ? 2 : 1,
          `Покрытие лучом (ГСО демо): азимут ${az}°, уровень ${li + 1}`,
        );
      });
      azIdx += 1;
    }
  } else if (singleOn && entry) {
    const key = 'beam-single';
    const hierarchyCallback = new Cesium.CallbackProperty(() => {
      const cur = useAppStore.getState();
      const en = cur.tleList.find((e) => e.noradId === cur.selectedSatId);
      if (!cur.showSatelliteBeamFootprint || !en) {
        return FALLBACK_FOOTPRINT_HIERARCHY;
      }
      if (
        cur.showGeoBeamFootprintDemo &&
        orbitRegimeFromTle(en.line1, en.line2) === 'GEO'
      ) {
        return FALLBACK_FOOTPRINT_HIERARCHY;
      }
      const p = resolvePositionForFootprint(
        cur.selectedSatId!,
        cur.satPositions,
        cur.playing,
        cur.simTimeMs,
        cur.tleList,
      );
      if (!p) {
        const ent = mapRef.current.get(key);
        return entityUd(ent).lastFp ?? FALLBACK_FOOTPRINT_HIERARCHY;
      }
      const pts = computeBeamFootprintRing(p.lat, p.lon, p.altKm, 5, 15, 2.5, 64);
      if (pts.length < 3) {
        const ent = mapRef.current.get(key);
        return entityUd(ent).lastFp ?? FALLBACK_FOOTPRINT_HIERARCHY;
      }
      const positions = pts.map((x) => Cesium.Cartesian3.fromDegrees(x.lon, x.lat));
      const hierarchy = new Cesium.PolygonHierarchy(positions);
      const ent = mapRef.current.get(key);
      if (ent) entityUd(ent).lastFp = hierarchy;
      return hierarchy;
    }, false);
    ensureKey(
      key,
      hierarchyCallback,
      FOOTPRINT_POLYGON_HEIGHT_ABOVE_ELLIPSOID_M + BEAM_POLYGON_BASE_EXTRA_M,
      '#fbbf24',
      0.22,
      '#fde68a',
      0.75,
      2,
      'Покрытие лучом (демо): выбранный спутник',
    );
  }

  for (const [k, ent] of [...mapRef.current.entries()]) {
    if (!desired.has(k)) {
      viewer.entities.remove(ent);
      mapRef.current.delete(k);
    }
  }
}

function orbitSamplesToPositions(
  run: OrbitSample[],
  altitudeMode: SatAltitudeDisplayMode,
  orbitPathMode: OrbitPathMode,
  closeLoop: boolean,
): Cesium.Cartesian3[] {
  const positions = run.map((s) =>
    Cesium.Cartesian3.fromDegrees(s.lon, s.lat, displayHeightMeters(s.altKm, altitudeMode)),
  );
  const p0 = positions[0];
  const pN = positions[positions.length - 1];
  if (
    closeLoop &&
    orbitPathMode === 'frozen' &&
    p0 != null &&
    pN != null &&
    Cesium.Cartesian3.distance(p0, pN) > 250
  ) {
    positions.push(Cesium.Cartesian3.clone(p0));
  }
  return positions;
}

function addTrackPolylinePrimitive(
  viewer: Cesium.Viewer,
  orbitPrimitivesRef: React.MutableRefObject<Cesium.Primitive[]>,
  positions: Cesium.Cartesian3[],
  occludeAgainstGlobe: boolean,
  color: Cesium.Color,
  lineWidthPx: number,
): void {
  if (positions.length < 2) return;

  const polyline = new Cesium.PolylineGeometry({
    positions,
    width: lineWidthPx,
    vertexFormat: Cesium.PolylineMaterialAppearance.VERTEX_FORMAT,
  });

  const instance = new Cesium.GeometryInstance({
    geometry: polyline,
    attributes: {
      color: Cesium.ColorGeometryInstanceAttribute.fromColor(color),
    },
  });

  const primitive = new Cesium.Primitive({
    geometryInstances: instance,
    appearance: new Cesium.PolylineMaterialAppearance({
      material: Cesium.Material.fromType('Color', { color }),
      renderState: occludeAgainstGlobe
        ? {
            depthTest: { enabled: true },
            depthMask: false,
          }
        : {
            depthTest: { enabled: false },
            depthMask: false,
          },
    }),
    asynchronous: false,
  });

  viewer.scene.primitives.add(primitive);
  orbitPrimitivesRef.current.push(primitive);
}

function addOrbitPolylinePrimitive(
  viewer: Cesium.Viewer,
  orbitPrimitivesRef: React.MutableRefObject<Cesium.Primitive[]>,
  positions: Cesium.Cartesian3[],
  occludeAgainstGlobe: boolean,
): void {
  addTrackPolylinePrimitive(
    viewer,
    orbitPrimitivesRef,
    positions,
    occludeAgainstGlobe,
    ORBIT_COLOR,
    2.5,
  );
}

function groundTrackSamplesToPositions(run: OrbitSample[]): Cesium.Cartesian3[] {
  return run.map((s) =>
    Cesium.Cartesian3.fromDegrees(s.lon, s.lat, GROUND_TRACK_ABOVE_ELLIPSOID_M),
  );
}

/** ГСО: дуга на поверхности на восток на долю сидерического суток — наглядно «Земля крутится, спутник почти не смещается». */
function addGeoEarthSpinReferenceArc(
  viewer: Cesium.Viewer,
  orbitPrimitivesRef: React.MutableRefObject<Cesium.Primitive[]>,
  line1: string,
  line2: string,
  simTimeMs: number,
  occludeAgainstGlobe: boolean,
): void {
  const r = propagateGeodetic(line1, line2, simTimeMs);
  if (!r.ok) return;
  const { lat, lon } = r.geo;
  const periodMs = orbitalPeriodMs(line1, line2);
  if (!Number.isFinite(periodMs) || periodMs < 12 * 3600 * 1000) return;

  const deltaLonDeg = (360 * GEO_SPIN_REF_DURATION_MS) / periodMs;
  const segments = 28;
  const positions: Cesium.Cartesian3[] = [];
  for (let i = 0; i <= segments; i++) {
    const lonI = lon + (deltaLonDeg * i) / segments;
    positions.push(Cesium.Cartesian3.fromDegrees(lonI, lat, GROUND_TRACK_ABOVE_ELLIPSOID_M));
  }
  addTrackPolylinePrimitive(
    viewer,
    orbitPrimitivesRef,
    positions,
    occludeAgainstGlobe,
    GEO_SPIN_REF_COLOR,
    2.2,
  );
}

function syncOrbits(
  viewer: Cesium.Viewer,
  orbitPrimitivesRef: React.MutableRefObject<Cesium.Primitive[]>,
  tleList: TleEntry[],
  selectedSatId: number | null,
  showOrbits: boolean,
  simTimeMs: number,
  orbitPathMode: OrbitPathMode,
  altitudeMode: SatAltitudeDisplayMode,
  sceneMode: '3D' | '2D',
  orbitSampleCount: number,
): void {
  for (const prim of orbitPrimitivesRef.current) {
    viewer.scene.primitives.remove(prim);
  }
  orbitPrimitivesRef.current = [];

  if (!showOrbits || selectedSatId == null) return;

  const entry = tleList.find((e) => e.noradId === selectedSatId);
  if (!entry) return;

  const regime = orbitRegimeFromTle(entry.line1, entry.line2);
  const groundSampleCount =
    regime === 'GEO' ? Math.max(orbitSampleCount, 168) : orbitSampleCount;

  const samples = computeOrbitPath(
    entry.line1,
    entry.line2,
    simTimeMs,
    undefined,
    orbitSampleCount,
    orbitPathMode,
  );

  const occludeAgainstGlobe = sceneMode === '3D';

  if (samples.length >= 2) {
    const runs = splitOrbitSamplesByChordGap(samples, MAX_ORBIT_POLYLINE_CHORD_M);
    const singleContinuousRun = runs.length === 1;
    for (const run of runs) {
      const positions = orbitSamplesToPositions(
        run,
        altitudeMode,
        orbitPathMode,
        singleContinuousRun,
      );
      addOrbitPolylinePrimitive(viewer, orbitPrimitivesRef, positions, occludeAgainstGlobe);
    }
  }

  const groundSamples = computeOrbitPath(
    entry.line1,
    entry.line2,
    simTimeMs,
    undefined,
    groundSampleCount,
    'ecef',
  );
  if (groundSamples.length >= 2) {
    const groundRuns = splitOrbitSamplesByChordGap(groundSamples, MAX_ORBIT_POLYLINE_CHORD_M);
    for (const run of groundRuns) {
      if (run.length < 2) continue;
      const gPos = groundTrackSamplesToPositions(run);
      addTrackPolylinePrimitive(
        viewer,
        orbitPrimitivesRef,
        gPos,
        occludeAgainstGlobe,
        GROUND_TRACK_COLOR,
        2,
      );
    }
  }

  if (regime === 'GEO') {
    addGeoEarthSpinReferenceArc(
      viewer,
      orbitPrimitivesRef,
      entry.line1,
      entry.line2,
      simTimeMs,
      occludeAgainstGlobe,
    );
  }
}

function syncAltitudeLine(
  viewer: Cesium.Viewer,
  entityRef: React.MutableRefObject<Cesium.Entity | null>,
  nadirPointRef: React.MutableRefObject<Cesium.Entity | null>,
  sceneMode: '3D' | '2D',
  selectedSatId: number | null,
  satPositions: Record<number, { lat: number; lon: number; altKm: number }>,
  altitudeMode: SatAltitudeDisplayMode,
  playing: boolean,
  simTimeMs: number,
  tleList: TleEntry[],
): void {
  if (sceneMode !== '3D' || selectedSatId == null) {
    if (entityRef.current) {
      viewer.entities.remove(entityRef.current);
      entityRef.current = null;
    }
    if (nadirPointRef.current) {
      viewer.entities.remove(nadirPointRef.current);
      nadirPointRef.current = null;
    }
    return;
  }

  const p = resolvePositionForFootprint(selectedSatId, satPositions, playing, simTimeMs, tleList);
  if (!p || p.altKm <= 0) {
    if (entityRef.current) entityRef.current.show = false;
    if (nadirPointRef.current) nadirPointRef.current.show = false;
    return;
  }

  const hM = displayHeightMeters(p.altKm, altitudeMode);
  let nadirH =
    hM > NADIR_MARKER_HEIGHT_ABOVE_ELLIPSOID_M + 500
      ? NADIR_MARKER_HEIGHT_ABOVE_ELLIPSOID_M
      : Math.min(Math.max(hM * 0.12, 400), Math.max(hM - 120, 0));
  if (nadirH >= hM - 40) {
    nadirH = Math.max(0, hM * 0.18);
  }
  const satPos = Cesium.Cartesian3.fromDegrees(p.lon, p.lat, hM);
  const nadirPos = Cesium.Cartesian3.fromDegrees(p.lon, p.lat, nadirH);
  const line = [nadirPos, satPos];

  const rayMaterial = new Cesium.PolylineGlowMaterialProperty({
    glowPower: 0.18,
    taperPower: 0.9,
    color: Cesium.Color.fromCssColorString('#fbbf24').withAlpha(0.88),
  });

  if (!entityRef.current) {
    entityRef.current = viewer.entities.add({
      id: 'orbit-monitor-altitude-line',
      name: 'Луч спутник — проекция на Землю',
      polyline: {
        positions: new Cesium.ConstantProperty(line),
        width: 5,
        material: rayMaterial,
        arcType: Cesium.ArcType.NONE,
      },
    });
  } else {
    (entityRef.current.polyline!.positions as Cesium.ConstantProperty).setValue(line);
    entityRef.current.polyline!.width = new Cesium.ConstantProperty(5);
    entityRef.current.polyline!.material = rayMaterial;
    entityRef.current.show = true;
  }

  if (!nadirPointRef.current) {
    nadirPointRef.current = viewer.entities.add({
      id: 'orbit-monitor-subsatellite-point',
      name: 'Проекция на поверхность (надир)',
      position: nadirPos,
      point: {
        pixelSize: 14,
        color: Cesium.Color.fromCssColorString('#fbbf24').withAlpha(0.98),
        outlineColor: Cesium.Color.fromCssColorString('#451a03').withAlpha(0.95),
        outlineWidth: 2,
        scaleByDistance: new Cesium.NearFarScalar(5e5, 1.35, 1.2e7, 0.45),
      },
    });
  } else {
    nadirPointRef.current.position = new Cesium.ConstantPositionProperty(nadirPos);
    nadirPointRef.current.show = true;
  }
}

export function CesiumGlobe() {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Cesium.Viewer | null>(null);
  const pointsRef = useRef<Cesium.PointPrimitiveCollection | null>(null);
  const pointMapRef = useRef(new Map<number, Cesium.PointPrimitive>());
  const idByPointRef = useRef(new Map<Cesium.PointPrimitive, number>());
  const orbitPrimitivesRef = useRef<Cesium.Primitive[]>([]);
  const footprintGeomEntityRef = useRef<Cesium.Entity | null>(null);
  const footprintWorkEntityRef = useRef<Cesium.Entity | null>(null);
  const beamFootprintEntitiesRef = useRef(new Map<string, Cesium.Entity>());
  const coverageFootprintEntitiesRef = useRef(new Map<number, Cesium.Entity>());
  const altitudeLineEntityRef = useRef<Cesium.Entity | null>(null);
  const altitudeNadirPointRef = useRef<Cesium.Entity | null>(null);
  const pickMarkerEntityRef = useRef<Cesium.Entity | null>(null);
  const pickZoneEntityRef = useRef<Cesium.Entity | null>(null);
  const setPick = useAppStore((s) => s.setPick);
  const setSelectedSatId = useAppStore((s) => s.setSelectedSatId);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const viewer = new Cesium.Viewer(el, {
      animation: false,
      timeline: false,
      baseLayerPicker: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      fullscreenButton: false,
      shouldAnimate: false,
      terrainProvider: new Cesium.EllipsoidTerrainProvider(),
      skyAtmosphere: new Cesium.SkyAtmosphere(),
      mapMode2D: Cesium.MapMode2D.INFINITE_SCROLL,
      useBrowserRecommendedResolution: false,
      contextOptions: {
        webgl: {
          powerPreference: 'high-performance',
        },
      },
    });

    viewer.resolutionScale = Math.min(window.devicePixelRatio || 1, 2);

    viewer.scene.globe.depthTestAgainstTerrain = true;
    viewer.scene.globe.maximumScreenSpaceError = 2;
    viewer.scene.fog.enabled = false;
    viewer.scene.backgroundColor = Cesium.Color.BLACK;
    viewer.scene.postProcessStages.fxaa.enabled = false;
    if (viewer.scene.highDynamicRangeSupported) {
      viewer.scene.highDynamicRange = true;
    }

    viewer.scene.skyBox = new Cesium.SkyBox({
      sources: createProceduralStarSkyBoxSources(),
    });
    if (viewer.scene.skyAtmosphere) {
      viewer.scene.skyAtmosphere.perFragmentAtmosphere = true;
    }

    applyGlobeVisualForSceneMode(viewer, useAppStore.getState().sceneMode);

    viewer.scene.sun = new Cesium.Sun();
    viewer.scene.moon = undefined;

    viewer.scene.requestRenderMode = true;
    viewer.scene.maximumRenderTimeChange = Infinity;
    viewer.camera.percentageChanged = 0.0001;

    viewer.clock.shouldAnimate = false;
    Cesium.JulianDate.fromDate(
      new Date(useAppStore.getState().simTimeMs),
      viewer.clock.currentTime,
    );

    const onCamChange = () => {
      viewer.scene.requestRender();
    };
    viewer.camera.changed.addEventListener(onCamChange);

    const onPreUpdate = () => {
      clampScene2DCameraVerticalIn2D(viewer.scene);
    };
    viewer.scene.preUpdate.addEventListener(onPreUpdate);

    applyCameraControls(viewer, useAppStore.getState().sceneMode);

    viewer.cesiumWidget.screenSpaceEventHandler.removeInputAction(
      Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK,
    );

    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(37.6, 55.7, 25_000_000),
    });

    viewer.imageryLayers.removeAll();
    const imageryProvider = new Cesium.UrlTemplateImageryProvider({
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      credit: 'Esri, Maxar, Earthstar Geographics',
      maximumLevel: 19,
    });
    viewer.imageryLayers.add(
      new Cesium.ImageryLayer(imageryProvider, {
        minificationFilter: Cesium.TextureMinificationFilter.NEAREST,
        magnificationFilter: Cesium.TextureMagnificationFilter.LINEAR,
      }),
    );

    const points = viewer.scene.primitives.add(new Cesium.PointPrimitiveCollection());
    pointsRef.current = points;
    viewerRef.current = viewer;

    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction((click: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
      const picked = viewer.scene.pick(click.position);
      if (picked?.primitive instanceof Cesium.PointPrimitive) {
        const satId = idByPointRef.current.get(picked.primitive);
        if (satId != null) {
          setSelectedSatId(satId);
          viewer.scene.requestRender();
        }
        return;
      }
      if (isPickedEarthPickVisual(picked)) {
        setPick(null, null);
        viewer.scene.requestRender();
        return;
      }
      const ray = viewer.camera.getPickRay(click.position);
      if (!ray) return;
      const cart = viewer.scene.globe.pick(ray, viewer.scene);
      if (!cart) return;
      const ll = Cesium.Cartographic.fromCartesian(cart);
      const newLat = Cesium.Math.toDegrees(ll.latitude);
      const newLon = Cesium.Math.toDegrees(ll.longitude);
      const { pickLat, pickLon } = useAppStore.getState();
      if (
        pickLat != null &&
        pickLon != null &&
        surfaceDistanceMeters(pickLat, pickLon, newLat, newLon) < EARTH_PICK_TOGGLE_CLEAR_SURFACE_METERS
      ) {
        setPick(null, null);
        viewer.scene.requestRender();
        return;
      }
      setPick(newLat, newLon);
      viewer.scene.requestRender();
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    viewer.scene.requestRender();

    return () => {
      viewer.scene.preUpdate.removeEventListener(onPreUpdate);
      viewer.camera.changed.removeEventListener(onCamChange);
      handler.destroy();
      pointMapRef.current.clear();
      idByPointRef.current.clear();
      for (const p of orbitPrimitivesRef.current) viewer.scene.primitives.remove(p);
      orbitPrimitivesRef.current = [];
      if (footprintGeomEntityRef.current) {
        viewer.entities.remove(footprintGeomEntityRef.current);
        footprintGeomEntityRef.current = null;
      }
      if (footprintWorkEntityRef.current) {
        viewer.entities.remove(footprintWorkEntityRef.current);
        footprintWorkEntityRef.current = null;
      }
      removeBeamFootprintEntities(viewer, beamFootprintEntitiesRef);
      for (const ent of coverageFootprintEntitiesRef.current.values()) {
        viewer.entities.remove(ent);
      }
      coverageFootprintEntitiesRef.current.clear();
      if (altitudeLineEntityRef.current) {
        viewer.entities.remove(altitudeLineEntityRef.current);
        altitudeLineEntityRef.current = null;
      }
      if (altitudeNadirPointRef.current) {
        viewer.entities.remove(altitudeNadirPointRef.current);
        altitudeNadirPointRef.current = null;
      }
      if (pickMarkerEntityRef.current) {
        viewer.entities.remove(pickMarkerEntityRef.current);
        pickMarkerEntityRef.current = null;
      }
      if (pickZoneEntityRef.current) {
        viewer.entities.remove(pickZoneEntityRef.current);
        pickZoneEntityRef.current = null;
      }
      viewer.destroy();
      viewerRef.current = null;
      pointsRef.current = null;
    };
  }, [setPick, setSelectedSatId]);

  useEffect(() => {
    const viewer = viewerRef.current;
    const points = pointsRef.current;
    if (!viewer || !points) return;

    const s0 = useAppStore.getState();
    let lastPosRef = s0.satPositions;
    let lastActiveIdsForKey: Set<number> | null = null;
    let cachedIdsKey = '';
    const idsKeyStable = (ids: Set<number>) => {
      if (ids !== lastActiveIdsForKey) {
        lastActiveIdsForKey = ids;
        cachedIdsKey = activeIdsKey(ids);
      }
      return cachedIdsKey;
    };

    let lastIdsKey = idsKeyStable(s0.effectiveActiveIds);
    let lastTleListRef = s0.tleList;
    let lastShowOrbits = s0.showOrbits;
    let lastOrbitPathMode = s0.orbitPathMode;
    let lastOrbitTime = s0.simTimeMs;
    let lastOrbitSelectedId = s0.selectedSatId;
    let lastOrbitSceneMode = s0.sceneMode;
    let lastSceneMode = s0.sceneMode;
    let lastColorScheme = s0.colorScheme;
    let lastAltitudeDisplayMode = s0.satAltitudeDisplayMode;
    let lastSelectedForPoints = s0.selectedSatId;
    let lastClockSimMs = -1;
    let lastShowFootprint = s0.showFootprint;
    let lastShowConstellationCoverage = s0.showConstellationCoverage;
    let lastFootprintWorkElev = s0.footprintWorkElevationDeg;
    let lastShowSatBeam = s0.showSatelliteBeamFootprint;
    let lastShowGeoBeam = s0.showGeoBeamFootprintDemo;
    let lastPointPixelScale = s0.satPointPixelScale;
    let lastMaxRenderedSatellites = s0.maxRenderedSatellites;
    let lastNoradCapabilityOverrides = s0.noradCapabilityOverrides;
    let lastCustomColorOverrides = s0.customColorOverrides;
    let lastOrbitRebuildWall = 0;
    let lastPickLat = s0.pickLat;
    let lastPickLon = s0.pickLon;
    let lastPassNearAngleDeg = s0.passNearPointAngleDeg;

    const tleMap = new Map<number, TleEntry>();
    for (const e of s0.tleList) tleMap.set(e.noradId, e);

    let paintCache = buildSatellitePaintCache(s0.tleList, s0.noradCapabilityOverrides);
    let lastPaintCacheOvRef = s0.noradCapabilityOverrides;

    const syncFootprintAndRelated = (st: AppState, pos: Record<number, { lat: number; lon: number; altKm: number }>) => {
      syncSelectedSatFootprints(
        viewer,
        footprintGeomEntityRef,
        footprintWorkEntityRef,
        st.showFootprint,
        st.selectedSatId,
        pos,
      );
      syncConstellationCoverage(
        viewer,
        coverageFootprintEntitiesRef,
        st.showConstellationCoverage,
        pos,
        st.effectiveActiveIds,
        st.tleList,
        st.selectedSatId,
        st.showFootprint,
      );
      syncAltitudeLine(
        viewer,
        altitudeLineEntityRef,
        altitudeNadirPointRef,
        st.sceneMode,
        st.selectedSatId,
        pos,
        st.satAltitudeDisplayMode,
        st.playing,
        st.simTimeMs,
        st.tleList,
      );
      syncBeamFootprintLayer(viewer, beamFootprintEntitiesRef, st.selectedSatId, st.tleList, pos);
    };

    const unsub = useAppStore.subscribe(
      selectCesiumGlobeInputs,
      () => {
        const state = useAppStore.getState();
        let dirty = false;

      const tleListChanged = state.tleList !== lastTleListRef;
      if (tleListChanged) {
        lastTleListRef = state.tleList;
        tleMap.clear();
        for (const e of state.tleList) tleMap.set(e.noradId, e);
        dirty = true;
      }

      if (tleListChanged || state.noradCapabilityOverrides !== lastPaintCacheOvRef) {
        lastPaintCacheOvRef = state.noradCapabilityOverrides;
        paintCache = buildSatellitePaintCache(state.tleList, state.noradCapabilityOverrides);
      }

      if (
        state.pickLat !== lastPickLat ||
        state.pickLon !== lastPickLon ||
        state.passNearPointAngleDeg !== lastPassNearAngleDeg
      ) {
        lastPickLat = state.pickLat;
        lastPickLon = state.pickLon;
        lastPassNearAngleDeg = state.passNearPointAngleDeg;
        syncEarthPickMarker(
          viewer,
          pickMarkerEntityRef,
          pickZoneEntityRef,
          state.pickLat,
          state.pickLon,
          state.passNearPointAngleDeg,
        );
        dirty = true;
      }

      if (state.sceneMode !== lastSceneMode) {
        lastSceneMode = state.sceneMode;
        const mode = state.sceneMode === '2D' ? Cesium.SceneMode.SCENE2D : Cesium.SceneMode.SCENE3D;
        viewer.scene.mode = mode;
        applyCameraControls(viewer, state.sceneMode);
        applyGlobeVisualForSceneMode(viewer, state.sceneMode);
        syncEarthPickMarker(
          viewer,
          pickMarkerEntityRef,
          pickZoneEntityRef,
          state.pickLat,
          state.pickLon,
          state.passNearPointAngleDeg,
        );
        syncFootprintAndRelated(state, state.satPositions);
        dirty = true;
      }

      if (state.simTimeMs !== lastClockSimMs) {
        lastClockSimMs = state.simTimeMs;
        Cesium.JulianDate.fromDate(new Date(state.simTimeMs), viewer.clock.currentTime);
        dirty = true;
      }

      const pos = state.satPositions;
      const idsKey = idsKeyStable(state.effectiveActiveIds);
      const altitudeModeChanged = state.satAltitudeDisplayMode !== lastAltitudeDisplayMode;
      const selectionChangedForPoints = state.selectedSatId !== lastSelectedForPoints;

      const pointPixelScaleChanged = state.satPointPixelScale !== lastPointPixelScale;
      const maxRenderedChanged = state.maxRenderedSatellites !== lastMaxRenderedSatellites;

      const posChanged =
        pos !== lastPosRef ||
        idsKey !== lastIdsKey ||
        state.colorScheme !== lastColorScheme ||
        state.noradCapabilityOverrides !== lastNoradCapabilityOverrides ||
        state.customColorOverrides !== lastCustomColorOverrides ||
        altitudeModeChanged ||
        selectionChangedForPoints ||
        tleListChanged ||
        state.showFootprint !== lastShowFootprint ||
        state.showConstellationCoverage !== lastShowConstellationCoverage ||
        state.footprintWorkElevationDeg !== lastFootprintWorkElev ||
        state.showSatelliteBeamFootprint !== lastShowSatBeam ||
        state.showGeoBeamFootprintDemo !== lastShowGeoBeam ||
        pointPixelScaleChanged ||
        maxRenderedChanged;

      if (posChanged) {
        lastPosRef = pos;
        lastIdsKey = idsKey;
        lastColorScheme = state.colorScheme;
        lastAltitudeDisplayMode = state.satAltitudeDisplayMode;
        lastSelectedForPoints = state.selectedSatId;
        lastShowFootprint = state.showFootprint;
        lastShowConstellationCoverage = state.showConstellationCoverage;
        lastFootprintWorkElev = state.footprintWorkElevationDeg;
        lastShowSatBeam = state.showSatelliteBeamFootprint;
        lastShowGeoBeam = state.showGeoBeamFootprintDemo;
        lastPointPixelScale = state.satPointPixelScale;
        lastMaxRenderedSatellites = state.maxRenderedSatellites;
        lastNoradCapabilityOverrides = state.noradCapabilityOverrides;
        lastCustomColorOverrides = state.customColorOverrides;
        syncPoints(
          points,
          pointMapRef.current,
          idByPointRef.current,
          pos,
          state.effectiveActiveIds,
          state.selectedSatId,
          state.tleList,
          tleMap,
          state.colorScheme,
          paintCache,
          state.satAltitudeDisplayMode,
          state.satPointPixelScale,
          state.maxRenderedSatellites,
          state.customColorOverrides,
        );
        syncFootprintAndRelated(state, pos);
        dirty = true;
      }

      const orbitCleared = !state.showOrbits || state.selectedSatId == null;
      const structuralOrbit =
        state.showOrbits !== lastShowOrbits ||
        state.orbitPathMode !== lastOrbitPathMode ||
        state.selectedSatId !== lastOrbitSelectedId ||
        altitudeModeChanged ||
        state.sceneMode !== lastOrbitSceneMode ||
        tleListChanged;

      if (structuralOrbit) {
        lastOrbitRebuildWall = 0;
      }

      const simMoved = !orbitCleared && state.simTimeMs !== lastOrbitTime;
      const playOrbitThrottle =
        state.playing &&
        !structuralOrbit &&
        performance.now() - lastOrbitRebuildWall < ORBIT_REBUILD_MIN_WALL_MS_WHILE_PLAYING;

      const rebuildOrbit = orbitCleared || structuralOrbit || (simMoved && !playOrbitThrottle);

      if (rebuildOrbit) {
        const samples =
          orbitCleared || !state.playing ? ORBIT_SAMPLES_PAUSED : ORBIT_SAMPLES_WHILE_PLAYING;
        syncOrbits(
          viewer,
          orbitPrimitivesRef,
          state.tleList,
          state.selectedSatId,
          state.showOrbits,
          state.simTimeMs,
          state.orbitPathMode,
          state.satAltitudeDisplayMode,
          state.sceneMode,
          samples,
        );
        lastShowOrbits = state.showOrbits;
        lastOrbitPathMode = state.orbitPathMode;
        lastOrbitSelectedId = state.selectedSatId;
        lastOrbitTime = state.simTimeMs;
        lastOrbitSceneMode = state.sceneMode;
        if (state.playing && !structuralOrbit && !orbitCleared) {
          lastOrbitRebuildWall = performance.now();
        }
        dirty = true;
      }

      if (dirty) {
        viewer.scene.requestRender();
      }
      },
      { equalityFn: shallow },
    );

    syncPoints(
      points,
      pointMapRef.current,
      idByPointRef.current,
      s0.satPositions,
      s0.effectiveActiveIds,
      s0.selectedSatId,
      s0.tleList,
      tleMap,
      s0.colorScheme,
      paintCache,
      s0.satAltitudeDisplayMode,
      s0.satPointPixelScale,
      s0.maxRenderedSatellites,
      s0.customColorOverrides,
    );
    syncOrbits(
      viewer,
      orbitPrimitivesRef,
      s0.tleList,
      s0.selectedSatId,
      s0.showOrbits,
      s0.simTimeMs,
      s0.orbitPathMode,
      s0.satAltitudeDisplayMode,
      s0.sceneMode,
      ORBIT_SAMPLES_PAUSED,
    );
    syncFootprintAndRelated(s0, s0.satPositions);
    syncEarthPickMarker(
      viewer,
      pickMarkerEntityRef,
      pickZoneEntityRef,
      s0.pickLat,
      s0.pickLon,
      s0.passNearPointAngleDeg,
    );
    viewer.scene.requestRender();

    return () => {
      unsub();
    };
  }, []);

  return <div ref={containerRef} className="cesium-wrap" />;
}
