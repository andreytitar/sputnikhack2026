import { satrecFromLines } from './engine';
import { orbitRegimeFromTle, ORBIT_REGIME_LABELS, type OrbitRegime } from './orbitRegime';
import { orbitalPeriodMs } from './orbitPath';
import type { TleEntry } from './types';

const R_EARTH_KM = 6378.137;

export interface SatInfo {
  noradId: number;
  name: string;
  regime: OrbitRegime;
  regimeLabel: string;
  periodMin: number;
  avgAltKm: number;
  eccentricity: number;
  inclination: number;
  intldes: string;
  country: string;
}

const OPERATOR_PATTERNS: [RegExp, string][] = [
  [/^STARLINK/i, 'SpaceX (США)'],
  [/^ONEWEB/i, 'OneWeb (UK)'],
  [/^IRIDIUM/i, 'Iridium (США)'],
  [/^GLOBALSTAR/i, 'Globalstar (США)'],
  [/^ORBCOMM/i, 'Orbcomm (США)'],
  [/^INTELSAT/i, 'Intelsat (США)'],
  [/^SES/i, 'SES (Люксембург)'],
  [/^EUTELSAT/i, 'Eutelsat (Франция)'],
  [/^TELESAT/i, 'Telesat (Канада)'],
  [/^O3B/i, 'SES O3b (Люксембург)'],
  [/^VIASAT/i, 'Viasat (США)'],
  [/^PLANET|^FLOCK|^DOVE/i, 'Planet Labs (США)'],
  [/^SPIRE|^LEMUR/i, 'Spire (США)'],
  [/^GAOFEN|^YAOGAN|^JILIN|^ZIYUAN|^SHIYAN|^TIANMU|^QIANFAN/i, 'Китай (гос.)'],
  [/^BEIDOU|^COMPASS/i, 'BeiDou (Китай)'],
  [/^GLONASS|^COSMOS|^GONETS|^MOLNIYA|^STRELA|^PARUS/i, 'Россия (гос.)'],
  [/^GPS |^NAVSTAR/i, 'GPS (США)'],
  [/^GALILEO/i, 'Galileo (ESA)'],
  [/^NOAA|^GOES|^JPSS|^SUOMI/i, 'NOAA (США)'],
  [/^METOP|^MSG|^METEOSAT/i, 'EUMETSAT (Европа)'],
  [/^LANDSAT/i, 'NASA/USGS (США)'],
  [/^SENTINEL/i, 'ESA (Европа)'],
  [/^TERRA|^AQUA|^AURA/i, 'NASA (США)'],
  [/^ISS |ZARYA|ZVEZDA/i, 'МКС (международный)'],
  [/^TIANGONG|^TIANHE|^SHENZHOU/i, 'Китай (гос.)'],
  [/^INMARSAT/i, 'Inmarsat (UK)'],
  [/^THURAYA/i, 'Thuraya (ОАЭ)'],
  [/^EKSPRESS|^РАДУГА|^ГОРИЗОНТ|^ЛУНА/i, 'Россия (гос.)'],
  [/^KOREASAT|^KOMPSAT/i, 'Южная Корея'],
  [/^JCSAT|^HIMAWARI|^QZS/i, 'Япония'],
  [/^ASTRA/i, 'SES Astra (Люксембург)'],
  [/^AMAZONAS/i, 'Hispasat (Испания)'],
  [/^MEASAT/i, 'MEASAT (Малайзия)'],
  [/^TELSTAR/i, 'Telesat (Канада)'],
  [/^ECHOSTAR/i, 'EchoStar (США)'],
  [/^DIRECTV|^DIRECT TV/i, 'DirecTV (США)'],
  [/^SIRIUS|^XM/i, 'SiriusXM (США)'],
  [/^TURKSAT/i, 'Türksat (Турция)'],
  [/^ARABSAT/i, 'Arabsat (Сауд. Аравия)'],
  [/^NILESAT/i, 'Nilesat (Египет)'],
  [/^PAKSAT/i, 'Paksat (Пакистан)'],
  [/^VINASAT/i, 'VNPT (Вьетнам)'],
  [/^THAICOM/i, 'Thaicom (Таиланд)'],
  [/^KUIPER/i, 'Amazon Kuiper (США)'],
  [/^CAPELLA/i, 'Capella Space (США)'],
  [/^ICEYE/i, 'ICEYE (Финляндия)'],
  [/^BLACKSKY/i, 'BlackSky (США)'],
  [/^HAWKEYE/i, 'HawkEye 360 (США)'],
  [/^UMBRA/i, 'Umbra (США)'],
  [/^SWARM/i, 'Swarm/SpaceX (США)'],
];

