export const CELESTRAK_CATALOGS_LOCAL: { id: string; label: string; url: string }[] = [
  { id: 'local-starlink',           label: 'Starlink',                url: '/tle/starlink.txt' },
  { id: 'local-stations',           label: 'МКС и станции',           url: '/tle/stations.txt' },
  { id: 'local-active',             label: 'Активные (all)',          url: '/tle/active.txt' },
  { id: 'local-weather',            label: 'Метео',                   url: '/tle/weather.txt' },
  { id: 'local-noaa',               label: 'NOAA',                    url: '/tle/noaa.txt' },
  { id: 'local-goes',               label: 'GOES',                    url: '/tle/goes.txt' },
  { id: 'local-earth-resources',    label: 'Earth resources',         url: '/tle/earth-resources.txt' },
  { id: 'local-sarsat',             label: 'Search & rescue',         url: '/tle/sarsat.txt' },
  { id: 'local-disaster-monitoring',label: 'Disaster monitoring',     url: '/tle/disaster-monitoring.txt' },
  { id: 'local-planet',             label: 'Planet Labs',             url: '/tle/planet.txt' },
  { id: 'local-science',            label: 'Space & Earth Science',   url: '/tle/science.txt' },
  { id: 'local-geodetic',           label: 'Geodetic',                url: '/tle/geodetic.txt' },
  { id: 'local-engineering',        label: 'Engineering',             url: '/tle/engineering.txt' },
  { id: 'local-education',          label: 'Education',               url: '/tle/education.txt' },
  { id: 'local-military',           label: 'Military',                url: '/tle/military.txt' },
  { id: 'local-radar',              label: 'Radar Calibration',       url: '/tle/radar.txt' },
  { id: 'local-cubesat',            label: 'CubeSats',                url: '/tle/cubesat.txt' },
  { id: 'local-gps-ops',            label: 'GPS Operational',         url: '/tle/gps-ops.txt' },
  { id: 'local-glo-ops',            label: 'Glonass Operational',     url: '/tle/glo-ops.txt' },
  { id: 'local-galileo',            label: 'Galileo',                 url: '/tle/galileo.txt' },
  { id: 'local-beidou',             label: 'Beidou',                  url: '/tle/beidou.txt' },
  { id: 'local-sbas',               label: 'SBAS',                    url: '/tle/sbas.txt' },
  { id: 'local-nnss',               label: 'Navy Navigation',         url: '/tle/nnss.txt' },
  { id: 'local-irnss',              label: 'IRNSS (NavIC)',           url: '/tle/irnss.txt' },
  { id: 'local-qzss',               label: 'QZSS',                    url: '/tle/qzss.txt' },
  { id: 'local-geo',                label: 'Geostationary',           url: '/tle/geo.txt' },
  { id: 'local-intelsat',           label: 'Intelsat',                url: '/tle/intelsat.txt' },
  { id: 'local-ses',                label: 'SES',                     url: '/tle/ses.txt' },
  { id: 'local-iridium',            label: 'Iridium',                 url: '/tle/iridium.txt' },
  { id: 'local-iridium-NEXT',       label: 'Iridium NEXT',            url: '/tle/iridium-NEXT.txt' },
  { id: 'local-oneweb',             label: 'OneWeb',                  url: '/tle/oneweb.txt' },
  { id: 'local-globalstar',         label: 'Globalstar',              url: '/tle/globalstar.txt' },
  { id: 'local-orbcomm',            label: 'Orbcomm',                 url: '/tle/orbcomm.txt' },
  { id: 'local-o3b',                label: 'O3B Networks',            url: '/tle/o3b.txt' },
  { id: 'local-tv',                 label: 'TV',                      url: '/tle/tv.txt' },
  { id: 'local-molniya',            label: 'Molniya',                 url: '/tle/molniya.txt' },
  { id: 'local-glonass',            label: 'Glonass (все)',           url: '/tle/glonass.txt' },
  { id: 'local-amateur',            label: 'Amateur radio',           url: '/tle/amateur.txt' },
  { id: 'local-visual',             label: 'Brightest / Visual',      url: '/tle/visual.txt' },
];

