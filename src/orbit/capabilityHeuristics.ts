export type CapabilityCategory =
  | 'weather'
  | 'navigation'
  | 'communication'
  | 'remote_sensing'
  | 'crewed'
  | 'other';

const RULES: { cat: CapabilityCategory; re: RegExp }[] = [
  { cat: 'crewed', re: /\b(ISS|TIANGONG|CSS|CREW|SOYUZ|DRAGON|CST-?100|STARLINER)\b/i },
  {
    cat: 'weather',
    re: /\b(NOAA|GOES|METOP|METEOR|FY[- ]?\d|FENGYUN|HIMAWARI|SUOMI|JPSS|GMS)\b/i,
  },
  {
    cat: 'navigation',
    re: /\b(GPS|GLONASS|GALILEO|BEIDOU|BEI DOU|SBAS|GNSS|NAVSTAR|COSMOS\s*7\d{3})\b/i,
  },
  {
    cat: 'communication',
    re: /\b(STARLINK|ONEWEB|IRIDIUM|GLOBALSTAR|ORBCOMM|INTELSAT|EUTELSAT|SES|TELESAT|KUIPER|GEO\s*SAT|SATCOM)\b/i,
  },
  {
    cat: 'remote_sensing',
    re: /\b(LANDSAT|SENTINEL|WORLDVIEW|PLANET|SPIRE|RADARSAT|TERRA|AQUA|AURA|EARTHCARE)\b/i,
  },
];

export const CAPABILITY_LABELS: Record<CapabilityCategory, string> = {
  weather: 'Метео и ресурсы Земли',
  navigation: 'Навигация (GNSS и др.)',
  communication: 'Связь (в т.ч. созвездия)',
  remote_sensing: 'Дистанционное зондирование',
  crewed: 'Пилотируемые / экипаж',
  other: 'Прочее',
};

export const CAPABILITY_COLORS: Record<CapabilityCategory, string> = {
  weather: '#60a5fa',
  navigation: '#34d399',
  communication: '#f97316',
  remote_sensing: '#a78bfa',
  crewed: '#f43f5e',
  other: '#94a3b8',
};

export function capabilityFromName(
  name: string,
  noradId: number,
  overrides: Record<number, CapabilityCategory>,
): CapabilityCategory {
  const fromFile = overrides[noradId];
  if (fromFile) return fromFile;
  for (const { cat, re } of RULES) {
    if (re.test(name)) return cat;
  }
  return 'other';
}

export function parseNoradCapabilityJson(raw: unknown): Record<number, CapabilityCategory> {
  if (raw == null || typeof raw !== 'object') return {};
  const allowed = new Set<string>([
    'weather',
    'navigation',
    'communication',
    'remote_sensing',
    'crewed',
    'other',
  ]);
  const out: Record<number, CapabilityCategory> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const id = Number(k);
    if (!Number.isFinite(id) || typeof v !== 'string' || !allowed.has(v)) continue;
    out[id] = v as CapabilityCategory;
  }
  return out;
}
