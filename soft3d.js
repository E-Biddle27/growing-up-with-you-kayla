// Soft things: terry towels, folded stacks, cloth that hangs over furniture, and Jack.
// Everything is built in code (no image files). Cloth and fur carry their own texture coordinates,
// so nothing swims when it is carried.

/* ---------- helpers ---------- */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
function wave(x, y, s) { return (Math.sin(x * 7.1 + s) + Math.sin(x * 13.7 + y * 5.3 + s * 2.1) * .6 + Math.sin(y * 9.7 - x * 4.1 + s * 3.7) * .5) / 2.1; }

/* ---------- terry cloth ---------- */
const CACHE = {};
function terry(THREE) {
  if (CACHE.terry) return CACHE.terry;
  const n = 128, C = 16, col = new Uint8Array(n * n * 4), bmp = new Uint8Array(n * n * 4), jit = Array.from({ length: C * C }, () => [rnd() - .5, rnd() - .5, rnd()]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {   // rows of small loops, each a little off its place
    let h = 0; const u = x / n * C, v = y / n * C;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const ci = Math.floor(u) + i, cj = Math.floor(v) + j, J = jit[((cj % C + C) % C) * C + ((ci % C + C) % C)];
      const dx = u - ci - .5 - J[0] * .5, dy = v - cj - .5 - J[1] * .5, r = Math.hypot(dx * 1.25, dy * .95); h = Math.max(h, (1 - r / .72) * (.75 + .25 * J[2]));
    }
    h = Math.max(0, h); const i = (y * n + x) * 4, c = 255 * (.87 + .13 * Math.pow(h, .6)); col[i] = col[i + 1] = col[i + 2] = c; bmp[i] = bmp[i + 1] = bmp[i + 2] = 255 * h; col[i + 3] = bmp[i + 3] = 255;
  }
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return CACHE.terry = { map: mk(col, true), bump: mk(bmp) };
}
const TILE = .048;   // meters of cloth per texture tile: loops about 3 mm across, big enough to read on a phone
function terryMat(THREE) {   // one material for all towels: the color sits in the cloth itself
  if (CACHE.tm) return CACHE.tm; const t = terry(THREE);
  return CACHE.tm = new THREE.MeshStandardMaterial({ roughness: 1, map: t.map, bumpMap: t.bump, bumpScale: 1.2, vertexColors: true });
}

