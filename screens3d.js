// What's on the screens, all drawn here from code (no logos, characters or pages copied from anywhere):
//   boot     a console starting up: black, a soft glow growing from the middle, then the game (under 3 s)
//   craft    Kayla's favourite: a handmade craft world of cardboard hills, felt, buttons, stitches, stickers and clouds on strings,
//            with two little fabric figures of my own, one following the other. The game's name as plain text on the title screen.
//   jungle   the flashback: a bright painted jungle, three small figures running; one runs ahead and goes off the edge
//   library  his PC and laptop: a dark game library page with invented titles and covers
// Each animated screen is a DataTexture redrawn a few times a second: a still background drawn once, figures drawn on top.
// If Eric sends his own pictures, SLOTS in index.html points at them and they replace these.
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp = v => v < 0 ? 0 : v > 255 ? 255 : v;
class Pix {
  constructor(W, H) { this.W = W; this.H = H; this.d = new Uint8Array(W * H * 4); this.d.fill(255); }
  // y counts down from the top; the texture is stored bottom-up (flipY false)
  o(x, y) { return ((this.H - 1 - y) * this.W + x) * 4; }
  set(x, y, c, a = 1) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.W || y >= this.H) return; const o = this.o(x, y), d = this.d; if (a >= 1) { d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; } else { d[o] = d[o] + (c[0] - d[o]) * a; d[o + 1] = d[o + 1] + (c[1] - d[o + 1]) * a; d[o + 2] = d[o + 2] + (c[2] - d[o + 2]) * a; } d[o + 3] = 255; }
  get(x, y) { const o = this.o(x | 0, y | 0); return [this.d[o], this.d[o + 1], this.d[o + 2]]; }
  rect(x0, y0, w, h, c, a = 1) { for (let y = Math.max(0, y0 | 0); y < Math.min(this.H, (y0 + h) | 0); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(this.W, (x0 + w) | 0); x++) this.set(x, y, c, a); }
  ell(cx, cy, rx, ry, c, a = 1, soft = 0) { for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) { const q = ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2; if (q <= 1) this.set(x, y, c, soft ? a * Math.min(1, (1 - q) / soft) : a); } }
  line(x0, y0, x1, y1, c, a = 1, w = 1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) + 1; for (let i = 0; i <= n; i++) { const k = i / n, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k; for (let q = 0; q < w; q++) this.set(x, y + q - (w >> 1), c, a); } }
  copy(src) { this.d.set(src.d); }
  text(s, x, y, sc, c, a = 1) { let cx = x; for (const ch of s.toUpperCase()) { const g = FONT[ch]; if (g) for (let r = 0; r < 7; r++) for (let k = 0; k < 5; k++) if (g[r] >> (4 - k) & 1) this.rect(cx + k * sc, y + r * sc, sc, sc, c, a); cx += (ch === ' ' ? 4 : 6) * sc; } return cx - x; }
  width(s, sc) { let w = 0; for (const ch of s.toUpperCase()) w += (ch === ' ' ? 4 : 6) * sc; return w - sc; }
}
// a plain 5 by 7 hand for capitals and digits (each row is 5 bits)
const FONT = (() => { const F = {}, def = (ch, rows) => F[ch] = rows.map(r => parseInt(r, 2));
  def('A', ['01110', '10001', '10001', '11111', '10001', '10001', '10001']); def('B', ['11110', '10001', '10001', '11110', '10001', '10001', '11110']); def('C', ['01111', '10000', '10000', '10000', '10000', '10000', '01111']);
  def('D', ['11110', '10001', '10001', '10001', '10001', '10001', '11110']); def('E', ['11111', '10000', '10000', '11110', '10000', '10000', '11111']); def('F', ['11111', '10000', '10000', '11110', '10000', '10000', '10000']);
  def('G', ['01111', '10000', '10000', '10011', '10001', '10001', '01111']); def('H', ['10001', '10001', '10001', '11111', '10001', '10001', '10001']); def('I', ['11111', '00100', '00100', '00100', '00100', '00100', '11111']);
  def('J', ['00111', '00010', '00010', '00010', '10010', '10010', '01100']); def('K', ['10001', '10010', '10100', '11000', '10100', '10010', '10001']); def('L', ['10000', '10000', '10000', '10000', '10000', '10000', '11111']);
  def('M', ['10001', '11011', '10101', '10101', '10001', '10001', '10001']); def('N', ['10001', '11001', '10101', '10011', '10001', '10001', '10001']); def('O', ['01110', '10001', '10001', '10001', '10001', '10001', '01110']);
  def('P', ['11110', '10001', '10001', '11110', '10000', '10000', '10000']); def('Q', ['01110', '10001', '10001', '10001', '10101', '10010', '01101']); def('R', ['11110', '10001', '10001', '11110', '10100', '10010', '10001']);
  def('S', ['01111', '10000', '10000', '01110', '00001', '00001', '11110']); def('T', ['11111', '00100', '00100', '00100', '00100', '00100', '00100']); def('U', ['10001', '10001', '10001', '10001', '10001', '10001', '01110']);
  def('V', ['10001', '10001', '10001', '10001', '10001', '01010', '00100']); def('W', ['10001', '10001', '10001', '10101', '10101', '10101', '01010']); def('X', ['10001', '10001', '01010', '00100', '01010', '10001', '10001']);
  def('Y', ['10001', '10001', '01010', '00100', '00100', '00100', '00100']); def('Z', ['11111', '00001', '00010', '00100', '01000', '10000', '11111']);
  def('0', ['01110', '10011', '10101', '10101', '11001', '10001', '01110']); def('1', ['00100', '01100', '00100', '00100', '00100', '00100', '01110']); def('2', ['01110', '10001', '00001', '00110', '01000', '10000', '11111']);
  def('3', ['11110', '00001', '00001', '01110', '00001', '00001', '11110']); def('4', ['00010', '00110', '01010', '10010', '11111', '00010', '00010']); def('5', ['11111', '10000', '11110', '00001', '00001', '10001', '01110']);
  def('6', ['01110', '10000', '10000', '11110', '10001', '10001', '01110']); def('7', ['11111', '00001', '00010', '00100', '01000', '01000', '01000']); def('8', ['01110', '10001', '10001', '01110', '10001', '10001', '01110']);
  def('9', ['01110', '10001', '10001', '01111', '00001', '00001', '01110']); def('.', ['00000', '00000', '00000', '00000', '00000', '00110', '00110']); def(':', ['00000', '00110', '00110', '00000', '00110', '00110', '00000']);
  def('-', ['00000', '00000', '00000', '01110', '00000', '00000', '00000']); def("'", ['00100', '00100', '01000', '00000', '00000', '00000', '00000']); def('!', ['00100', '00100', '00100', '00100', '00100', '00000', '00100']);
  return F; })();
