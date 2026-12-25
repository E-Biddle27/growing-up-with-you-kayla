// The roof of the house: one long gable from the back bedroom to the garage, a second one over the kitchen and living room
// at right angles, and a small one over the front bedroom window. Clay barrel tile, round tiles on the ridges and down the
// gable edges, white boards under the edges. Everything is a few merged meshes. x, y in meters as on the plan, z up.
const T0 = 2.28, S = .417, TH = .15;                           // underside height at the eaves, pitch (5 in 12), thickness
const yN = 4.12, yS = -6.74, yD = -5.2, xG = 1.55, xW = -9.6, xF = 8.5, yR = (yN + yS) / 2, RISE = (yN - yS) / 2 * S;   // the long gable
const xE = 5.12, xB = -5.97, xR = (xE + xB) / 2, SM = RISE / ((xE - xB) / 2), yT = 10.3;                                 // the one across it
const CLIP = 2.35, xH = xF - CLIP, gS = -1.2, gR = (yN + gS) / 2, xP = 8.86;                                             // the clipped front end; the small gable
const bar = (x, y) => Math.min(yN - y, y - yS, (yN - yS) / 2 - CLIP + xF - x) * S, cross = x => Math.min(xE - x, x - xB) * SM, small = y => Math.min(yN - y, y - gS) * S;
// height of the underside of the roof above any point of the plan
export function roofUnder(x, y) { return T0 + Math.max(0, bar(x, Math.min(yN, y)), y >= yR ? cross(x) : 0); }

