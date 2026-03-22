import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, '..', 'public', 'tle');

const GROUPS = [
  'starlink',
  'stations',
  'active',
  'weather',
  'noaa',
  'goes',
  'earth-resources',
  'sarsat',
  'disaster-monitoring',
  'planet',
  'science',
  'geodetic',
  'engineering',
  'education',
  'military',
  'radar',
  'cubesat',
  'gps-ops',
  'glo-ops',
  'galileo',
  'beidou',
  'sbas',
  'nnss',
  'irnss',
  'qzss',
  'geo',
  'intelsat',
  'ses',
  'iridium',
  'iridium-NEXT',
  'oneweb',
  'globalstar',
  'orbcomm',
  'o3b',
  'tv',
  'molniya',
  'glonass',
  'amateur',
  'visual',
];

const SOURCES = GROUPS.map((g) => ({
  file: `${g}.txt`,
  urls: [
    `https://celestrak.org/NORAD/elements/gp.php?GROUP=${g}&FORMAT=tle`,
    `https://celestrak.org/NORAD/elements/gp.php?GROUP=${g}&FORMAT=2le`,
  ],
}));

async function fetchFirstOk(urls) {
  let lastErr = null;
  for (const u of urls) {
    try {
      const res = await fetch(u, {
        headers: { Accept: 'text/plain,*/*' },
        redirect: 'follow',
      });
      if (!res.ok) {
        lastErr = new Error(`HTTP ${res.status} ${u}`);
        continue;
      }
      const text = await res.text();
      if (text.trim().length < 40) {
        lastErr = new Error(`Слишком короткий ответ ${u}`);
        continue;
      }
      return { text, usedUrl: u };
    } catch (e) {
      lastErr = e instanceof Error ? e : new Error(String(e));
    }
  }
  throw lastErr ?? new Error('Нет кандидатов URL');
}

await mkdir(OUT, { recursive: true });

for (const { file, urls } of SOURCES) {
  const { text, usedUrl } = await fetchFirstOk(urls);
  await writeFile(join(OUT, file), text, 'utf8');
  console.log(`OK ${file} ← ${usedUrl} (${(text.length / 1024).toFixed(1)} KiB)`);
}

console.log('Готово:', OUT);