// a sheet of cloth with real thickness: P(u,v) gives a point, u across (0..1), v along (0..1); the outside is dP/du x dP/dv
function sheet(THREE, P, nu, nv, W, L, th, color, shade = () => 1) {
  const K = new THREE.Color(color);
  const pos = [], uv = [], col = [], idx = [], pt = [], nr = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), at = (i, j) => pt[j * (nu + 1) + i];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pt.push(new THREE.Vector3(...P(i / nu, j / nv)));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    a.subVectors(at(Math.min(nu, i + 1), j), at(Math.max(0, i - 1), j)); b.subVectors(at(i, Math.min(nv, j + 1)), at(i, Math.max(0, j - 1)));
    nr.push(a.clone().cross(b).normalize());
  }
  const put = (p, c, u, v) => { pos.push(p.x, p.y, p.z); uv.push(u * W / TILE, v * L / TILE); col.push(c * K.r, c * K.g, c * K.b); };
  // a loop of rings: outside face, then inside face; the edges are pinched so they look rolled, not cut
  const N = (nu + 1) * (nv + 1);
  for (const side of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const k = j * (nu + 1) + i, e = Math.min(i, nu - i, j, nv - j) === 0 ? .35 : 1;
    put(pt[k].clone().addScaledVector(nr[k], side * th / 2 * e), shade(i / nu, j / nv) * (side < 0 ? .9 : 1), i / nu, j / nv);
  }
  const q = (A, B, C, D) => idx.push(A, B, C, A, C, D);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; q(k, k + 1, k + nu + 2, k + nu + 1); q(N + k, N + k + nu + 1, N + k + nu + 2, N + k + 1); }
  for (let i = 0; i < nu; i++) { q(i + 1, i, N + i, N + i + 1); const k = nv * (nu + 1) + i; q(k, k + 1, N + k + 1, N + k); }
  for (let j = 0; j < nv; j++) { const k = j * (nu + 1), m = k + nu; q(k, k + nu + 1, N + k + nu + 1, N + k); q(m + nu + 1, m, N + m, N + m + nu + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const solid = (THREE, geo) => { const m = new THREE.Mesh(geo, terryMat(THREE)); m.castShadow = m.receiveShadow = true; m.userData.own = true; return m; };   // own: keeps its texture coordinates, so it is not welded with the house

// one folded towel, folded twice: a big rounded fold in front (+z) wrapped around a smaller one, loose layers at the back.
// Two geometries, origin at the middle of its underside.
function foldedTowel(THREE, w, h, d, color, s) {
  const th = h / 4;
  return [[h / 2 - th / 2, 0], [th / 2, .02]].map(([R, back]) => {   // outer fold, inner fold
    const y0 = h / 2, zf = d / 2 - h / 2, straight = d - h / 2 - back, L = straight * 2 + Math.PI * R;
    const path = v => { const l = v * L; if (l < straight) return [zf - straight + l, y0 - R]; if (l > L - straight) return [zf - (l - (L - straight)), y0 + R]; const t = (l - straight) / R - Math.PI / 2; return [zf + Math.cos(t) * R, y0 + Math.sin(t) * R]; };
    const P = (u, v) => { const [z, y] = path(v), x = (u - .5) * w, end = Math.pow(Math.abs(u - .5) * 2, 6), up = y > y0 ? 1 : 0;
      const sag = up * (wave(x * 3, z * 3, s) * .1 * h - end * .12 * h - ss(.0, -.5, z / d) * .06 * h);
      return [-x * (1 - .012 * Math.sin(z * 30 + s)), y + sag, z + wave(x * 2, 0, s + R * 40) * .006 - end * .008]; };
    return sheet(THREE, P, 10, 22, w, L, th * .96, color, (u, v) => { const e = Math.min(v, 1 - v) * L; return (e > .03 && e < .042) || (e > .05 && e < .055) ? .86 : 1; });
  });
}
// a stack of folded towels in one mesh: list of [w, h, d, color, x, z], from the bottom up. Origin under the stack.
export function towelPile(THREE, list, s = 1) {
  let y = 0; const parts = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  list.forEach(([w, h, d, c, x = 0, z = 0, floor], i) => { if (floor !== undefined) y = floor; q.setFromAxisAngle(up, Math.sin(i * 2.9 + s) * .035); M.compose(new THREE.Vector3(x + Math.sin(i * 2.3 + s) * .006, y, z + Math.cos(i * 1.9 + s) * .005), q, one); for (const g of foldedTowel(THREE, w, h, d, c, s + i * 1.7)) parts.push(g.applyMatrix4(M)); y += h * .97; });
  const A = { position: [], normal: [], uv: [], color: [] }, idx = []; let o = 0;
  for (const g of parts) { for (const k in A) for (const v of g.attributes[k].array) A[k].push(v); for (const v of g.index.array) idx.push(v + o); o += g.attributes.position.count; }
  const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], k === 'uv' ? 2 : 3)); g.setIndex(idx); return solid(THREE, g);
}
// the stack Mom hands over: four bath towels and two hand towels on top
export function carriedTowels(THREE) {
  return towelPile(THREE, [[.34, .052, .26, 0xf2eee5], [.34, .052, .26, 0xe6ebef], [.34, .052, .26, 0xf2eee5], [.34, .052, .26, 0xdde6dc], [.2, .036, .16, 0xf3e2e1], [.2, .036, .16, 0xf3e2e1]]);
}
// the two stacks on the bathroom shelf, white: four bath towels, and smaller ones beside them. w, h, d: the room they have.
export function shelfTowels(THREE, w, h, d) {
  const a = 0xf4f2ec, b = 0xece8e0, L = [];
  for (let i = 0; i < 4; i++) L.push([w * .52, h / 4, d, i % 2 ? b : a, -w * .235, 0]);
  for (let i = 0; i < 6; i++) L.push([w * .4, h * .92 / 6, d * .82, i % 2 ? a : b, w * .27, .01, i ? undefined : 0]);
  return towelPile(THREE, L, 3);
}
// a throw or towel over a couch. couch: { w, d } its width and depth, facing +z. over: 'back' or 'arm'; x: where along the back
// (or which arm, -1 or 1, with z where along it); w: how wide the cloth is.
export function couchThrow(THREE, couch, { over = 'back', x = 0, z = 0, w = .75, color = 0xefe8d8, s = 1 } = {}) {
  const g = new THREE.Group(), b = -couch.d / 2; let m;
  if (over === 'back') { m = drape(THREE, [[b - .002, .33], [b - .002, .74], [b + .015, .81], [b + .08, .848], [b + .235, .858], [b + .278, .8], [b + .292, .56]], w, color, { s, foldB: .016 }); m.position.x = x; }
  else { const a = couch.w / 2 - .1; m = drape(THREE, [[-.115, .3], [-.115, .6], [-.085, .665], [-.02, .7], [.05, .69], [.105, .63], [.118, .52], [.15, .488], [.36, .484]], w, color, { s, fold: .035, foldB: .012 }); const p = new THREE.Group(); p.add(m); p.rotation.y = -x * Math.PI / 2; p.position.set(x * a, 0, z); g.add(p); return g; }
  g.add(m); return g;
}

