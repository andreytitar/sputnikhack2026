import type { Plugin, ViteDevServer } from 'vite';
import { loadEnv } from 'vite';

const ST_BASE = 'https://www.space-track.org';

const PRESETS: Record<string, string> = {
  'gp-week': '/basicspacedata/query/class/gp/EPOCH/%3Enow-7/format/tle/limit/1000',
  'gp-2d': '/basicspacedata/query/class/gp/EPOCH/%3Enow-2/format/tle/limit/500',
  iss: '/basicspacedata/query/class/gp/NORAD_CAT_ID/25544/format/tle',
};

let cookieCache: { cookie: string; expiresAt: number } | null = null;

function cookieHeaderFromResponse(headers: Headers): string {
  const h = headers as Headers & { getSetCookie?: () => string[] };
  const parts = typeof h.getSetCookie === 'function' ? h.getSetCookie() : [];
  if (parts.length > 0) {
    return parts.map((c) => c.split(';')[0]!.trim()).join('; ');
  }
  const raw = headers.get('set-cookie');
  if (!raw) return '';
  return raw
    .split(/,(?=\s*[^=]+=)/)
    .map((s) => s.split(';')[0]!.trim())
    .join('; ');
}

async function loginSpaceTrack(identity: string, password: string): Promise<string> {
  const res = await fetch(`${ST_BASE}/ajaxauth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Referer: `${ST_BASE}/`,
    },
    body: new URLSearchParams({ identity, password }).toString(),
    redirect: 'manual',
  });
  const cookie = cookieHeaderFromResponse(res.headers);
  if (!cookie) {
    const body = await res.text();
    throw new Error(
      `Space-Track: нет session cookie после входа (проверьте SPACETRACK_* в .env.local). Ответ: ${body.slice(0, 240)}`,
    );
  }
  return cookie;
}

async function sessionCookie(identity: string, password: string): Promise<string> {
  const now = Date.now();
  if (cookieCache && cookieCache.expiresAt > now) {
    return cookieCache.cookie;
  }
  const cookie = await loginSpaceTrack(identity, password);
  cookieCache = { cookie, expiresAt: now + 8 * 60 * 1000 };
  return cookie;
}

export function spacetrackProxyPlugin(): Plugin {
  return {
    name: 'spacetrack-proxy',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? '';
        if (!url.startsWith('/api/spacetrack')) {
          next();
          return;
        }

        const env = loadEnv(server.config.mode, process.cwd(), '');
        const identity = env.SPACETRACK_IDENTITY?.trim() ?? '';
        const password = env.SPACETRACK_PASSWORD?.trim() ?? '';

        const fail = (code: number, msg: string) => {
          res.statusCode = code;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(msg);
        };

        if (!identity || !password) {
          fail(
            503,
            'Space-Track: укажите SPACETRACK_IDENTITY и SPACETRACK_PASSWORD в .env.local (см. README). Данные не уходят в клиентский JS.',
          );
          return;
        }

        let preset: string;
        try {
          const u = new URL(url, 'http://vite.local');
          preset = u.searchParams.get('preset') ?? '';
        } catch {
          fail(400, 'Некорректный URL');
          return;
        }

        const path = PRESETS[preset];
        if (!path) {
          fail(
            400,
            `Неизвестный preset «${preset}». Доступны: ${Object.keys(PRESETS).join(', ')}`,
          );
          return;
        }

        try {
          const cookie = await sessionCookie(identity, password);
          const r = await fetch(`${ST_BASE}${path}`, {
            headers: {
              Cookie: cookie,
              Referer: `${ST_BASE}/`,
            },
          });
          const text = await r.text();
          if (!r.ok) {
            cookieCache = null;
            fail(r.status, `Space-Track HTTP ${r.status}: ${text.slice(0, 600)}`);
            return;
          }
          if (text.trim().length < 40) {
            fail(502, 'Space-Track: слишком короткий ответ (нет TLE?)');
            return;
          }
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end(text);
        } catch (e) {
          cookieCache = null;
          fail(502, e instanceof Error ? e.message : String(e));
          return;
        }
      });
    },
  };
}