function texOf(THREE, P) { const t = new THREE.DataTexture(P.d, P.W, P.H); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; }
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const shade = (c, k) => [clamp(c[0] * k), clamp(c[1] * k), clamp(c[2] * k)];

// ---------- the console starting up ----------
export function bootScreen(THREE, W = 160, Hh = 90) {
  const P = new Pix(W, Hh), tex = texOf(THREE, P);
  const update = t => { const k = Math.min(1, t / 1.6), fade = t > 2.0 ? Math.max(0, 1 - (t - 2.0) / .5) : 1, r = 6 + k * 52;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const q = Math.hypot((x - W / 2) / 1.15, y - Hh / 2) / r, g = Math.max(0, 1 - q) ** 1.8 * k * fade, ring = Math.max(0, 1 - Math.abs(q - .72) * 9) * .25 * k * fade; P.set(x, y, [clamp(8 + 230 * g + 90 * ring), clamp(9 + 238 * g + 120 * ring), clamp(14 + 255 * g + 160 * ring)]); }
    tex.needsUpdate = true; };
  update(0); return { tex, update, length: 2.5 };
}
// ---------- shared painting helpers (soft edges, felt, cardboard, thread) ----------
const hsh = (x, y) => { let h = (x | 0) * 374761393 + (y | 0) * 668265263; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
// an ellipse with a soft one-pixel edge; f(x, y, q) may return the colour per pixel (q = 0 at the middle, 1 at the rim)
function disc(P, cx, cy, rx, ry, c, a = 1, f = null) { const r = Math.min(rx, ry);
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
    const q = Math.sqrt(((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2), cov = Math.max(0, Math.min(1, (1 - q) * r + .5)); if (cov <= 0) continue;
    const cc = f ? f(x, y, q) : c; if (cc) P.set(x, y, cc, a * cov); } }
// a brush stroke that narrows from w0 to w1
function stroke(P, pts, c, w0, w1 = w0, a = 1) { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.2));
  for (let k = 0; k < n; k++) { const t = (i + k / n) / (pts.length - 1), w = w0 + (w1 - w0) * t; disc(P, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, w / 2, w / 2, c, a * .55); } } }
// a running stitch along a list of points: short dashes of thread with a little shadow under each
function stitch(P, pts, c, on = 4, off = 3) { let d = 0; for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0);
  for (let s = 0; s < L; s += .5) { if ((d + s) % (on + off) < on) { const x = x0 + (x1 - x0) * s / L, y = y0 + (y1 - y0) * s / L; P.set(x + .6, y + 1, [0, 0, 0], .18); P.set(x, y, c, .95); } } d += L; } }
const felt = (c, x, y, k = 1) => { const n = 1 + .11 * (vn(x / 2.2, y / 2.2) - .5) + .07 * (hsh(x, y) - .5) + (hsh(x >> 1, y * 3) > .985 ? .12 : 0); return shade(c, k * n); };
const card = (c, x, y, k = 1) => shade(c, k * (1 - .045 * (.5 + .5 * Math.cos(x * 6.283 / 7))) * (1 + .06 * (hsh(x, y) - .5) + .05 * (vn(x / 9, y / 5) - .5)));
const bake = (P, f) => { for (let y = 0; y < P.H; y++) for (let x = 0; x < P.W; x++) { const c = f(x, y); if (c) P.set(x, y, c, c[3] ?? 1); } };

