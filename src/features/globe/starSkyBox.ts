function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawStarFace(size: number, faceSeed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(size, size);
  const d = img.data;
  const n = d.length;
  for (let i = 0; i < n; i += 4) {
    d[i] = 2;
    d[i + 1] = 2;
    d[i + 2] = 6;
    d[i + 3] = 255;
  }

  const rand = mulberry32(faceSeed);
  const pixelCount = size * size;
  const numStars = Math.floor(pixelCount * 0.0014);

  const add = (px: number, py: number, br: number, cr: number, cg: number, cb: number) => {
    const xi = px | 0;
    const yi = py | 0;
    if (xi < 0 || xi >= size || yi < 0 || yi >= size) return;
    const o = (yi * size + xi) * 4;
    const v = br * 255;
    d[o] = Math.min(255, d[o] + cr * v);
    d[o + 1] = Math.min(255, d[o + 1] + cg * v);
    d[o + 2] = Math.min(255, d[o + 2] + cb * v);
  };

  for (let i = 0; i < numStars; i++) {
    const x = rand() * (size - 1);
    const y = rand() * (size - 1);
    const roll = rand();
    const tw = rand();
    const cr = 0.85 + tw * 0.12;
    const cg = 0.88 + tw * 0.1;
    const cb = 0.95 + (1 - tw) * 0.05;

    if (roll < 0.9) {
      const br = 0.12 + rand() * 0.35;
      add(x, y, br, cr, cg, cb);
    } else if (roll < 0.993) {
      const br = 0.35 + rand() * 0.4;
      add(x, y, br, cr, cg, cb);
      add(x + 1, y, br * 0.45, cr, cg, cb);
      add(x, y + 1, br * 0.45, cr, cg, cb);
      add(x - 1, y, br * 0.35, cr, cg, cb);
      add(x, y - 1, br * 0.35, cr, cg, cb);
    } else {
      const br = 0.55 + rand() * 0.4;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 2.2) continue;
          const f = Math.max(0, 1 - dist / 2.5);
          add(x + dx, y + dy, br * f * f, cr, cg, cb);
        }
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

export type StarSkyBoxSources = {
  positiveX: HTMLCanvasElement;
  negativeX: HTMLCanvasElement;
  positiveY: HTMLCanvasElement;
  negativeY: HTMLCanvasElement;
  positiveZ: HTMLCanvasElement;
  negativeZ: HTMLCanvasElement;
};

export const STAR_SKYBOX_FACE_SIZE = 1024;

export function createProceduralStarSkyBoxSources(faceSize: number = STAR_SKYBOX_FACE_SIZE): StarSkyBoxSources {
  const s = Math.max(256, Math.min(2048, Math.round(faceSize)));
  const base = 0x9e3779b9;
  return {
    positiveX: drawStarFace(s, base + 1),
    negativeX: drawStarFace(s, base + 2),
    positiveY: drawStarFace(s, base + 3),
    negativeY: drawStarFace(s, base + 4),
    positiveZ: drawStarFace(s, base + 5),
    negativeZ: drawStarFace(s, base + 6),
  };
}