const COUNTRY_MAP: Record<string, string> = {
  US: 'США',
  RU: 'Россия',
  SU: 'СССР',
  CN: 'Китай',
  JP: 'Япония',
  IN: 'Индия',
  FR: 'Франция',
  UK: 'Великобритания',
  DE: 'Германия',
  IT: 'Италия',
  CA: 'Канада',
  AU: 'Австралия',
  BR: 'Бразилия',
  IL: 'Израиль',
  KR: 'Южная Корея',
  IR: 'Иран',
  AR: 'Аргентина',
  ES: 'Испания',
  SE: 'Швеция',
  NL: 'Нидерланды',
  EU: 'ESA',
  ID: 'Индонезия',
  PK: 'Пакистан',
  TW: 'Тайвань',
  TR: 'Турция',
  AE: 'ОАЭ',
  SA: 'Сауд. Аравия',
  KZ: 'Казахстан',
  TH: 'Таиланд',
  VN: 'Вьетнам',
  NZ: 'Новая Зеландия',
  LU: 'Люксембург',
  BE: 'Бельгия',
  NO: 'Норвегия',
  DK: 'Дания',
  FI: 'Финляндия',
  PL: 'Польша',
  CZ: 'Чехия',
  GR: 'Греция',
  PT: 'Португалия',
  MX: 'Мексика',
  CL: 'Чили',
  CO: 'Колумбия',
  EG: 'Египет',
  NG: 'Нигерия',
  ZA: 'ЮАР',
  MY: 'Малайзия',
  SG: 'Сингапур',
  PH: 'Филиппины',
};

function parseIntldes(line1: string): string {
  if (line1.length < 17) return '';
  return line1.slice(9, 17).trim();
}

