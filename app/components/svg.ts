/** Tiny SVG toolkit for generated "math images" (no dependencies). */

export interface Pt {
  x: number;
  y: number;
}

export const svgUri = (svg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** width/height are required so the whiteboard knows the image's natural size. */
export const svgDoc = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Inter, system-ui, sans-serif">${body}</svg>`;

export const r2 = (n: number) => Math.round(n * 100) / 100;

export const unit = (from: Pt, to: Pt): Pt => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l };
};

export function line(a: Pt, b: Pt, stroke = "#111", width = 2.5) {
  return `<line x1="${r2(a.x)}" y1="${r2(a.y)}" x2="${r2(b.x)}" y2="${r2(b.y)}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`;
}

export function dot(p: Pt, r = 4, fill = "#111") {
  return `<circle cx="${r2(p.x)}" cy="${r2(p.y)}" r="${r}" fill="${fill}"/>`;
}

/**
 * Centered text with a white halo so it stays readable over lines.
 * The halo is its own element underneath (no reliance on paint-order).
 */
export function label(
  p: Pt,
  text: string,
  { size = 20, bold = false, color = "#111" } = {},
) {
  const attrs = `x="${r2(p.x)}" y="${r2(p.y)}" text-anchor="middle" dominant-baseline="central" font-size="${size}" font-weight="${bold ? 700 : 500}"`;
  return (
    `<text ${attrs} fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round">${text}</text>` +
    `<text ${attrs} fill="${color}">${text}</text>`
  );
}

/** Proper minus sign for display. */
export const num = (n: number) => (n < 0 ? `\u2212${-n}` : String(n));

/**
 * Square coordinate plane with unit grid, bold axes and tick labels (no points).
 * Returns the SVG body plus px/py to convert math coords -> pixels.
 * Draw curves inside <g clip-path="url(#plane)"> so they stop at the grid edge.
 */
export function coordinatePlane(N: number, S: number) {
  const W = 2 * (N + 1) * S;
  const O = W / 2;
  const ext = N + 0.6;
  const px = (v: number) => r2(O + v * S);
  const py = (v: number) => r2(O - v * S);
  let body = `<clipPath id="plane"><rect x="${px(-ext)}" y="${py(ext)}" width="${2 * ext * S}" height="${2 * ext * S}"/></clipPath>`;
  for (let i = -N; i <= N; i++) {
    const axis = i === 0;
    const stroke = axis ? "#111" : "#e5e7eb";
    const sw = axis ? 2 : 1;
    body += `<line x1="${px(i)}" y1="${py(-ext)}" x2="${px(i)}" y2="${py(ext)}" stroke="${stroke}" stroke-width="${sw}"/>`;
    body += `<line x1="${px(-ext)}" y1="${py(i)}" x2="${px(ext)}" y2="${py(i)}" stroke="${stroke}" stroke-width="${sw}"/>`;
    if (!axis) {
      body += `<text x="${px(i)}" y="${py(0) + 16}" text-anchor="middle" font-size="12" fill="#6b7280">${num(i)}</text>`;
      body += `<text x="${px(0) - 8}" y="${py(i) + 4}" text-anchor="end" font-size="12" fill="#6b7280">${num(i)}</text>`;
    }
  }
  return { W, px, py, ext, body };
}