// cloth hung over something: `prof` is the outline it lies on as [across, up] points, from one hem over the top to the other,
// `w` its width. It rests on the outline and its folds only ever swell outward, so it can't go through what it lies on.
export function drape(THREE, prof, w, color, { th = .012, fold = .045, foldB = fold, skew = .07, s = 1, waves = 2.6, narrow = .07 } = {}) {
  const seg = [0]; for (let i = 1; i < prof.length; i++) seg.push(seg[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const L = seg[seg.length - 1]; let top = 0, ty = -1; prof.forEach((p, i) => { if (p[1] > ty) { ty = p[1]; top = seg[i]; } });
  const at = l => { l = Math.max(0, Math.min(L, l)); let i = 1; while (i < seg.length - 1 && seg[i] < l) i++; const k = (l - seg[i - 1]) / (seg[i] - seg[i - 1]); return [mix(prof[i - 1][0], prof[i][0], k), mix(prof[i - 1][1], prof[i][1], k)]; };
  const smooth = l => { let x = 0, y = 0; for (const o of [-.02, -.01, 0, .01, .02]) { const q = at(l + o); x += q[0] / 5; y += q[1] / 5; } return [x, y]; };
  const P = (u, v) => {
    const cut = [ss(.5, 0, v) * skew * (.6 * u + .3 * Math.sin(u * 5 + s)), ss(.5, 1, v) * skew * (.6 * (1 - u) + .3 * Math.sin(u * 4 + s * 2))];   // uneven hems
    const l = mix(cut[0], L - cut[1], v), [z, y] = smooth(l), a = smooth(l - .012), b = smooth(l + .012);
    let nz = -(b[1] - a[1]), ny = b[0] - a[0]; const n = Math.hypot(nz, ny) || 1; nz /= n; ny /= n;
    const down = l < top ? (top - l) / top : (l - top) / (L - top), side = l < top ? 0 : 1;
    const f = .5 + .5 * Math.sin((u + side * .13) * waves * Math.PI * 2 + s * 3 + Math.sin(u * 5 + s) * .9), f2 = .5 + .5 * Math.sin(u * waves * 4.3 * Math.PI + s + down * 1.5);
    const o = th / 2 + .003 + (side ? foldB : fold) * ss(.12, 1, down) * (Math.pow(f, 1.8) + .22 * f2) + .004 * (1 - down) * (1 + wave(u * 2.2, v * 3, s));
    const x = (u - .5) * w * (1 - narrow * down * down) + .008 * Math.sin(v * 9 + s) + (f - .5) * .012 * down;
    return [x, y + ny * o, z + nz * o];
  };
  return solid(THREE, sheet(THREE, P, 40, 44, w, L, th, color, (u, v) => { const e = Math.min(v, 1 - v) * L; return (e > .035 && e < .05) || (e > .058 && e < .063) ? .84 : 1; }));
}

/* ---------- Jack ---------- */
// Smooth body from blended rounded shapes, then thousands of short flat strands lying the way his coat lies.
const ell = (c, r) => p => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k0 = Math.sqrt(x * x + y * y + z * z), a = x / r[0], b = y / r[1], e = z / r[2], k1 = Math.sqrt(a * a + b * b + e * e); return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1; };
const cone = (a, b, r1, r2) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], dd = dx * dx + dy * dy + dz * dz; return p => { const x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2]; let t = (dx * x + dy * y + dz * z) / dd; t = t < 0 ? 0 : t > 1 ? 1 : t; const X = x - dx * t, Y = y - dy * t, Z = z - dz * t; return Math.sqrt(X * X + Y * Y + Z * Z) - r1 - (r2 - r1) * t; }; };
const two = f => [f(-1), f(1)].flat();
const field = (prims, k) => p => { let d = 1e9; for (const f of prims) { const e = f(p), g = d - e, h = k - (g < 0 ? -g : g); d = g < 0 ? d : e; if (h > 0) d -= h * h / k * .25; } return d; };
function net(F, lo, hi, h) {   // surface nets: one point per crossed cell
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), id = (x, y, z) => (z * n[1] + y) * n[0] + x, V = new Float32Array(n[0] * n[1] * n[2]);
  const Q = 5; for (let Z = 0; Z < n[2]; Z += Q) for (let Y = 0; Y < n[1]; Y += Q) for (let X = 0; X < n[0]; X += Q) {   // blocks far from the surface get one sample
    const c = F([lo[0] + (X + 2) * h, lo[1] + (Y + 2) * h, lo[2] + (Z + 2) * h]), far = Math.abs(c) > h * 6;
    for (let z = Z; z < Math.min(n[2], Z + Q); z++) for (let y = Y; y < Math.min(n[1], Y + Q); y++) for (let x = X; x < Math.min(n[0], X + Q); x++) V[id(x, y, z)] = far ? c : F([lo[0] + x * h, lo[1] + y * h, lo[2] + z * h]);
  }
  const cell = new Int32Array(V.length).fill(-1), pos = [], idx = [];
  for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
    let c = 0, sx = 0, sy = 0, sz = 0;
    for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = (e >> 1) & 1, o = [[0, u, v], [u, 0, v], [u, v, 0]][ax], a = V[id(x + o[0], y + o[1], z + o[2])], b = V[id(x + o[0] + (ax === 0), y + o[1] + (ax === 1), z + o[2] + (ax === 2))]; if (a < 0 === b < 0) continue; const t = a / (a - b); c++; sx += o[0] + (ax === 0) * t; sy += o[1] + (ax === 1) * t; sz += o[2] + (ax === 2) * t; }
    if (c) { cell[id(x, y, z)] = pos.length / 3; pos.push(lo[0] + (x + sx / c) * h, lo[1] + (y + sy / c) * h, lo[2] + (z + sz / c) * h); }
  }
  for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) for (let ax = 0; ax < 3; ax++) {
    const a = V[id(x, y, z)], b = V[id(x + (ax === 0), y + (ax === 1), z + (ax === 2))]; if (a < 0 === b < 0) continue;
    const u = [[0, 1, 0], [0, 0, 1], [1, 0, 0]][ax], v = [[0, 0, 1], [1, 0, 0], [0, 1, 0]][ax], q = [cell[id(x, y, z)], cell[id(x - u[0], y - u[1], z - u[2])], cell[id(x - u[0] - v[0], y - u[1] - v[1], z - u[2] - v[2])], cell[id(x - v[0], y - v[1], z - v[2])]];
    if (q.some(i => i < 0)) continue; if (a < 0) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  const nor = [], e = .002; for (let i = 0; i < pos.length; i += 3) { const p = [pos[i], pos[i + 1], pos[i + 2]], g = [0, 1, 2].map(k => { const a = p.slice(), b = p.slice(); a[k] += e; b[k] -= e; return F(a) - F(b); }), l = Math.hypot(...g) || 1; nor.push(g[0] / l, g[1] / l, g[2] / l); }
  return { pos, nor, idx };
}
// strands: n of them spread by area; coat(p, nrm) -> { c:[r,g,b], dir:[x,y,z], len, lift, w } ; the undercoat gets the same color a little darker
function furry(THREE, M, n, coat) {
  const { pos, nor, idx } = M, col = [], G = (i, A) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]];
  for (let i = 0; i < pos.length / 3; i++) { const q = coat(G(i, pos), G(i, nor)); col.push(q.c[0] * .88, q.c[1] * .88, q.c[2] * .88); }
  const base = new THREE.BufferGeometry(); base.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); base.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); base.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); base.setIndex(idx);
  const cum = []; let A = 0; for (let t = 0; t < idx.length; t += 3) { const a = G(idx[t], pos), b = G(idx[t + 1], pos), c = G(idx[t + 2], pos), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; A += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; cum.push(A); }
  const sp = [], sn = [], sc = [], si = [];
  for (let k = 0; k < n; k++) {
    const r = (k + rnd()) / n * A; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; }
    let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const c = 1 - a - b, T = [0, 1, 2].map(i => idx[lo * 3 + i]), I = K => [0, 1, 2].map(j => K[T[0] * 3 + j] * a + K[T[1] * 3 + j] * b + K[T[2] * 3 + j] * c);
    const p = I(pos), m = I(nor), q = coat(p, m); if (!q.len) continue;
    let f = q.dir.map(x => x + (rnd() - .5) * .35), dn = f[0] * m[0] + f[1] * m[1] + f[2] * m[2]; f = f.map((x, i) => x - m[i] * dn); let l = Math.hypot(...f); if (l < .05) { f = [m[1], -m[0], 0]; l = Math.hypot(...f) || 1; } f = f.map(x => x / l);
    const w = [m[1] * f[2] - m[2] * f[1], m[2] * f[0] - m[0] * f[2], m[0] * f[1] - m[1] * f[0]], len = q.len * (.65 + rnd() * .7), wd = (q.w || .0032) * (.7 + rnd() * .6), lf = q.lift ?? .16, tone = .84 + rnd() * .24, o = sp.length / 3, curl = (rnd() - .5) * .25;
    const bend = Math.min(1, len / .05) * .25;   // long strands droop back against him
    const short = len < .02;   // short hair is one sliver, long hair bends once
    for (const [t, ww, h, sh] of short ? [[0, 1, -.001, .86], [1, 0, lf * .6 * len, 1.02]] : [[0, 1, -.002, .8], [.5, .85, lf * .5 * len, .98], [1, 0, lf * .62 * len, 1.04]]) for (const sd of t === 1 ? [0] : [-1, 1]) {
      for (let j = 0; j < 3; j++) { sp.push(p[j] + f[j] * len * t + w[j] * (sd * wd * ww * .5 + curl * len * t * t) + m[j] * h - (j === 1 ? bend * len * t * t : 0)); sn.push(m[j]); sc.push(Math.min(1, q.c[j] * tone * sh)); }
    }
    short ? si.push(o, o + 2, o + 1) : si.push(o, o + 3, o + 1, o, o + 2, o + 3, o + 2, o + 4, o + 3);
  }
  const hair = new THREE.BufferGeometry(); hair.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); hair.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3)); hair.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); hair.setIndex(si);
  return { base, hair };
}
const lin = h => [16, 8, 0].map(s => Math.pow(((h >> s) & 255) / 255, 2.2)), blend = (a, b, k) => a.map((x, i) => mix(x, b[i], Math.max(0, Math.min(1, k))));