function countryFromIntldes(intldes: string): string {
  if (!intldes) return 'Неизвестно';
  const upper = intldes.toUpperCase().replace(/\s+/g, '');
  if (/^\d{5}[A-Z0-9]*$/i.test(upper)) {
    return 'Неизвестно';
  }
  const keys = Object.keys(COUNTRY_MAP).sort((a, b) => b.length - a.length || a.localeCompare(b));
  for (const prefix of keys) {
    const esc = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(^|[^A-Z])${esc}([^A-Z]|$)`);
    if (re.test(upper)) return COUNTRY_MAP[prefix]!;
  }
  return 'Неизвестно';
}

export function launchYearFromLine1(line1: string): number | null {
  const intldes = parseIntldes(line1);
  const digits = intldes.match(/^\d{2}/);
  if (!digits) return null;
  const yy = Number.parseInt(digits[0], 10);
  if (!Number.isFinite(yy)) return null;
  return yy >= 57 ? 1900 + yy : 2000 + yy;
}

/**
 * По году из COSPAR (строка 1 TLE): считаем аппарат на орбите с 1 янв 00:00 UTC года запуска.
 * Год неизвестен — не отключаем (нет данных в TLE).
 */
export function isSatelliteLaunchedAtSimTimeMs(line1: string, simTimeMs: number): boolean {
  const y = launchYearFromLine1(line1);
  if (y == null) return true;
  return simTimeMs >= Date.UTC(y, 0, 1);
}

/** NORAD из выбранных пользователем, которые уже на орбите на момент simTimeMs. */
export function computeEffectiveActiveIds(
  activeIds: ReadonlySet<number>,
  tleList: readonly TleEntry[],
  simTimeMs: number,
): Set<number> {
  const byId = new Map(tleList.map((t) => [t.noradId, t] as const));
  const next = new Set<number>();
  for (const id of activeIds) {
    const t = byId.get(id);
    if (!t) continue;
    if (isSatelliteLaunchedAtSimTimeMs(t.line1, simTimeMs)) next.add(id);
  }
  return next;
}

function operatorFromName(name: string): string | null {
  for (const [pattern, operator] of OPERATOR_PATTERNS) {
    if (pattern.test(name)) return operator;
  }
  return null;
}

export function getOperatorOrCountry(name: string, line1: string): string {
  const op = operatorFromName(name);
  if (op) return op;
  const intldes = parseIntldes(line1);
  return countryFromIntldes(intldes);
}

export function getSatInfo(
  noradId: number,
  name: string,
  line1: string,
  line2: string,
): SatInfo {
  const regime = orbitRegimeFromTle(line1, line2);
  const regimeLabel = ORBIT_REGIME_LABELS[regime];
  const periodMs = orbitalPeriodMs(line1, line2);
  const periodMin = periodMs / 60_000;

  const satrec = satrecFromLines(line1, line2) as {
    no?: number;
    ecco?: number;
    inclo?: number;
  } | null;

  let avgAltKm = 0;
  let eccentricity = 0;
  let inclination = 0;

  if (satrec && typeof satrec.no === 'number' && satrec.no > 0) {
    const nRadPerSec = satrec.no / 60;
    const periodSec = (2 * Math.PI) / nRadPerSec;
    const MU_KM3_S2 = 398600.4418;
    const aKm = Math.cbrt((MU_KM3_S2 * periodSec * periodSec) / (4 * Math.PI * Math.PI));
    avgAltKm = aKm - R_EARTH_KM;
    eccentricity = satrec.ecco ?? 0;
    inclination = ((satrec.inclo ?? 0) * 180) / Math.PI;
  }

  const intldes = parseIntldes(line1);
  const country = getOperatorOrCountry(name, line1);

  return {
    noradId,
    name,
    regime,
    regimeLabel,
    periodMin,
    avgAltKm,
    eccentricity,
    inclination,
    intldes,
    country,
  };
}

export function getAllCountries(
  tleList: { name: string; line1: string }[],
): string[] {
  const set = new Set<string>();
  for (const t of tleList) {
    set.add(getOperatorOrCountry(t.name, t.line1));
  }
  return [...set].sort((a, b) => a.localeCompare(b, 'ru'));
}

const PAREN_COUNTRY_SUFFIX_RE = /\(([^)]+)\)\s*$/;

const MIN_SATS_FOR_COUNTRY_FILTER_OPTION = 2;

export function matchesCountryFilter(name: string, line1: string, filter: string): boolean {
  if (filter === 'all') return true;
  const label = getOperatorOrCountry(name, line1);
  if (label === filter) return true;
  const m = PAREN_COUNTRY_SUFFIX_RE.exec(label);
  return !!(m && m[1].trim() === filter);
}

function countSatsMatchingCountryFilter(
  exactLabelCounts: Map<string, number>,
  filterCandidate: string,
): number {
  let n = exactLabelCounts.get(filterCandidate) ?? 0;
  for (const [label, cnt] of exactLabelCounts) {
    if (label === filterCandidate) continue;
    const m = PAREN_COUNTRY_SUFFIX_RE.exec(label);
    if (m && m[1].trim() === filterCandidate) n += cnt;
  }
  return n;
}

export function getCountryFilterOptions(
  tleList: { name: string; line1: string }[],
  minSatellites: number = MIN_SATS_FOR_COUNTRY_FILTER_OPTION,
): string[] {
  if (tleList.length === 0) return [];

  const exact = new Map<string, number>();
  for (const t of tleList) {
    const label = getOperatorOrCountry(t.name, t.line1);
    exact.set(label, (exact.get(label) ?? 0) + 1);
  }

  const candidates = new Set<string>(exact.keys());
  for (const label of exact.keys()) {
    const m = PAREN_COUNTRY_SUFFIX_RE.exec(label);
    if (m) {
      const inner = m[1].trim();
      if (inner.length > 0) candidates.add(inner);
    }
  }

  const out: string[] = [];
  for (const c of candidates) {
    if (countSatsMatchingCountryFilter(exact, c) >= minSatellites) {
      out.push(c);
    }
  }
  return out.sort((a, b) => a.localeCompare(b, 'ru'));
}

export function getCountryForTle(line1: string, name?: string): string {
  if (name) {
    return getOperatorOrCountry(name, line1);
  }
  const intldes = parseIntldes(line1);
  return countryFromIntldes(intldes);
}