export const SPACETRACK_PROXY_CATALOGS: { id: string; label: string; url: string }[] = [
  {
    id: 'st-gp-week',
    label: 'Space-Track: GP, эпоха >7 сут (dev-прокси)',
    url: '/api/spacetrack?preset=gp-week',
  },
  {
    id: 'st-gp-2d',
    label: 'Space-Track: GP, эпоха >2 сут (dev-прокси)',
    url: '/api/spacetrack?preset=gp-2d',
  },
  {
    id: 'st-iss',
    label: 'Space-Track: ISS NORAD 25544 (dev-прокси)',
    url: '/api/spacetrack?preset=iss',
  },
];

export const CELESTRAK_CATALOGS_REMOTE: { id: string; label: string; url: string }[] = [
  { id: 'starlink',             label: 'Starlink',                                  url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=starlink&FORMAT=tle' },
  { id: 'stations',             label: 'МКС и орбитальные станции',                 url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle' },
  { id: 'active',               label: 'Активные спутники (all active)',             url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle' },
  { id: 'weather',              label: 'Weather (метео)',                            url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=weather&FORMAT=tle' },
  { id: 'noaa',                 label: 'NOAA',                                      url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=noaa&FORMAT=tle' },
  { id: 'goes',                 label: 'GOES',                                      url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=goes&FORMAT=tle' },
  { id: 'earth-resources',      label: 'Earth resources (ресурсы Земли)',            url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=earth-resources&FORMAT=tle' },
  { id: 'sarsat',               label: 'Search & rescue (SAR)',                     url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=sarsat&FORMAT=tle' },
  { id: 'disaster-monitoring',  label: 'Disaster monitoring (ДЗЗ ЧС)',              url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=disaster-monitoring&FORMAT=tle' },
  { id: 'landsat',              label: 'Landsat (ДЗЗ)',                             url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=landsat&FORMAT=tle' },
  { id: 'planet',               label: 'Planet Labs (ДЗЗ)',                         url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=planet&FORMAT=tle' },
  { id: 'science',              label: 'Space & Earth Science',                     url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=science&FORMAT=tle' },
  { id: 'geodetic',             label: 'Geodetic (геодезия)',                       url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=geodetic&FORMAT=tle' },
  { id: 'engineering',          label: 'Engineering (эксперименты)',                url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=engineering&FORMAT=tle' },
  { id: 'education',            label: 'Education (учебные)',                       url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=education&FORMAT=tle' },
  { id: 'military',             label: 'Military (военные)',                        url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=military&FORMAT=tle' },
  { id: 'radar',                label: 'Radar Calibration (калибровочные)',         url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=radar&FORMAT=tle' },
  { id: 'cubesat',              label: 'CubeSats',                                  url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=cubesat&FORMAT=tle' },
  { id: 'flock',                label: 'Flock (Planet CubeSats)',                   url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=flock&FORMAT=tle' },
  { id: 'lemur',                label: 'Lemur (Spire)',                             url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=lemur&FORMAT=tle' },
  { id: 'gps-ops',              label: 'GPS Operational (NAVSTAR)',                 url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=gps-ops&FORMAT=tle' },
  { id: 'glo-ops',              label: 'Glonass Operational (GLO)',                 url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=glo-ops&FORMAT=tle' },
  { id: 'galileo',              label: 'Galileo (EU GPS)',                          url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=galileo&FORMAT=tle' },
  { id: 'beidou',               label: 'Beidou Navigation System (CN)',             url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=beidou&FORMAT=tle' },
  { id: 'sbas',                 label: 'SBAS (дополнения к GNSS)',                  url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=sbas&FORMAT=tle' },
  { id: 'nnss',                 label: 'Navy Navigation Satellite System',          url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=nnss&FORMAT=tle' },
  { id: 'irnss',                label: 'IRNSS (NavIC, Индия)',                      url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=irnss&FORMAT=tle' },
  { id: 'qzss',                 label: 'QZSS (Япония)',                             url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=qzss&FORMAT=tle' },
  { id: 'geo',                  label: 'Geostationary (GEO, ~1000 об.)',            url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=geo&FORMAT=tle' },
  { id: 'intelsat',             label: 'Intelsat (связь GEO)',                      url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=intelsat&FORMAT=tle' },
  { id: 'ses',                  label: 'SES (связь)',                               url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=ses&FORMAT=tle' },
  { id: 'telesat',              label: 'Telesat (связь)',                           url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=telesat&FORMAT=tle' },
  { id: 'iridium',              label: 'Iridium (LEO связь)',                       url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=iridium&FORMAT=tle' },
  { id: 'iridium-NEXT',         label: 'Iridium NEXT',                              url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=iridium-NEXT&FORMAT=tle' },
  { id: 'oneweb',               label: 'OneWeb (LEO связь)',                        url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=oneweb&FORMAT=tle' },
  { id: 'kuiper',               label: 'Kuiper (Amazon LEO)',                       url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=kuiper&FORMAT=tle' },
  { id: 'globalstar',           label: 'Globalstar',                                url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=globalstar&FORMAT=tle' },
  { id: 'orbcomm',              label: 'Orbcomm',                                   url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=orbcomm&FORMAT=tle' },
  { id: 'o3b',                  label: 'O3B Networks (MEO связь)',                  url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=o3b&FORMAT=tle' },
  { id: 'qianfan',              label: 'Qianfan (千帆, Китай)',                     url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=qianfan&FORMAT=tle' },
  { id: 'tv',                   label: 'TV (телерадиовещание)',                     url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=tv&FORMAT=tle' },
  { id: 'gorizont',             label: 'Gorizont (Россия GEO)',                     url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=gorizont&FORMAT=tle' },
  { id: 'raduga',               label: 'Raduga (Россия GEO)',                       url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=raduga&FORMAT=tle' },
  { id: 'molniya',              label: 'Molniya (Россия HEO)',                      url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=molniya&FORMAT=tle' },
  { id: 'parus',                label: 'Parus (Россия военные)',                    url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=parus&FORMAT=tle' },
  { id: 'strela',               label: 'Strela (Россия)',                           url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=strela&FORMAT=tle' },
  { id: 'gonets',               label: 'Gonets (Россия LEO связь)',                 url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=gonets&FORMAT=tle' },
  { id: 'tselina',              label: 'Tselina (Россия разведка)',                 url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=tselina&FORMAT=tle' },
  { id: 'tsikada',              label: 'Tsikada (Россия навигация)',                url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=tsikada&FORMAT=tle' },
  { id: 'tsiklon',              label: 'Tsiklon (Россия)',                          url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=tsiklon&FORMAT=tle' },
  { id: 'rus-navsat',           label: 'Russian LEO Navigation',                    url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=rus-navsat&FORMAT=tle' },
  { id: 'glonass',              label: 'Glonass Constellation (все)',               url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=glonass&FORMAT=tle' },
  { id: 'tdrs',                 label: 'TDRS (NASA ретрансляция)',                  url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=tdrs&FORMAT=tle' },
  { id: 'experimental',         label: 'Experimental (экспериментальные)',          url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=experimental&FORMAT=tle' },
  { id: 'amateur',              label: 'Amateur radio (любительские)',              url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=amateur&FORMAT=tle' },
  { id: 'visual',               label: 'Brightest / Visual (видимые)',             url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=visual&FORMAT=tle' },
  { id: 'geesat',               label: 'GeeSAT',                                    url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=geesat&FORMAT=tle' },
  { id: 'celestis',             label: 'Celestis (погребальные)',                   url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=celestis&FORMAT=tle' },
  { id: 'xm-sirius',            label: 'XM and Sirius (спутниковое радио)',         url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=xm-sirius&FORMAT=tle' },
  { id: 'yaogan',               label: 'Yaogan (Китай ДЗЗ/разведка)',              url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=yaogan&FORMAT=tle' },
  { id: 'westford',             label: 'Westford Needles',                          url: 'https://celestrak.org/NORAD/elements/gp.php?GROUP=westford&FORMAT=tle' },
];

export const CELESTRAK_CATALOGS = [
  ...CELESTRAK_CATALOGS_LOCAL,
  ...SPACETRACK_PROXY_CATALOGS,
  ...CELESTRAK_CATALOGS_REMOTE,
];

export const CELESTRAK_CATALOG_GROUPS: { label: string; ids: string[] }[] = [
  {
    label: 'Специальные',
    ids: ['active', 'visual'],
  },
  {
    label: 'Метеорология и атмосфера',
    ids: ['weather', 'noaa', 'goes'],
  },
  {
    label: 'Дистанционное зондирование Земли',
    ids: ['earth-resources', 'disaster-monitoring', 'sarsat', 'landsat', 'planet', 'yaogan'],
  },
  {
    label: 'Наука и образование',
    ids: ['science', 'geodetic', 'engineering', 'education', 'experimental', 'celestis'],
  },
  {
    label: 'Малые спутники (CubeSat)',
    ids: ['cubesat', 'flock', 'lemur', 'geesat'],
  },
  {
    label: 'Навигация (GNSS)',
    ids: ['gps-ops', 'glo-ops', 'glonass', 'galileo', 'beidou', 'sbas', 'nnss', 'irnss', 'qzss', 'rus-navsat'],
  },
  {
    label: 'Связь (LEO/MEO)',
    ids: ['starlink', 'oneweb', 'kuiper', 'iridium', 'iridium-NEXT', 'globalstar', 'orbcomm', 'o3b', 'qianfan'],
  },
  {
    label: 'Геостационарные (GEO)',
    ids: ['geo', 'intelsat', 'ses', 'telesat', 'tv', 'xm-sirius'],
  },
  {
    label: 'Орбитальные станции',
    ids: ['stations'],
  },
  {
    label: 'Военные и специальные',
    ids: ['military', 'radar', 'tdrs'],
  },
  {
    label: 'Россия',
    ids: ['gorizont', 'raduga', 'molniya', 'parus', 'strela', 'gonets', 'tselina', 'tsikada', 'tsiklon'],
  },
  {
    label: 'Прочие',
    ids: ['amateur', 'westford'],
  },
];

export function buildTleUrlCandidates(primary: string): string[] {
  const seen = new Set<string>();
  const add = (u: string) => {
    if (!seen.has(u)) seen.add(u);
  };

  add(primary);

  if (primary.includes('GROUP=ACTIVE')) {
    add(primary.replace('GROUP=ACTIVE', 'GROUP=active'));
  }
  if (primary.includes('GROUP=active')) {
    add(primary.replace('GROUP=active', 'GROUP=ACTIVE'));
  }

  if (primary.includes('gp.php') && primary.includes('FORMAT=tle')) {
    add(primary.replace('FORMAT=tle', 'FORMAT=2le'));
  }
  if (primary.includes('gp.php') && primary.includes('FORMAT=2le')) {
    add(primary.replace('FORMAT=2le', 'FORMAT=tle'));
  }

  if (primary.includes('celestrak.org')) {
    add(primary.replace('celestrak.org', 'celestrak.com'));
  }

  return [...seen];
}

export async function fetchTleText(url: string): Promise<{ text: string; etag?: string; usedUrl: string }> {
  const trimmed = url.trim();

  if (trimmed.startsWith('/')) {
    const res = await fetch(trimmed, {
      headers: { Accept: 'text/plain,*/*' },
      cache: 'no-cache',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} для ${trimmed}`);
    }
    const text = await res.text();
    if (text.trim().length < 40) {
      throw new Error(`Пустой или слишком короткий ответ (${trimmed})`);
    }
    return { text, etag: res.headers.get('etag') ?? undefined, usedUrl: trimmed };
  }

  const candidates = buildTleUrlCandidates(trimmed);
  let lastErr: Error | null = null;

  for (const u of candidates) {
    try {
      const res = await fetch(u, {
        headers: { Accept: 'text/plain,*/*' },
        cache: 'no-cache',
      });
      if (!res.ok) {
        lastErr = new Error(`HTTP ${res.status} для ${u}`);
        continue;
      }
      const text = await res.text();
      if (text.trim().length < 40) {
        lastErr = new Error(`Пустой или слишком короткий ответ (${u})`);
        continue;
      }
      return { text, etag: res.headers.get('etag') ?? undefined, usedUrl: u };
    } catch (e) {
      lastErr = e instanceof Error ? e : new Error(String(e));
    }
  }

  throw lastErr ?? new Error('Не удалось загрузить TLE ни по одному из URL');
}