// ---------- the craft world ----------
export function craftScreen(THREE, W = 512, Hh = 288) {
  const B = new Pix(W, Hh), P = new Pix(W, Hh), TB = new Pix(W, Hh), tex = texOf(THREE, P), u = W / 256;
  // a warm kraft-paper sky, lit by a desk lamp from the upper left, darker at the corners
  bake(B, (x, y) => { const k = y / Hh, lamp = Math.max(0, 1 - Math.hypot(x - 70 * u, y - 8 * u) / (200 * u)), vig = 1 - .22 * (((x / W - .5) * 2) ** 2 * .6 + ((y / Hh - .35) * 2) ** 2 * .4), n = (vn(x / 7, y / 7) - .5) * 9 + (hsh(x, y) - .5) * 5;
    return [clamp((228 + 26 * lamp - 26 * k) * vig + n), clamp((204 + 22 * lamp - 30 * k) * vig + n), clamp((164 + 14 * lamp - 40 * k) * vig + n * .8)]; });
  for (let i = 0; i < 700; i++) { const x = rnd() * W, y = rnd() * Hh * .7, a = rnd() * 6.28, L = 2 + rnd() * 6; B.line(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, [178, 150, 112], .22); }   // paper fibres
  // a string of little fabric flags across the top
  { const pts = []; for (let x = -4; x <= W + 4; x += 4) pts.push([x, 10 * u + 7 * u * Math.sin(Math.PI * x / W)]); stroke(B, pts, [110, 84, 60], 1.2);
    const cols = [[214, 92, 74], [236, 196, 90], [90, 160, 170], [196, 120, 170], [120, 170, 96]];
    for (let i = 0, x = 14 * u; x < W - 8 * u; i++, x += 22 * u) { const y = 10 * u + 7 * u * Math.sin(Math.PI * x / W), c = cols[i % 5], w = 8 * u, h = 13 * u;
      for (let yy = 0; yy < h; yy++) { const half = w * (1 - yy / h); for (let xx = -half; xx <= half; xx++) { const px = x + xx, py = y + yy + 1; B.set(px + 2, py + 3, [60, 40, 20], .12); } }
      for (let yy = 0; yy < h; yy++) { const half = w * (1 - yy / h); for (let xx = -half; xx <= half; xx++) { const px = x + xx, py = y + yy + 1; B.set(px, py, felt(c, px | 0, py | 0, 1.06 - yy / h * .12), Math.min(1, half - Math.abs(xx) + .5)); } }
      stitch(B, [[x - w + 3, y + 3], [x + w - 3, y + 3]], [250, 244, 226], 2, 2); } }
  // clouds of white felt, each hung on a thread, with a soft shadow on the paper and a running stitch round the edge
  for (const [cx, cy, s] of [[52 * u, 46 * u, 1.05 * u], [150 * u, 36 * u, .85 * u], [218 * u, 52 * u, .95 * u]]) {
    const lobes = [[-10, 2, 8, 6.4], [0, -3, 10, 8], [10, 1, 8, 6.4], [4, 5, 7.5, 5.6], [-5, 5, 6.5, 5.2]].map(([dx, dy, rx, ry]) => [cx + dx * s, cy + dy * s, rx * s, ry * s]);
    stroke(B, [[cx + 1, 0], [cx, cy - 10 * s]], [96, 74, 52], 1.1); disc(B, cx, cy - 10 * s, 1.4, 1.4, [96, 74, 52]);
    const qmin = (x, y) => Math.min(...lobes.map(([lx, ly, rx, ry]) => Math.hypot((x - lx) / rx, (y - ly) / ry)));
    const x0 = cx - 22 * s, x1 = cx + 22 * s, y0 = cy - 16 * s, y1 = cy + 16 * s;
    for (let y = y0 | 0; y < y1 + 8; y++) for (let x = x0 | 0; x < x1 + 8; x++) { const q = qmin(x - 4, y - 6); if (q < 1.15) B.set(x, y, [70, 50, 30], .16 * Math.min(1, (1.15 - q) * 4)); }
    for (let y = y0 | 0; y < y1; y++) for (let x = x0 | 0; x < x1; x++) { const q = qmin(x, y), edge = 1 + (hsh(x, y) - .5) * .14; if (q < edge) { const lit = 1.04 - .1 * (y - cy) / (10 * s) - .05 * (x - cx) / (20 * s) - (q > .8 ? (q - .8) * .35 : 0); B.set(x, y, felt([246, 243, 234], x, y, lit), Math.min(1, (edge - q) * 8)); } }
    for (const [lx, ly, rx, ry] of lobes) { const pts = []; for (let a = 0; a <= 6.3; a += .12) { const x = lx + Math.cos(a) * rx * .8, y = ly + Math.sin(a) * ry * .8; if (lobes.every(o => o === lobes.find(l => l[0] === lx && l[1] === ly) || Math.hypot((x - o[0]) / o[2], (y - o[1]) / o[3]) > .8)) pts.push([x, y]); else if (pts.length > 1) { stitch(B, pts.splice(0), [200, 188, 170], 2.5, 2.5); } else pts.length = 0; } if (pts.length > 1) stitch(B, pts, [200, 188, 170], 2.5, 2.5); } }
  // a felt sun: a soft glow, a blanket stitch round it, short rays of thread
  { const sx = 118 * u, sy = 40 * u, r = 12 * u; disc(B, sx, sy, r * 2.2, r * 2.2, [255, 226, 150], .22); disc(B, sx + 3, sy + 4, r, r, [90, 60, 20], .18);
    disc(B, sx, sy, r, r, null, 1, (x, y, q) => felt([248, 188, 66], x, y, 1.08 - .12 * q - .06 * (y - sy) / r));
    for (let a = 0; a < 6.28; a += .26) { stroke(B, [[sx + Math.cos(a) * r * .78, sy + Math.sin(a) * r * .78], [sx + Math.cos(a) * r * 1.02, sy + Math.sin(a) * r * 1.02]], [176, 104, 34], 1.1); }
    for (let a = .13; a < 6.28; a += .52) stroke(B, [[sx + Math.cos(a) * r * 1.3, sy + Math.sin(a) * r * 1.3], [sx + Math.cos(a) * r * 1.75, sy + Math.sin(a) * r * 1.75]], [236, 160, 60], 2, 1); }
  // layered hills: a soft shadow on whatever is behind, then the layer itself
  const layer = (topF, col, kind, haze = 0) => {
    for (let x = 0; x < W; x++) { const st = topF(x - 5 * u) + 3 * u; for (let y = Math.max(0, st - 10 * u) | 0; y < Hh; y++) B.set(x, y, [40, 26, 14], y >= st ? .26 : .26 * (1 - (st - y) / (10 * u))); }
    for (let x = 0; x < W; x++) { const top = topF(x) + (kind === 'felt' ? (hsh(x, 7) - .5) * 1.2 : 0);
      for (let y = Math.max(0, top - 1) | 0; y < Hh; y++) { const d = y - top, cov = Math.min(1, d + 1); if (cov <= 0) continue;
        let c = kind === 'felt' ? felt(col, x, y, 1.06 - d / (260 * u)) : card(col, x, y, 1 - d / (300 * u));
        if (kind === 'card' && d < 4 * u) { const p = (x % (7 * u)) / (7 * u), arc = 2.6 * u * Math.sin(p * Math.PI); c = shade(col, 1.2); if (Math.abs(d - (3.6 * u - arc)) < .8) c = shade(col, .82); }   // the cut edge shows the corrugation
        if (haze) c = mix(c, [226, 206, 172], haze); B.set(x, y, c, cov); }
      if (kind === 'felt' && x % (6 * u) < 3.5 * u) { B.set(x, top + 5 * u, [232, 240, 206], .9); B.set(x + .6, top + 5 * u + 1, [0, 0, 0], .15); } } };
  layer(x => 70 * u - 12 * u * Math.sin(x / u * .03 + 1) - 5 * u * Math.sin(x / u * .071 + 2.2), [184, 140, 94], 'card', .28);
  layer(x => 86 * u - 9 * u * Math.sin(x / u * .045 + 3) - 4 * u * Math.sin(x / u * .11 + 1.4), [156, 114, 74], 'card');
  layer(x => 100 * u - 6 * u * Math.sin(x / u * .06 + 5) - 2.5 * u * Math.sin(x / u * .14), [124, 162, 92], 'felt');
  // little felt trees on the felt hill: a stitched trunk and a round top
  for (const [tx, s] of [[24, 1], [196, .8], [232, 1.1]]) { const X = tx * u, top = 100 * u - 6 * u * Math.sin(tx * .06 + 5) - 2.5 * u * Math.sin(tx * .14), r = 9 * u * s;
    B.rect(X - 1.5 * u, top - 10 * u * s, 3 * u, 12 * u * s, [130, 92, 58]); disc(B, X + 3, top - 14 * u * s + 4, r, r * .95, [40, 30, 10], .2);
    disc(B, X, top - 14 * u * s, r, r * .95, null, 1, (x, y, q) => felt([92, 150, 78], x, y, 1.1 - .2 * q - .08 * (y - top + 14 * u * s) / r));
    const pts = []; for (let a = 0; a <= 6.3; a += .15) pts.push([X + Math.cos(a) * r * .78, top - 14 * u * s + Math.sin(a) * r * .74]); stitch(B, pts, [210, 232, 180], 2, 2); }
  // the felt ground: a soft line where it meets the hill, a zigzag stitch, buttons, felt flowers, stickers
  const G = 112 * u;
  for (let x = 0; x < W; x++) for (let y = G - 6 * u; y < G; y++) B.set(x, y, [40, 26, 14], .3 * (y - G + 6 * u) / (6 * u));
  bake(B, (x, y) => y >= G ? felt([108, 146, 76], x, y, 1.08 - (y - G) / (110 * u)) : null);
  { const pts = []; for (let x = -4; x < W + 4; x += 3 * u) pts.push([x, G + 3 * u + ((x / (3 * u)) % 2 ? 2.5 * u : 0)]); stitch(B, pts, [226, 236, 190], 100, 0); }
  for (const [x, y, r, c] of [[30, 124, 4.5, [200, 70, 60]], [92, 132, 3.5, [70, 110, 190]], [182, 127, 4.5, [230, 196, 80]], [238, 136, 3.5, [160, 90, 170]], [66, 139, 3, [236, 236, 228]]].map(([x, y, r, c]) => [x * u, y * u, r * u, c])) {
    disc(B, x + 2, y + 3, r, r, [20, 30, 10], .3); disc(B, x, y, r, r, null, 1, (px, py, q) => shade(c, q > .78 ? .78 : 1.08 - .12 * (py - y) / r)); disc(B, x, y, r * .62, r * .62, null, 1, (px, py, q) => shade(c, .94 - .08 * (py - y) / r));
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) disc(B, x + dx * r * .26, y + dy * r * .26, r * .12, r * .12, shade(c, .4));
    stroke(B, [[x - r * .26, y - r * .26], [x + r * .26, y + r * .26]], [240, 236, 220], 1); stroke(B, [[x + r * .26, y - r * .26], [x - r * .26, y + r * .26]], [240, 236, 220], 1); disc(B, x - r * .45, y - r * .5, r * .2, r * .12, [255, 255, 255], .5); }
  for (const [fx, fy, c] of [[48, 120, [240, 140, 160]], [140, 136, [250, 220, 120]], [212, 122, [150, 190, 240]]].map(([a, b, c]) => [a * u, b * u, c])) {
    for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57, px = fx + Math.cos(a) * 3.6 * u, py = fy + Math.sin(a) * 3.6 * u; disc(B, px + 1.5, py + 2, 2.8 * u, 2.8 * u, [20, 30, 10], .2); disc(B, px, py, 2.8 * u, 2.8 * u, null, 1, (x, y, q) => felt(c, x, y, 1.05 - .15 * q)); }
    disc(B, fx, fy, 1.9 * u, 1.9 * u, [246, 200, 70]); disc(B, fx - .6 * u, fy - .7 * u, .6 * u, .5 * u, [255, 250, 220], .7); }
  const star = (cx, cy, r, c) => { const inside = (x, y, rr) => { const a = Math.atan2(y - cy, x - cx); return Math.hypot(x - cx, y - cy) <= rr * (.56 + .44 * Math.abs(Math.cos(a * 2.5 + 1.57 * 0))); };
    for (let y = cy - r * 1.4 | 0; y < cy + r * 1.4 + 4; y++) for (let x = cx - r * 1.4 | 0; x < cx + r * 1.4 + 4; x++) { if (inside(x - 2, y - 3, r + 2)) B.set(x, y, [20, 20, 10], .2); }
    for (let y = cy - r * 1.4 | 0; y < cy + r * 1.4; y++) for (let x = cx - r * 1.4 | 0; x < cx + r * 1.4; x++) { if (inside(x, y, r + 2)) B.set(x, y, inside(x, y, r) ? shade(c, 1.06 - .14 * (y - cy) / r + (x - cx + y - cy < -r * .4 && x - cx + y - cy > -r * .7 ? .18 : 0)) : [252, 252, 248]); } };
  star(206 * u, 72 * u, 6.5 * u, [240, 196, 56]); star(26 * u, 62 * u, 5.5 * u, [110, 196, 220]); star(246 * u, 98 * u, 4.5 * u, [240, 126, 160]);
  // a cardboard plank on two cotton reels
  { const x0 = 140 * u, x1 = 182 * u, y0 = 90 * u;
    disc(B, (x0 + x1) / 2 + 3 * u, G + 1 * u, 26 * u, 3 * u, [20, 30, 10], .28);
    for (const X of [147 * u, 175 * u]) { const w = 5 * u, top = y0 + 5 * u, bot = G + 1 * u; B.rect(X - w + 2, top + 3, 2 * w, bot - top, [40, 30, 20], .2);
      for (let y = top | 0; y < bot; y++) for (let x = X - w + 1.5 * u | 0; x < X + w - 1.5 * u; x++) { const k = 1 - .25 * Math.abs(x - X) / w; B.set(x, y, shade((y >> 1) % 2 ? [196, 70, 72] : [214, 84, 84], k)); }
      for (const y of [top, bot - 2 * u]) for (let yy = 0; yy < 2 * u; yy++) for (let x = X - w | 0; x < X + w; x++) B.set(x, y + yy, card([214, 182, 136], x, y + yy, 1 - .2 * Math.abs(x - X) / w)); }
    for (let x = x0 - 4 | 0; x < x1 + 4; x++) B.set(x + 3, y0 + 6 * u + 2, [30, 20, 10], .25);
    for (let y = y0 | 0; y < y0 + 6 * u; y++) for (let x = x0 | 0; x < x1; x++) { const d = y - y0; let c = card([200, 156, 104], x, y, 1.02 - d / (30 * u)); if (d < 2 * u) c = shade(c, 1.12); B.set(x, y, c); }
    for (let x = x0 | 0; x < x1; x++) { const p = (x % (7 * u)) / (7 * u); B.set(x, y0 + 6 * u - 1 - 2 * u * Math.sin(p * Math.PI), [120, 84, 50], .8); } }
  // the title, the game's name in plain text, stitched in felt dots on a hanging cardboard tag
  TB.copy(B); TB.rect(0, 0, W, Hh, [26, 18, 12], .38);
  { const title = 'LITTLEBIGPLANET', sc = 4 * u / 2, tw = TB.width(title, sc), tx = (W - tw) / 2, ty = 52 * u, pw = tw + 24 * u, ph = 7 * sc + 22 * u, px = (W - pw) / 2, py = ty - 11 * u;
    for (const X of [px + 20 * u, px + pw - 20 * u]) stroke(TB, [[X, 0], [X, py + 4]], [110, 84, 60], 1.2);
    for (let y = py | 0; y < py + ph + 6; y++) for (let x = px | 0; x < px + pw + 6; x++) TB.set(x, y, [10, 6, 2], .3 * Math.min(1, (y - py) / 6) * Math.min(1, (x - px) / 6));
    for (let y = py | 0; y < py + ph; y++) for (let x = px | 0; x < px + pw; x++) { const e = Math.min(x - px, px + pw - x, y - py, py + ph - y); TB.set(x, y, card([206, 166, 114], x, y, e < 3 * u ? 1.14 : 1.02 - (y - py) / (ph * 6)), Math.min(1, e + .5)); }
    const sp = []; for (let x = px + 6 * u; x < px + pw - 6 * u; x += 1) sp.push([x, py + 5 * u]); stitch(TB, sp, [250, 240, 220], 3, 3); stitch(TB, sp.map(([x]) => [x, py + ph - 5 * u]), [250, 240, 220], 3, 3);
    const cols = [[226, 96, 70], [246, 196, 72], [86, 170, 176], [206, 112, 168], [118, 176, 92]]; let cx = tx, i = 0;
    for (const ch of title) { const g = FONT[ch], c = cols[i++ % 5]; for (let r = 0; r < 7; r++) for (let k = 0; k < 5; k++) if (g[r] >> (4 - k) & 1) { const x = cx + k * sc + sc / 2, y = ty + r * sc + sc / 2; disc(TB, x + 1.2, y + 1.6, sc * .58, sc * .58, [30, 16, 6], .35); disc(TB, x, y, sc * .58, sc * .58, null, 1, (X, Y, q) => felt(c, X, Y, 1.12 - .3 * q - .1 * (Y - y) / sc)); } cx += 6 * sc; } }
  const press = 'PRESS START', psc = u, pwid = TB.width(press, psc);
  // two fabric figures of my own: a round knitted orange one with a scarf, and a smaller teal one in a pompom hat that follows
  const figure = (x, y, o) => { const { body, trim, small, ph, look, wave, hop, t } = o, s = (small ? 1.42 : 1.8) * u, r = 7 * s, c = Math.cos(ph), sq = Math.max(0, -Math.sin(ph * 2)) * .06;
    const by = y - r - 3 * s - Math.abs(Math.sin(ph)) * 2.2 * u - hop, rx = r * (1 + sq), ry = r * 1.08 * (1 - sq);
    disc(P, x + 2 * u, y + 1 * u, r * 1.05 * (1 - hop / (40 * u)), 2.6 * u, [24, 40, 12], .32);   // shadow on the felt
    for (const [lx, k] of [[-3, c], [3, -c]]) { const fx = x + lx * s * .9 + k * 2.2 * u, fy = y - 1.6 * s - hop - Math.max(0, k) * 1.6 * u; disc(P, fx, fy, 2.4 * s, 1.7 * s, null, 1, (X, Y, q) => felt(shade(body, .72), X, Y, 1.05 - .2 * q)); }   // stubby feet
    if (!small) { const fl = Math.sin(t * 9) * 2 * u; stroke(P, [[x - r * .7, by + r * .35], [x - r * 1.25, by + r * .55 + fl * .3], [x - r * 1.7, by + r * .5 + fl]], trim, 3.6 * u, 2.6 * u, 1); }   // scarf tail, flapping behind
    disc(P, x, by, rx, ry, null, 1, (X, Y, q) => { const lit = 1.1 - .22 * (Y - by) / ry - .1 * (X - x) / rx - (q > .82 ? (q - .82) * 1.2 : 0), knit = ((Y >> 1) + ((X >> 1) % 2)) % 2 ? .965 : 1.02; return felt(body, X, Y, lit * knit); });
    const seam = []; for (let a = -1.9; a <= 1.9; a += .1) seam.push([x - rx * .1 + Math.sin(a) * rx * .2, by + Math.cos(a) * ry * .92 * (a < 0 ? -1 : 1) * 0 + a / 1.9 * ry * .9]); stitch(P, seam, shade(body, .7), 2, 2);   // a seam down the middle
    const ex = look < 0 ? -1 : 1, blink = (t % 3.4) < .12;
    for (const [dx, rr] of [[1.6, 1.75], [5, 1.55]]) { const X = x + dx * s * ex, Y = by - 2.2 * s; if (blink) { stroke(P, [[X - rr * s, Y], [X + rr * s, Y]], [36, 30, 30], 1.4); continue; }
      disc(P, X + .6, Y + 1, rr * s, rr * s, [0, 0, 0], .25); disc(P, X, Y, rr * s, rr * s, [38, 34, 36]); disc(P, X - rr * s * .32, Y - rr * s * .35, rr * s * .3, rr * s * .26, [250, 250, 250], .85);
      for (const d of [-.3, .3]) disc(P, X + d * rr * s, Y + rr * s * .25, .45 * u, .45 * u, [90, 84, 86]); }   // button eyes with two holes
    { const pts = []; for (let a = -.9; a <= .9; a += .15) pts.push([x + (3.2 + Math.sin(a) * 2.6) * s * ex, by + 1.4 * s + Math.cos(a) * 1.2 * s - 1.2 * s]); stitch(P, pts, shade(body, .45), 1.6, 1.2); }   // a stitched smile
    const arm = (side, up) => { const ax = x + side * rx * .92, ay = by + ry * .2, sw = up ? 0 : c * side; const hx = ax + side * 3.4 * s + sw * 1.4 * u, hy = up ? ay - 7 * s - Math.sin(t * 14) * 2 * u : ay + 2 * s; stroke(P, [[ax, ay], [hx, hy]], shade(body, .9), 3.2 * u, 3.2 * u); disc(P, hx, hy, 2.1 * s, 2 * s, null, 1, (X, Y, q) => felt(trim, X, Y, 1.08 - .2 * q)); };
    arm(-ex, false); arm(ex, wave && !small);
    if (small) { const hy = by - ry * .8; disc(P, x, hy, rx * .98, ry * .62, null, 1, (X, Y, q) => Y > hy + ry * .2 ? null : felt(trim, X, Y, (((X / u) | 0) % 3 ? 1.04 : .9) * (1.08 - .14 * q)));   // a ribbed hat
      for (let X = x - rx * .95; X < x + rx * .95; X += 1) for (let k = 0; k < 2.4 * u; k++) P.set(X, hy + ry * .14 + k, felt(shade(trim, .92), X | 0, k | 0, 1), Math.min(1, rx * .95 - Math.abs(X - x)));   // the brim
      const lag = Math.sin(ph - .9) * 1.5 * u + Math.max(0, hop * .15); disc(P, x + 1, hy - ry * .62 - 1.5 * s + lag + 2, 2.8 * s, 2.8 * s, [0, 0, 0], .2);
      disc(P, x, hy - ry * .62 - 1.5 * s + lag, 2.8 * s, 2.8 * s, null, 1, (X, Y, q) => q > .82 + (hsh(X, Y) - .5) * .3 ? null : felt([250, 248, 240], X, Y, 1.08 - .2 * q)); }   // the pompom, bouncing a beat late
    else { const sy = by + ry * .36; for (let X = x - rx * .96; X < x + rx * .96; X++) { const top = sy - 1.6 * u + Math.sin(X * .4) * .4; for (let Y = top; Y < sy + 3.2 * u; Y++) P.set(X, Y, felt(shade(trim, (X | 0) % (4 * u) < 2 * u ? 1.04 : .9), X | 0, Y | 0, 1.04 - (Y - top) / (12 * u)), Math.min(1, rx * .96 - Math.abs(X - x) + .3)); } }   // the scarf
  };
  // the walk: steady, then the orange one stops, looks back and waves, the teal one hops twice, and on they go
  const update = t => { const showTitle = t < 2.6, a = t < 2.2 ? 1 : Math.max(0, 1 - (t - 2.2) / .4);
    if (!showTitle) P.copy(B); else if (a >= 1) P.copy(TB); else { const d = P.d, b = B.d, tb = TB.d; for (let i = 0; i < d.length; i++) d[i] = b[i] + (tb[i] - b[i]) * a; }
    const T = Math.max(0, t - 1.2), cyc = Math.floor(T / 14), m = T % 14, v = 17 * u, walkT = cyc * 12 + Math.min(m, 9) + Math.max(0, m - 11), walking = m < 9 || m > 11;
    const x1 = ((54 * u + walkT * v) % (W + 130 * u)) - 60 * u, x2 = x1 - 40 * u, ph = walkT * 7.5, hopT = m - 9.3, hop = walking ? 0 : Math.max(0, Math.sin(Math.min(Math.max(hopT, 0), 1.6) * Math.PI / .8)) * 9 * u;
    figure(x2, G + 13 * u, { body: [78, 168, 170], trim: [236, 120, 132], small: true, ph: walking ? ph + 1.2 : 0, look: 1, wave: false, hop, t: t + 1.7 });
    figure(x1, G + 10 * u, { body: [234, 128, 54], trim: [178, 48, 62], small: false, ph: walking ? ph : 0, look: walking ? 1 : -1, wave: !walking, hop: 0, t });
    if (showTitle && t > .8) P.text(press, (W - pwid) / 2, 104 * u, psc, [250, 238, 214], a * (Math.floor(t * 2) % 2 ? .45 : .95));
    tex.needsUpdate = true; };
  update(0); return { tex, update };
}
// ---------- the painted jungle (flashback) ----------
export function jungleScreen(THREE, W = 512, Hh = 288) {
  const B = new Pix(W, Hh), P = new Pix(W, Hh), tex = texOf(THREE, P), u = W / 256, EDGE = 196 * u, G = 108 * u;
  bake(B, (x, y) => { const k = y / Hh, n = (vn(x / 14, y / 10) - .5) * 8; return mix([116, 206, 238], [214, 242, 214], k).map(v => clamp(v + n)); });
  disc(B, 200 * u, 26 * u, 34 * u, 34 * u, [255, 250, 214], .25); disc(B, 200 * u, 26 * u, 15 * u, 15 * u, [255, 248, 206], .95);   // a soft sun
  for (const [cx, cy, s] of [[40, 24, 1], [120, 14, .8], [250, 40, .7]]) for (const [dx, dy, r] of [[-8, 2, 7], [0, -2, 9], [9, 1, 7], [3, 4, 7]]) disc(B, (cx + dx * s) * u, (cy + dy * s) * u, r * s * u * 1.3, r * s * u * .8, [250, 252, 250], .75);
  // a palm: a leaning, ringed trunk, and fronds that arch and droop, each a midrib with many narrow leaflets
  const palm = (bx, by, h, lean, sc, haze) => { const top = [bx + lean, by - h], pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push([bx + lean * t * t, by - h * t]); }
    const col = c => haze ? mix(c, [150, 200, 196], haze) : c;
    for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], w = (5.2 - 2.2 * i / 12) * sc; stroke(B, [pts[i], pts[i + 1]], col([118, 88, 58]), w, w); stroke(B, [[x0 - w * .3, y0], [x0 + w * .3, y0 - 1]], col([82, 60, 40]), 1.2, 1.2); }   // trunk rings
    for (const [dx, dy] of [[-2, 2], [2, 3], [0, 4]]) disc(B, top[0] + dx * sc, top[1] + dy * sc, 2.4 * sc, 2.4 * sc, col([96, 70, 40]));   // coconuts
    for (let f = 0; f < 9; f++) { const ang = -Math.PI + f * Math.PI / 8 + (hsh(f, bx) - .5) * .3, L = (24 + hsh(bx, f) * 8) * sc * (f === 0 || f === 8 ? .85 : 1), dir = Math.cos(ang);
      const rib = []; for (let k = 0; k <= 14; k++) { const t = k / 14; rib.push([top[0] + dir * L * t, top[1] + Math.sin(ang) * L * t * .55 + L * .55 * t * t * (.5 + .5 * Math.abs(dir))]); }
      for (let k = 1; k < rib.length; k++) { const t = k / 14, [x, y] = rib[k], [px, py] = rib[k - 1], nx = -(y - py), ny = x - px, nl = Math.hypot(nx, ny) || 1, ll = (1 - t * .7) * 9 * sc * (k < 3 ? .5 : 1);
        for (const side of [-1, 1]) { const ex = x + side * nx / nl * ll + (x - px) * 1.6, ey = y + side * ny / nl * ll + Math.abs(ll) * .55 + (y - py) * 1.6, shadeK = side > 0 ? .8 : 1.05;
          stroke(B, [[x, y], [(x + ex) / 2, (y + ey) / 2 + .6 * sc], [ex, ey]], col(shade([62, 150, 70], shadeK * (1.05 - t * .2))), 1.9 * sc, .5); } }
      stroke(B, rib, col([70, 120, 52]), 1.3 * sc, .6); stroke(B, rib.slice(0, 8), col([150, 210, 120]), .6 * sc, .3, .8); } };
  for (let i = 0; i < 7; i++) palm((14 + i * 38 + hsh(i, 1) * 12) * u, 82 * u, (34 + hsh(i, 2) * 12) * u, (hsh(i, 3) - .5) * 18 * u, .62 * u, .45);   // far palms, hazy
  bake(B, (x, y) => { const h1 = (70 + 10 * Math.sin(x / u * .04) + 6 * Math.sin(x / u * .11 + 2)) * u + (vn(x / 6, 1) - .5) * 4 * u; return y >= h1 ? mix([70, 150, 120], [40, 110, 90], (y - h1) / (60 * u)).map(v => clamp(v + (vn(x / 3, y / 3) - .5) * 14)).concat(Math.min(1, y - h1 + 1)) : null; });   // the far jungle
  for (let i = 0; i < 6; i++) palm((10 + i * 44 + hsh(i, 9) * 14) * u, 112 * u, (52 + hsh(i, 8) * 18) * u, (hsh(i, 7) - .5) * 26 * u, u, 0);
  for (let i = 0; i < 8; i++) { const x = (8 + hsh(i, 21) * 250) * u, L = (24 + hsh(i, 22) * 40) * u, pts = []; for (let y = 0; y <= L; y += 2) pts.push([x + Math.sin(y * .1) * 3 * u, y]); stroke(B, pts, [52, 118, 60], 1.6 * u, 1.2 * u);
    for (let y = 8; y < L; y += 9 * u) { const px = x + Math.sin(y * .1) * 3 * u, s = (y / u | 0) % 2 ? 1 : -1; stroke(B, [[px, y], [px + s * 4 * u, y + 2 * u], [px + s * 6 * u, y + 4 * u]], [86, 172, 82], 2.4 * u, .6); } }   // vines with leaves
  bake(B, (x, y) => { if (x >= EDGE || y < G - 2) return null; const n = (vn(x / 3, y / 3) - .5) * 16; return (y < G + 5 * u ? mix([110, 196, 80], [80, 160, 60], (y - G) / (5 * u)) : mix([158, 116, 74], [108, 74, 48], (y - G) / (36 * u))).map(v => clamp(v + n)); });   // grassy ground, cut off at the edge
  for (let x = 0; x < EDGE; x += 2) { const h = (3 + hsh(x, 3) * 4) * u; stroke(B, [[x, G + 2], [x + (hsh(x, 4) - .5) * 3 * u, G - h]], mix([70, 160, 60], [130, 210, 100], hsh(x, 5)), 1.2 * u, .4); }
  for (let y = G; y < Hh; y++) for (let k = 0; k < 2 * u; k++) B.set(EDGE + k, y, [70, 50, 34]);
  bake(B, (x, y) => x > EDGE + 2 * u && y >= G + 8 * u ? mix([60, 130, 110], [20, 60, 70], (y - G) / (40 * u)) : null);   // the drop beyond
  for (const [x, y, c] of [[40, 90, [240, 90, 120]], [70, 96, [250, 200, 70]], [150, 86, [180, 110, 230]], [120, 100, [250, 140, 70]]]) { for (let k = 0; k < 5; k++) { const a = k * 1.2566; disc(B, (x + Math.cos(a) * 3) * u, (y + Math.sin(a) * 3) * u, 2.6 * u, 2.6 * u, null, 1, (X, Y, q) => shade(c, 1.08 - .25 * q)); } disc(B, x * u, y * u, 1.6 * u, 1.6 * u, [255, 236, 170]); }   // big flowers
  for (const [x, flip] of [[0, 1], [W, -1]]) for (let k = 0; k < 3; k++) { const bx = x + flip * (6 + k * 10) * u, by = Hh + 4, a = -1.25 + k * .3, L = (40 + k * 6) * u, tip = [bx + flip * Math.cos(a + .6) * L * .5, by + Math.sin(a) * L];
    for (let s = 0; s <= 1; s += .02) { const px = bx + (tip[0] - bx) * s, py = by + (tip[1] - by) * s, w = Math.sin(s * Math.PI) * 9 * u; disc(B, px, py, w, w * .55, null, 1, (X, Y, q) => shade([46, 128, 64], 1.1 - .3 * q + .1 * Math.sin((X + Y) * .3))); } stroke(B, [[bx, by], tip], [110, 186, 100], 1 * u, .4); }   // big leaves at the bottom corners
  // three small figures of my own: round heads, no arms, floating hands, in three colours
  const kid = (x, y, body, step, fall) => { if (!fall) disc(P, x, G + 1.5 * u, 5.5 * u, 1.6 * u, [40, 70, 30], .32);
    disc(P, x, y - 8 * u, 4.2 * u, 4.6 * u, null, 1, (X, Y, q) => shade([250, 220, 190], 1.06 - .2 * q)); disc(P, x + 1.6 * u, y - 9 * u, .9 * u, 1.2 * u, [30, 30, 40]); disc(P, x - .8 * u, y - 9 * u, .9 * u, 1.2 * u, [30, 30, 40]);
    disc(P, x, y - 2 * u, 3.6 * u, 3.1 * u, null, 1, (X, Y, q) => shade(body, 1.08 - .25 * q)); for (const [dx, dy] of [[6, step ? -2 : -4], [-5, step ? -3 : -1]]) disc(P, x + dx * u, y + dy * u, 1.7 * u, 1.7 * u, null, 1, (X, Y, q) => shade([252, 252, 252], 1.02 - .15 * q));   // gloves, floating
    disc(P, x + (step ? 2 : -2) * u, y + 2 * u, 2.1 * u, 1.3 * u, shade(body, .7)); disc(P, x + (step ? -2 : 2) * u, y + 2 * u, 2.1 * u, 1.3 * u, shade(body, .7)); disc(P, x, y - 13 * u, 3.2 * u, 1.6 * u, shade(body, 1.1)); };   // shoes, a hat
  const update = t => { P.copy(B); const st = Math.floor(t * 8) % 2;
    // the two follow steadily; the lead one runs ahead from about 3 s, reaches the edge and drops off it
    const a = Math.min(EDGE - 34 * u, (20 + t * 14) * u), b = a - 18 * u, lead = t < 3 ? a + 20 * u : Math.min(EDGE + 6 * u, a + 20 * u + (t - 3) * 40 * u), fall = lead >= EDGE + 6 * u ? (t - 3 - (EDGE + 6 * u - a - 20 * u) / (40 * u)) : 0;
    kid(b, G, [120, 90, 200], st, false); kid(a, G, [70, 170, 220], 1 - st, false);
    if (fall < 1.6) kid(lead, G + Math.max(0, fall) ** 2 * 60 * u, [230, 90, 80], st, fall > 0);
    tex.needsUpdate = true; };
  update(0); return { tex, update };
}
// ---------- his game library (PC and laptop) ----------
export function libraryTex(THREE, W = 256, Hh = 160) {
  const P = new Pix(W, Hh), bg = [22, 27, 36], side = [30, 36, 48], txt = [200, 208, 220], dim = [120, 130, 146], acc = [102, 192, 244];
  P.rect(0, 0, W, Hh, bg); P.rect(0, 0, W, 14, [16, 20, 28]);
  let x = 6; for (const m of ['STORE', 'LIBRARY', 'FRIENDS']) { x += P.text(m, x, 4, 1, m === 'LIBRARY' ? acc : dim) + 10; }
  P.rect(W - 60, 3, 54, 8, [40, 48, 62]); P.text('SEARCH', W - 56, 4, 1, [90, 100, 116]);
  P.rect(0, 14, 62, Hh - 14, side); P.text('GAMES', 5, 19, 1, txt); P.line(5, 28, 56, 28, [50, 58, 74]);
  const names = ['TIDELINE', 'IRONWAKE', 'LANTERN', 'MOONLIT', 'RIDGEWAY', 'NIGHTOWL', 'COPPER', 'TIDEPOOL', 'HOLLOW', 'SALTROAD', 'SIGNAL', 'EMBERS'];
  names.forEach((n, i) => { const y = 33 + i * 10; if (i === 0) P.rect(1, y - 2, 60, 10, [44, 62, 86]); P.rect(5, y, 6, 6, [[90, 140, 170], [170, 90, 70], [210, 170, 80], [120, 110, 190], [80, 150, 110], [70, 80, 120]][i % 6]); P.text(n, 14, y, 1, i === 0 ? [235, 240, 248] : dim); });
  // the selected game: a wide banner of my own (a shoreline at dusk), its name, a green play button, a little row of facts
  for (let y = 16; y < 76; y++) for (let x2 = 64; x2 < W - 2; x2++) { const k = (y - 16) / 60, sea = y > 50 + 3 * Math.sin(x2 * .07); P.set(x2, y, sea ? mix([40, 70, 110], [20, 40, 70], (y - 50) / 26) : mix([250, 170, 120], [120, 90, 160], k)); }
  P.ell(200, 46, 9, 9, [255, 226, 170], 1, .4); for (let x2 = 64; x2 < W - 2; x2++) { const h = 50 - 10 * Math.max(0, Math.sin((x2 - 64) * .05)) - 6 * Math.max(0, Math.sin(x2 * .13)); for (let y = h | 0; y < 52; y++) P.set(x2, y, [40, 34, 56]); }
  P.rect(64, 60, W - 66, 16, [0, 0, 0], .35); P.text('TIDELINE', 70, 64, 2, [250, 248, 240]);
  P.rect(70, 82, 38, 12, [92, 180, 60]); P.text('PLAY', 77, 85, 1, [250, 255, 245]); P.text('LAST PLAYED TODAY', 116, 82, 1, dim); P.text('42 HRS', 116, 90, 1, dim);
  // covers of other games, invented, in a row
  const cov = [[[60, 90, 150], [230, 200, 120]], [[150, 60, 60], [240, 220, 200]], [[40, 110, 90], [200, 240, 200]], [[90, 70, 140], [250, 200, 230]], [[180, 120, 50], [60, 40, 30]]];
  cov.forEach(([c1, c2], i) => { const x0 = 66 + i * 37, y0 = 104; for (let y = 0; y < 46; y++) for (let x2 = 0; x2 < 32; x2++) P.set(x0 + x2, y0 + y, mix(c1, shade(c1, .55), y / 46)); P.ell(x0 + 16, y0 + 18, 8 + (i % 3) * 2, 8, c2, .85); P.rect(x0 + 3, y0 + 36, 26, 3, c2, .8); });
  P.text('RECENT', 66, 96, 1, txt);
  return texOf(THREE, P);
}
// ---------- a game case: its cover drawn from the same art, and the name in plain text ----------
export function caseTex(THREE, kind) {
  const P = new Pix(96, 128), src = kind === 'craft' ? craftScreen(THREE) : jungleScreen(THREE); src.update(kind === 'craft' ? 4 : 1.5);
  const S = { W: src.tex.image.width, H: src.tex.image.height, d: src.tex.image.data }, f = S.W / 256;
  for (let y = 0; y < 128; y++) for (let x = 0; x < 96; x++) { const sx = Math.min(S.W - 1, (70 + x * 1.2) * f | 0), sy = Math.min(S.H - 1, y * 1.1 * f | 0), o = ((S.H - 1 - sy) * S.W + sx) * 4; P.set(x, y, [S.d[o], S.d[o + 1], S.d[o + 2]]); }
  P.rect(0, 0, 96, 12, kind === 'craft' ? [40, 60, 120] : [20, 20, 22]);   // a plain banner across the top of the case
  const name = kind === 'craft' ? 'LITTLEBIGPLANET' : 'RAYMAN', sc = kind === 'craft' ? 1 : 2, w = P.width(name, sc);
  P.rect((96 - w) / 2 - 3, 98, w + 6, 7 * sc + 6, [0, 0, 0], .5); P.text(name, (96 - w) / 2, 101, sc, [250, 248, 240]);
  return texOf(THREE, P);
}