export function buildRoof(THREE, scene, siding) {
  const B = {}, buf = k => B[k] || (B[k] = { p: [], n: [], c: [], u: [] }), V = (x, y, z) => new THREE.Vector3(x, z, -y), cols = {}, col = h => cols[h] || (cols[h] = new THREE.Color(h));
  let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const WHITE = '#eeeae0', TILE = '#cf7a5e', ab = new THREE.Vector3(), ac = new THREE.Vector3();
  // every face is wound to look outward (out: a plan direction, or the smooth normals): shadows go speckled on faces that look inward
  const tri = (k, a, b, c, hex, uv, nrm, f = 1, out) => { const q = buf(k), K = col(hex); let P = [V(...a), V(...b), V(...c)]; ab.subVectors(P[1], P[0]); ac.subVectors(P[2], P[0]); ab.cross(ac).normalize(); if (out ? ab.x * out[0] + ab.y * out[2] - ab.z * out[1] < 0 : nrm && ab.dot(nrm[0]) + ab.dot(nrm[1]) + ab.dot(nrm[2]) < 0) { P = [P[0], P[2], P[1]]; ab.negate(); if (nrm) nrm = [nrm[0], nrm[2], nrm[1]]; if (uv) uv = [uv[0], uv[2], uv[1]]; } P.forEach((v, i) => { q.p.push(v.x, v.y, v.z); const N = nrm ? nrm[i] : ab; q.n.push(N.x, N.y, N.z); q.c.push(K.r * f, K.g * f, K.b * f); q.u.push(...(uv ? uv[i] : [0, 0])); }); };
  const quad = (k, a, b, c, d, hex, nrm, f, out) => { tri(k, a, b, c, hex, null, nrm && [nrm[0], nrm[1], nrm[2]], f, out); tri(k, a, c, d, hex, null, nrm && [nrm[0], nrm[2], nrm[3]], f, out); };
  const box = (k, x0, y0, z0, x1, y1, z1, hex) => { const p = (i, j, l) => [i ? x1 : x0, j ? y1 : y0, l ? z1 : z0]; for (const [a, b, c, d] of [[[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], [[1, 1, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1]], [[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]]]) quad(k, p(...a), p(...b), p(...c), p(...d), hex, null, 1, [0, 1, 2].map(i => (a[i] + c[i]) / 2 - .5)); };

  // a slope: outline on the plan, its height, and which way it falls. Tiles on top, painted boards underneath
  const slope = (pts, h, dir, k) => { const len = Math.hypot(1, k), uv = ([x, y]) => dir === 'y' ? [x, h(x, y) / k * len] : [y, h(x, y) / k * len];
    for (const t of THREE.ShapeUtils.triangulateShape(pts.map(([x, y]) => new THREE.Vector2(x, y)), [])) { let T = t.map(i => pts[i]); if ((T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[1][1] - T[0][1]) * (T[2][0] - T[0][0]) < 0) T = [T[0], T[2], T[1]];
      tri('tile', ...T.map(([x, y]) => [x, y, T0 + h(x, y) + TH]), TILE, T.map(uv)); tri('paint', ...T.map(([x, y]) => [x, y, T0 + h(x, y)]), '#d9cba6', null, null, 1, [0, 0, -1]); } };
  const fN = (x, y) => (yN - y) * S, fS = (x, y) => (y - yS) * S, fH = x => ((yN - yS) / 2 - CLIP + xF - x) * S, fE = x => (xE - x) * SM, fW = x => (x - xB) * SM, c0 = yR - CLIP, c1 = yR + CLIP;
  slope([[xW, yR], [xH, yR], [xF, c0], [xF, yS], [xG, yS], [xG, yD], [xW, yD]], fS, 'y', S);
  slope([[xH, yR], [xF, c0], [xF, c1]], fH, 'x', S);
  slope([[xR, yR], [xH, yR], [xF, c1], [xF, yN], [xE, yN]], fN, 'y', S);
  slope([[xW, yR], [xR, yR], [xB, yN], [xW, yN]], fN, 'y', S);
  slope([[xR, yR], [xE, yN], [xE, yT], [xR, yT]], fE, 'x', SM);
  slope([[xR, yR], [xB, yN], [xB, yT], [xR, yT]], fW, 'x', SM);
  slope([[xF, gR], [xF, yN], [xP, yN], [xP, gR]], fN, 'y', S);
  slope([[7.98, gS], [7.98, gR - .02], [xP, gR], [xP, gS]], (x, y) => (y - gS) * S, 'y', S);

  // half-round tiles laid end to end, each a little narrower at its top: ridges, hips and the gable edges
  const caps = (a, b, r = .1) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), n = Math.max(1, Math.round(L / .4)); d.divideScalar(L); const s = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 0, 1)).normalize(), u = new THREE.Vector3().crossVectors(s, d);
    for (let i = 0; i < n; i++) { const f = .9 + rnd() * .16, P = [0, 1].map(e => A.clone().addScaledVector(d, L * (i + e * 1.06) / n)), R = [r, r * .86], ring = [0, 1].map(e => Array.from({ length: 7 }, (_, j) => { const t = (-10 + j * 200 / 6) * Math.PI / 180, o = s.clone().multiplyScalar(Math.cos(t)).addScaledVector(u, Math.sin(t)); return { p: P[e].clone().addScaledVector(o, R[e]).toArray(), n: new THREE.Vector3(o.x, o.z, -o.y) }; }));
      for (let j = 0; j < 6; j++) { const [q, w, e, t] = [ring[0][j], ring[0][j + 1], ring[1][j + 1], ring[1][j]]; quad('cap', q.p, w.p, e.p, t.p, TILE, [q.n, w.n, e.n, t.n], f); tri('cap', P[0].toArray(), w.p, q.p, TILE, null, null, .55); } } };
  const top = (x, y, h) => [x, y, T0 + h + TH + .01], pk = RISE;
  caps(top(xW, yR, pk), top(xH, yR, pk)); caps(top(xR, yT, pk), top(xR, yR, pk)); caps(top(xF, c0, fH(xF)), top(xH, yR, pk)); caps(top(xF, c1, fH(xF)), top(xH, yR, pk));
  // the edges: a white board, with round tiles over it on the sloping ones
  const rake = (x0, y0, h0, x1, y1, h1) => { const l = Math.hypot(x1 - x0, y1 - y0), out = [(y1 - y0) / l, -(x1 - x0) / l]; let [nx, ny] = out; if (nx * (x0 - (xF + xW) / 2) + ny * (y0 - 2) < 0) { nx = -nx; ny = -ny; } const o = .03, a = [x0 + nx * o, y0 + ny * o], b = [x1 + nx * o, y1 + ny * o];
    quad('paint', [...a, T0 + h0 - .11], [...b, T0 + h1 - .11], [...b, T0 + h1 + TH], [...a, T0 + h0 + TH], WHITE, null, 1, [nx, ny, 0]); quad('paint', [...a, T0 + h0 - .11], [...b, T0 + h1 - .11], [x1 - nx * .02, y1 - ny * .02, T0 + h1 - .11], [x0 - nx * .02, y0 - ny * .02, T0 + h0 - .11], WHITE, null, 1, [0, 0, -1]); quad('paint', [x1 - nx * .02, y1 - ny * .02, T0 + h1 - .11], [x0 - nx * .02, y0 - ny * .02, T0 + h0 - .11], [x0 - nx * .02, y0 - ny * .02, T0 + h0 + .01], [x1 - nx * .02, y1 - ny * .02, T0 + h1 + .01], WHITE, null, 1, [-nx, -ny, 0]);
    const e = -.045; caps([x0 - nx * e, y0 - ny * e, T0 + h0 + TH - .005], [x1 - nx * e, y1 - ny * e, T0 + h1 + TH - .005], .095); };
  rake(xF, yS, 0, xF, c0, fH(xF)); rake(xF, gR + .1, fN(0, gR + .1), xF, c1, fH(xF)); rake(xW, yN, 0, xW, yR, pk); rake(xW, yD, fS(0, yD), xW, yR, pk); rake(xE, yT, 0, xR, yT, pk); rake(xB, yT, 0, xR, yT, pk); rake(xP, yN, 0, xP, gR, fN(0, gR)); rake(xP, gS, 0, xP, gR, fN(0, gR)); rake(xG, yS, 0, xG, yD, fS(0, yD));
  const eave = (x0, y0, x1, y1, h) => { const l = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / l, dy = (y1 - y0) / l, nx = dy, ny = -dx, z = T0 + h, n = Math.round(l / .25);   // run so that outside is on the right hand
    quad('paint', [x0, y0, z - .06], [x1, y1, z - .06], [x1, y1, z + .09], [x0, y0, z + .09], WHITE, null, 1, [nx, ny, 0]); quad('paint', [x0, y0, z - .06], [x1, y1, z - .06], [x1 - nx * .025, y1 - ny * .025, z - .06], [x0 - nx * .025, y0 - ny * .025, z - .06], WHITE, null, 1, [0, 0, -1]);
    quad('paint', [x0 - nx * .025, y0 - ny * .025, z - .06], [x1 - nx * .025, y1 - ny * .025, z - .06], [x1 - nx * .025, y1 - ny * .025, z + .02], [x0 - nx * .025, y0 - ny * .025, z + .02], WHITE, null, 1, [-nx, -ny, 0]);
    quad('cap', [x0, y0, z + .09], [x1, y1, z + .09], [x1, y1, z + TH], [x0, y0, z + TH], '#6e4334', null, 1, [nx, ny, 0]);
    for (let i = 0; i < n; i++) { const m = (i + .5) / n * l, w = l / n * .42, f = .86 + rnd() * .2, P = (o, j) => { const t = j * Math.PI / 5; return [x0 + dx * (m + Math.cos(t) * w) + nx * o, y0 + dy * (m + Math.cos(t) * w) + ny * o, z + .095 - o * .4 + Math.sin(t) * .075]; }, N = j => { const t = j * Math.PI / 5; return new THREE.Vector3(dx * Math.cos(t), Math.sin(t), -dy * Math.cos(t)); };   // the open ends of the tile rows
      for (let j = 0; j < 5; j++) { quad('cap', P(-.12, j), P(-.12, j + 1), P(.05, j + 1), P(.05, j), TILE, [N(j), N(j + 1), N(j + 1), N(j)], f); if (j && j < 5) tri('cap', P(.045, 0), P(.045, j), P(.045, j + 1), '#7a4a3a', null, null, 1, [nx, ny, 0]); } } };
  eave(xE, yN, xE, yT, 0); eave(xB, yT, xB, yN, 0); eave(xB, yN, xW, yN, 0); eave(xP, yN, xE, yN, 0); eave(xG, yS, xF, yS, 0); eave(xW, yD, xG, yD, fS(0, yD)); eave(7.99, gS, xP, gS, 0); eave(xF, c0, xF, c1, fH(xF));

  // things on the walls under the front gables: a boxed frame with a half-round louver over the garage door, another over the bedroom window, a wide board over the door
  const half = (x, y, z, r, k, hex, n = 14) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI, b = (i + 1) / n * Math.PI; tri(k, [x, y, z], [x, y + Math.cos(a) * r, z + Math.sin(a) * r], [x, y + Math.cos(b) * r, z + Math.sin(b) * r], hex, null, null, 1, [1, 0, 0]); } };
  const louver = (x, y, z, r, hex) => { half(x, y, z, r, 'paint', hex); for (let i = 1; i < r / .07; i++) { const h = i * .07, w = Math.sqrt(Math.max(0, r * r - h * h)) - .01; if (w > .05) box('paint', x, y - w, z + h - .012, x + .025, y + w, z + h + .012, hex === '#2b2a2c' ? '#3d3b3d' : '#506a86'); } };
  const wx = 7.99, vy = -1.85; box('paint', wx, vy - 1.0, 2.80, wx + .2, vy + 1.0, 3.12, WHITE); for (const s of [-1, 1]) box('paint', wx, vy + s * .93 - .07, 3.12, wx + .2, vy + s * .93 + .07, 3.74, WHITE); louver(wx + .012, vy, 3.13, .56, '#2b2a2c');
  half(wx + .02, 1.433, 2.24, .66, 'paint', WHITE); louver(wx + .032, 1.433, 2.30, .5, '#3d556f'); box('paint', wx, .72, 2.18, wx + .04, 2.146, 2.29, WHITE);
  box('paint', wx, -6.2, 2.2, wx + .035, -.62, 2.42, WHITE);
  box('paint', -9.155, yR - .3, 3.35, -9.125, yR + .3, 3.75, WHITE); for (let i = 0; i < 4; i++) box('paint', -9.175, yR - .24, 3.4 + i * .08, -9.15, yR + .24, 3.45 + i * .08, '#cfc8b8');   // a plain vent in the back gable (guessed)
  // on the slopes: a painted pipe near the ridge and a few low vents
  const pipe = (x, y, h, r, hex) => { const z = roofUnder(x, y) + TH - .1, n = 10; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = (t, q, zz) => [x + Math.cos(t) * q, y + Math.sin(t) * q, zz], N = t => new THREE.Vector3(Math.cos(t), 0, -Math.sin(t)); quad('paint', P(a, r, z), P(b, r, z), P(b, r, z + h), P(a, r, z + h), hex, [N(a), N(b), N(b), N(a)]); tri('paint', [x, y, z + h], P(a, r, z + h), P(b, r, z + h), hex, null, null, 1, [0, 0, 1]); if (r < .08) { quad('paint', P(a, r * 1.5, z + h - .1), P(b, r * 1.5, z + h - .1), P(b, r * 1.5, z + h), P(a, r * 1.5, z + h), hex, [N(a), N(b), N(b), N(a)]); tri('paint', [x, y, z + h + .001], P(a, r * 1.5, z + h), P(b, r * 1.5, z + h), hex, null, null, 1, [0, 0, 1]); } } };
  pipe(.55, 4.4, .6, .055, '#a04a36'); pipe(-2.6, 2.6, .4, .05, '#e2ded4'); for (const [x, y] of [[3.2, -4.6], [5.9, 1.7], [-6.8, 1.2]]) pipe(x, y, .24, .13, '#e6e2d8');

  // materials: barrel rows down the slope, each tile its own shade
  const N = 128, tx = (fn, srgb) => { const d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = fn(x / N, y / N); d.set([v[0], v[1], v[2], 255].map(q => Math.max(0, Math.min(255, q))), (y * N + x) * 4); } const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / 1.0, 1 / 1.48); t.needsUpdate = true; return t; };
  const shade = Array.from({ length: 16 }, () => .84 + rnd() * .22), at = (u, v) => { const c = u * 4, r = v * 4, i = Math.floor(c), j = Math.floor(r); return { h: Math.pow(Math.sin((c - i) * Math.PI), .7), e: r - j, s: shade[(i + j * 4) % 16] }; };
  const M = (k, o) => new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o }), mats = {
    tile: () => M('tile', { roughness: .88, map: tx((u, v) => { const q = at(u, v), k = 255 * q.s * (.62 + .38 * q.h) * (q.e < .1 ? .66 : .94 + .06 * q.e); return [k, k * .97, k * .95]; }, true), bumpMap: tx((u, v) => { const q = at(u, v), k = 255 * q.h * (.7 + .3 * (1 - q.e)); return [k, k, k]; }), bumpScale: 2 }),
    cap: () => M('cap', { roughness: .85 }), paint: () => M('paint', { roughness: .75 }) };
  for (const [k, q] of Object.entries(B)) { const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', q.p, 3], ['normal', q.n, 3], ['color', q.c, 3], ['uv', q.u, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); const m = new THREE.Mesh(g, mats[k]()); m.name = 'roof_' + k; m.castShadow = m.receiveShadow = true; scene.add(m); }
}