function hairMat(THREE) {   // both sides of a strand catch the light the way the coat under it does
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
  m.customProgramCacheKey = () => 'doghair'; return m;
}
function dogParts(THREE, t) {   // t: 0 young, 1 now
  const key = 'dog' + t; if (CACHE[key]) return CACHE[key]; seed = 7;
  const C = (young, now) => blend(lin(young), lin(now), t);
  const SIDE = C(0xd58a44, 0xc99058), BACK = C(0xcb7c38, 0xc4a180), WHITE = lin(0xf6f1e8), CREAM = C(0xe3a565, 0xead6bb), LEG = C(0xd0823f, 0xdcb88c), FACE = C(0xd58a48, 0xf5f0e8), CROWN = C(0xd28a46, 0xecdcc8), EAR = C(0xc2732f, 0xcbab8e), EARG = C(0xc4702f, 0xddb680), GRAY = C(0xb77a48, 0xb6aaa6);
  // torso colors, y measured from his underside so lying and standing share it
  const torso = (p, m, y) => {
    let c = blend(SIDE, BACK, ss(.2, .34, y)); c = blend(c, CREAM, ss(.12, .02, y) * .9);
    const stripe = ss(.05 + .05 * ss(0, .3, p[2]), .015, Math.abs(p[0])) * ss(-.08, .14, p[2]) * ss(.2, .27, y); c = blend(c, WHITE, stripe * (.1 + .85 * t));   // white running down from the nape
    c = blend(c, WHITE, ss(.2, .3, p[2]) * ss(.3, .16, y) * (.5 + .45 * t));                                              // white chest
    c = blend(c, WHITE, t * .3 * ss(.27, .36, y));                        // frosted hairs along the back
    const front = ss(.18, .3, p[2]), side = Math.min(1, Math.abs(m[0]) * 1.3);
    return { c, dir: [p[0] * 1.5, -.35 * side - front * 1.2, -1 + front * .8], len: .028 + .014 * front + .012 * ss(.12, .03, y) + .01 * stripe, lift: .13 + .04 * front, w: .0035 };
  };
  const legCoat = (top, foot) => (p, m) => { const k = ss(top, foot, p[1]); const c = blend(blend(LEG, CREAM, m[2] > .3 ? .5 : 0), WHITE, ss(foot + .1, foot + .02, p[1]) * .95); return { c, dir: [0, -1, -.25], len: m[2] < -.4 && k < .7 ? .032 : .014, lift: .14, w: .0028 }; };
  const lyingLeg = (p, m) => { const paw = Math.max(ss(.38, .46, p[2]), p[2] < 0 ? ss(-.2, -.12, p[2]) : 0); return { c: blend(blend(LEG, CREAM, .3), WHITE, paw * .95), dir: [0, -.3, 1], len: .013, lift: .12, w: .0028 }; };
  const out = {}, later = (k, f) => { let v; Object.defineProperty(out, k, { get: () => v || (v = f()) }); };   // built the first time he needs them
  // lying
  { const legs = two(s => [cone([s * .165, .042, -.36], [s * .178, .036, -.13], .036, .032), ell([s * .178, .033, -.1], [.04, .033, .058]), cone([s * .1, .06, .2], [s * .084, .04, .46], .044, .034), ell([s * .083, .036, .5], [.042, .036, .056])]);
    const trunk = [ell([0, .2, .1], [.148, .158, .24]), ell([0, .188, -.13], [.13, .14, .23]), ell([0, .19, -.31], [.135, .142, .15]), ell([0, .2, .27], [.108, .135, .1]), ell([0, .3, .27], [.085, .085, .1]), ...two(s => [ell([s * .13, .13, -.27], [.078, .118, .15]), ell([s * .1, .19, .2], [.062, .118, .1])])];
    const L = field(legs, .02), T = field(trunk, .07), F = p => { const a = T(p), b = L(p), k = .025, h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(Math.min(a, b) - h * h * k * .25, .002 - p[1]); };
    out.lying = furry(THREE, net(F, [-.26, -.01, -.5], [.26, .42, .6], .0125), 9500, (p, m) => p[1] < .012 && m[1] < -.6 ? { c: CREAM, dir: [0, 0, 1], len: 0 } : L(p) < T(p) ? lyingLeg(p, m) : torso(p, m, p[1])); }
  // standing trunk, drawn .25 higher by the pose, and one leg of each kind
  { const F = field([ell([0, .2, .1], [.125, .165, .23]), ell([0, .215, -.13], [.11, .125, .22]), ell([0, .215, -.3], [.115, .13, .13]), ell([0, .2, .26], [.095, .13, .09]), ell([0, .3, .27], [.08, .08, .1]), ...two(s => [ell([s * .085, .15, -.28], [.055, .13, .1]), ell([s * .085, .15, .2], [.05, .13, .085])])], .07);
    later('standing', () => furry(THREE, net(F, [-.2, -.03, -.47], [.2, .42, .42], .0125), 7500, (p, m) => torso(p, m, p[1]))); }
  const pawF = z => [ell([0, -.366, z + .022], [.038, .034, .052])];
  later('fore', () => furry(THREE, net(field([cone([0, .02, 0], [0, -.16, -.005], .05, .036), cone([0, -.16, -.005], [0, -.35, 0], .034, .027), ...pawF(0)], .025), [-.07, -.41, -.09], [.07, .09, .1], .01), 1000, legCoat(-.05, -.34)));
  later('hind', () => furry(THREE, net(field([cone([0, .02, 0], [0, -.13, .035], .062, .042), cone([0, -.13, .035], [0, -.24, -.05], .036, .026), cone([0, -.24, -.05], [0, -.35, -.02], .026, .026), ...pawF(-.02)], .025), [-.08, -.41, -.12], [.08, .1, .12], .01), 1100, legCoat(-.05, -.34)));
  // neck, in the neck's space: a loose ruff that lies over the shoulders
  out.neck = furry(THREE, net(field([cone([0, -.05, -.05], [0, .035, .14], .1, .078), ell([0, -.06, .07], [.085, .09, .085])], .04), [-.14, -.2, -.18], [.14, .15, .26], .0125), 3600, (p, m) => {
    let c = blend(SIDE, CREAM, ss(.02, -.08, p[1]) * .8); c = blend(c, WHITE, Math.max(ss(.075, .02, Math.abs(p[0])) * ss(-.02, .05, p[1]), ss(-.01, -.1, p[1])) * (.3 + .65 * t));
    return { c, dir: [p[0] * 4, -.5 - (m[1] < 0 ? .8 : 0), -1 + (m[1] < 0 ? .8 : 0)], len: .036, lift: .15, w: .0029 }; });
  // head, in the head's space: broad skull, soft cheeks, a blunt muzzle
  const HF = field([ell([0, .018, -.012], [.081, .066, .092]), ...two(s => [ell([s * .04, -.018, .028], [.046, .046, .06]), ell([s * .03, .034, .052], [.03, .022, .03]), ell([s * .016, -.043, .138], [.024, .025, .05])]), cone([0, -.01, .07], [0, -.024, .176], .042, .028), ell([0, -.06, .1], [.024, .018, .072])], .028);
  const eyeAt = s => [s * .041, .014, .083];
  out.head = furry(THREE, net(HF, [-.11, -.11, -.12], [.11, .115, .23], .0072), 5200, (p, m) => {
    const ax = Math.abs(p[0]), blaze = mix(.016, .07, t); let c = blend(FACE, CROWN, ss(.03, .085, p[1]) * ss(.03, -.03, p[2]));
    c = blend(blend(SIDE, c, t), WHITE, Math.max(ss(blaze + .03, blaze, ax) * ss(-.09, 0, p[2]), ss(.07, .13, p[2]) * ss(.035, 0, p[1] + .02 * (1 - t))) * mix(.8, .9, t));
    c = blend(c, blend(SIDE, CROWN, t), ss(.052, .078, ax) * ss(.03, -.02, p[2]) * .7);
    const nose = Math.hypot(p[0], p[1] + .012, (p[2] - .195) * .8); c = blend(c, GRAY, ss(.05, .022, nose) * .75);
    let ed = 1; for (const s of [-1, 1]) { const e = eyeAt(s), d = Math.hypot(p[0] - e[0], (p[1] - e[1]) * 1.25, p[2] - e[2]), tear = Math.hypot((p[0] - s * .03) * 1.6, p[1] + .001, p[2] - .09); ed = Math.min(ed, d); c = blend(c, lin(0x5a4a42), Math.max(ss(.026, .017, d), ss(.012, .004, tear) * .8)); }
    if (p[2] > .11) { const fr = Math.sin(p[0] * 900) * Math.sin(p[1] * 760 + 1) * Math.sin(p[2] * 640); if (fr > .5) c = blend(c, lin(0x6f625e), .2 + .4 * t); }   // freckles
    const back = ss(.06, -.05, p[2]), snout = ss(.09, .13, p[2]);
    return { c, dir: [p[0] * 5, .35 * (1 - back) * (p[1] > 0 ? 1 : -1.2) - back * .5, -1], len: ed < .02 ? 0 : mix(.014, .03, back) * (1 - .55 * snout), lift: .13, w: mix(.0024, .002, snout) }; });
  // ears: soft leather flaps, set high at the sides, falling forward beside the eyes; longer hair along the top and edges
  out.ears = [-1, 1].map(s => { const nu = 12, nv = 16, pos = [], nor = [], idx = [], V = (u, v) => { const a = (u - .5) * 2, wd = .046 * (1 - .15 * v) * Math.sqrt(Math.max(.02, 1 - Math.pow(Math.max(0, v - .35) / .66, 2.6))), len = .128 * v, fall = ss(0, .3, v);
      return [s * (.006 + .03 * Math.sin(Math.min(1, v / .32) * Math.PI / 2) + .006 * Math.sin(v * 4) - .012 * a * a * (1 - v) + .004 * a), .012 * Math.sin(Math.min(1, v / .3) * Math.PI) - len * (.35 + .65 * fall), a * wd + .012 * v + .01 * (1 - fall)]; };
    for (const sd of [1, -1]) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = V(u, v), a = V(Math.min(1, u + .04), v), b = V(Math.max(0, u - .04), v), c = V(u, Math.min(1, v + .04)), d = V(u, Math.max(0, v - .04)), x = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], y = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]; let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; let l = Math.hypot(...n); if (l < 1e-7) { n = [s, .4, 0]; l = 1.08; } n = n.map(q => q / l * (Math.sign(n[0]) === s ? 1 : -1) * sd); const e = Math.min(i, nu - i, nv - j) === 0 ? .001 : .004; pos.push(p[0] + n[0] * e, p[1] + n[1] * e, p[2] + n[2] * e); nor.push(...n); }
    const N = (nu + 1) * (nv + 1); for (const o of [0, N]) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = o + j * (nu + 1) + i, flip = (o === 0) === (s > 0); flip ? idx.push(k, k + nu + 2, k + 1, k, k + nu + 1, k + nu + 2) : idx.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
    return furry(THREE, { pos, nor, idx }, 1300, (p, m) => { const top = ss(-.045, 0, p[1]), edge = ss(.024, .042, Math.abs(p[2] - .006)), out2 = m[0] * s > 0; return { c: blend(blend(EAR, EARG, Math.max(top, edge * .7)), WHITE, top * .3 * t), dir: [0, -1, (p[2] - .006) * 9 * edge], len: out2 ? .016 + .018 * Math.max(top, edge) : p[1] > -.05 ? 0 : .01, lift: .14, w: .0025 }; }); });
  // tail: a low curve with a long feather
  out.tail = furry(THREE, net(field([cone([0, .02, .06], [.03, -.05, -.14], .046, .036), cone([.03, -.05, -.14], [.11, -.1, -.3], .036, .016)], .03), [-.07, -.14, -.36], [.16, .09, .13], .0125), 1500, (p, m) => ({ c: blend(blend(SIDE, CREAM, ss(-.02, -.2, p[2]) * .8), WHITE, t * .4 * ss(-.15, -.28, p[2])), dir: [.25, -.55, -1], len: .05 + .035 * ss(-.05, -.2, p[2]), lift: .2, w: .0036 }));
  return CACHE[key] = out;
}

// Same handle as before: { root, neck, head, ears, tail, pose, set('down'|'up'|'stand'|'walk') }. stage 0 young, 1 between, 2 now.
// Origin on the floor under his chest, facing +z.
export function makeDog(THREE, stage = 2) {
  const X = dogParts(THREE, stage / 2);
  const skin = CACHE.dogSkin || (CACHE.dogSkin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), hairM = CACHE.dogHair || (CACHE.dogHair = hairMat(THREE));
  const put = (x, parent, both) => { const g = new THREE.Group(), b = new THREE.Mesh(x.base, both ? hairM : skin), h = new THREE.Mesh(x.hair, hairM); b.castShadow = b.receiveShadow = h.receiveShadow = true; g.add(b, h); parent.add(g); return g; };
  const root = new THREE.Group(); root.userData.dog = true;
  const lying = put(X.lying, root); let stand = null, legs = [];
  const getUp = () => { stand = put(X.standing, root); for (const s of [-1, 1]) for (const [z, k] of [[-.26, 'hind'], [.2, 'fore']]) { const pv = new THREE.Group(); pv.position.set(s * .082, .4, z); put(X[k], pv); root.add(pv); legs.push(pv); } };
  const tail = new THREE.Group(); tail.position.set(0, .16, -.42); root.add(tail); put(X.tail, tail);
  const neck = new THREE.Group(); neck.position.set(0, .27, .26); root.add(neck); put(X.neck, neck);
  const head = new THREE.Group(); head.position.set(0, .055, .17); neck.add(head); put(X.head, head);
  const wet = new THREE.MeshStandardMaterial({ color: 0x33282a, roughness: .38 }), rimM = new THREE.MeshStandardMaterial({ color: 0x2a1f1b, roughness: .7 }), eyeM = new THREE.MeshStandardMaterial({ color: 0x1d120c, roughness: .12 }), glM = new THREE.MeshBasicMaterial({ color: 0xffffff }), holeM = new THREE.MeshStandardMaterial({ color: 0x120c0d, roughness: .8 });
  const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1, par = head) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); par.add(o); return o; };
  ball(.0175, wet, 0, -.012, .2, 1.2, .8, .8); ball(.006, wet, 0, -.028, .2, .5, 1.5, .5);
  for (const s of [-1, 1]) {
    ball(.0052, holeM, s * .0105, -.013, .2125, 1, .8, .6);
    const e = ball(.0145, rimM, s * .041, .014, .0835, 1.25, .8, .62); e.rotation.set(0, s * .42, s * -.12); ball(.0118, eyeM, s * .0415, .0142, .086, 1.08, .92, .8); ball(.0022, glM, s * .0415 - .0035, .0185, .0948);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(.026, .0018, 5, 14, Math.PI * .9), rimM); mouth.rotation.set(1.25, 0, Math.PI * .05 + Math.PI); mouth.scale.set(1, 1.5, 1); mouth.position.set(0, -.05, .152); head.add(mouth);
  const ears = [-1, 1].map((s, i) => { const ep = new THREE.Group(); ep.position.set(s * .062, .06, -.006); ep.rotation.y = s * -.3; head.add(ep); put(X.ears[i], ep, true); return ep; });
  const LIFT = .25; let stepN = 0; const D = { root, neck, head, ears, tail, pose: 'down' };
  D.set = p => {   // held poses: down (chin on the paws), up (head lifted), stand, walk (two held strides, swapped each time)
    D.pose = p; const st = p === 'stand' || p === 'walk' || p === 'sit' || p === 'sniff'; if (st && !stand) getUp(); lying.visible = !st; if (stand) { stand.visible = st; stand.position.y = LIFT; } tail.position.y = .16 + (st ? LIFT + .06 : 0); tail.rotation.x = st ? -.55 : 0; if (p === 'walk') stepN++;
    legs.forEach((g, i) => { g.visible = st; g.rotation.x = p === 'walk' ? ((i === 0 || i === 3) === (stepN % 2 === 0) ? .4 : -.35) : 0; });
    if (stand) { stand.rotation.x = 0; stand.position.z = 0; } tail.position.z = -.42; legs.forEach((g, i) => g.position.set((i < 2 ? -1 : 1) * .082, .4, i % 2 ? .2 : -.26));
    if (p === 'sit') {   // hips on the floor, front legs straight, chest up
      const a = .62, c = Math.cos(a), s = Math.sin(a), hy = .19, hz = -.30, to = (y, z) => [hy + (y - .215) * c - (z - hz) * -s, hz + (z - hz) * c - (y - .215) * s + .10]; stand.rotation.x = -a; { const [y, z] = to(0, 0); stand.position.y = y; stand.position.z = z; }
      { const [y, z] = to(.3, .26); neck.position.set(0, y, z); } neck.rotation.x = -.42; head.rotation.x = .42; tail.position.y = .07; tail.position.z = -.36; tail.rotation.x = .30;
      legs.forEach((g, i) => { if (i % 2) { const [y, z] = to(.15, .2); g.position.y = .4; g.position.z = z + .015; g.rotation.x = 0; } else { g.position.set((i < 2 ? -1 : 1) * .112, .118, -.20); g.rotation.x = -1.27; } }); }
    else if (p === 'sniff') { neck.rotation.x = .95; neck.position.set(0, .24 + LIFT, .30); head.rotation.x = -.35; }
    else if (st) { neck.rotation.x = -.25; neck.position.set(0, .3 + LIFT, .26); head.rotation.x = .25; }
    else if (p === 'up') { neck.rotation.x = -.4; neck.position.set(0, .3, .26); head.rotation.x = .36; }
    else { neck.rotation.x = .62; neck.position.set(0, .235, .27); head.rotation.x = -.42; }
  };
  D.set('down'); return D;
}
