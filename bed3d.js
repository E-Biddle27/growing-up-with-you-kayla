// The bed beside the stone base: pinkish gravel, and a red geranium at the corner of the house. One texture made in code, one mesh.
const hash = (i, j, k = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
const TONES = [[206, 164, 152], [192, 146, 134], [216, 182, 170], [198, 156, 144], [178, 134, 124], [222, 198, 186], [186, 156, 148], [168, 144, 138]];
export function gravel(THREE) {
  const n = 256, c = 22, d = new Uint8Array(n * n * 4), w = i => ((i % c) + c) % c;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n * c, v = y / n * c, iu = Math.floor(u), iv = Math.floor(v); let a = 9, b = 9, pi = 0, pj = 0, dx = 0, dy = 0;
    for (let j = iv - 1; j <= iv + 1; j++) for (let i = iu - 1; i <= iu + 1; i++) { const X = i + .15 + .7 * hash(w(i), w(j)) - u, Y = j + .15 + .7 * hash(w(i), w(j), 1) - v, l = Math.hypot(X, Y); if (l < a) { b = a; a = l; pi = w(i); pj = w(j); dx = X; dy = Y; } else if (l < b) b = l; }
    const t = TONES[Math.floor(hash(pi, pj, 2) * TONES.length)], e = b - a, z = Math.min(1, e / .42), gap = .38 + .62 * Math.sqrt(z * (2 - z)), k = gap * (.84 + .3 * hash(pi, pj, 3)) * (1.02 - a * .3 - (dx + dy) * .3) * (.97 + .06 * hash(x, y, 4));   // each pebble a little lighter on one side
    for (let q = 0; q < 3; q++) d[(y * n + x) * 4 + q] = Math.max(0, Math.min(255, t[q] * k)); d[(y * n + x) * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 1, side: THREE.DoubleSide });
}
// loose pebbles on top, and the plant. x east, y north, z up, in meters; the bed runs 7.99..8.96 by 1.04..3.60
export function bedThings(THREE) {
  let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, pos = [], nor = [], col = [], C = new THREE.Color();
  const rgb = (r, g, b, k = 1) => { C.setRGB(r / 255 * k, g / 255 * k, b / 255 * k, THREE.SRGBColorSpace); return [C.r, C.g, C.b]; };
  const V = (x, y, z) => [x, z, -y], tri = (P, N, K) => { for (let i = 0; i < 3; i++) { pos.push(...V(...P[i])); const n = N[i], l = Math.hypot(...n) || 1; nor.push(...V(n[0] / l, n[1] / l, n[2] / l)); col.push(...(K.length === 3 && Array.isArray(K[0]) ? K[i] : K)); } };
  const lump = (x, y, z, r, f, k) => { const a0 = R() * 6, m = 5, ring = [...Array(m)].map((_, i) => { const a = a0 + i / m * 2 * Math.PI, q = r * (.8 + R() * .4); return [x + Math.cos(a) * q, y + Math.sin(a) * q, z + r * f * .25]; }), top = [x, y, z + r * f], n = p => [p[0] - x, p[1] - y, r * .35];
    for (let i = 0; i < m; i++) { const a = ring[i], b = ring[(i + 1) % m]; tri([a, b, top], [n(a), n(b), [0, 0, 1]], k); tri([a, [a[0], a[1], z - .004], b], [n(a), n(a), n(b)], k); tri([b, [a[0], a[1], z - .004], [b[0], b[1], z - .004]], [n(b), n(a), n(b)], k); } };
  for (let i = 0; i < 90; i++) { const x = 8.02 + R() * .91, y = 1.07 + R() * 2.5; if (x < 8.4 && y < 2.52) continue; const t = TONES[Math.floor(R() * TONES.length)]; lump(x, y, .002, .011 + R() * .013, .9, rgb(...t, .95)); }
  // geranium: round leaves on short stems, a few clusters of red flowers above them
  const cx = 8.27, cy = 2.86, leaf = (x, y, z, r, nx, ny, nz, k) => { const l = Math.hypot(nx, ny, nz), N = [nx / l, ny / l, nz / l], u0 = Math.abs(N[2]) > .9 ? [1, 0, 0] : [0, 0, 1], U = [N[1] * u0[2] - N[2] * u0[1], N[2] * u0[0] - N[0] * u0[2], N[0] * u0[1] - N[1] * u0[0]], ul = Math.hypot(...U), A = U.map(q => q / ul), B = [N[1] * A[2] - N[2] * A[1], N[2] * A[0] - N[0] * A[2], N[0] * A[1] - N[1] * A[0]], m = 7, a0 = R() * 6;
    const p = i => { const a = a0 + i / m * 2 * Math.PI, q = r * (i % 2 ? 1 : .88); return [0, 1, 2].map(j => [x, y, z][j] + (A[j] * Math.cos(a) + B[j] * Math.sin(a)) * q + N[j] * r * .22); }, c = k.map(q => q * .72), up = [N[0] * .6 + (x - cx) * 1.2, N[1] * .6 + (y - cy) * 1.2, N[2] * .6 + .5];
    for (let i = 0; i < m; i++) tri([[x, y, z], p(i), p(i + 1)], [up, up, up], [c, k, k]); };
  for (let i = 0; i < 105; i++) { const a = R() * 2 * Math.PI, h = Math.pow(R(), .8), q = (.12 + .16 * Math.sin(Math.PI * Math.min(1, h * .9 + .12))) * (.55 + .45 * R()), x = Math.max(8.03, cx + Math.cos(a) * q), y = cy + Math.sin(a) * q * 1.15, z = .05 + h * .37, t = R();
    leaf(x, y, z, .034 + R() * .022, Math.cos(a) * .8 + (R() - .5) * .6, Math.sin(a) * .8 + (R() - .5) * .6, .5 + R() * .7, rgb(58 + t * 34, 98 + t * 34, 46 + t * 16, .72 + h * .4)); }
  const stem = (x0, y0, z0, x1, y1, z1, w, k) => { const p = (x, y, z, i) => [x + Math.cos(i * 2.094) * w, y + Math.sin(i * 2.094) * w, z]; for (let i = 0; i < 3; i++) { const n = [Math.cos(i * 2.094 + 1.05), Math.sin(i * 2.094 + 1.05), .2]; tri([p(x0, y0, z0, i), p(x0, y0, z0, i + 1), p(x1, y1, z1, i + 1)], [n, n, n], k); tri([p(x0, y0, z0, i), p(x1, y1, z1, i + 1), p(x1, y1, z1, i)], [n, n, n], k); } };
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .4; stem(cx, cy, 0, cx + Math.cos(a) * .12, cy + Math.sin(a) * .13, .3, .005, rgb(84, 92, 52)); }
  for (let i = 0; i < 13; i++) { const a = i * 2.4 + R() * .5, q = .05 + .2 * Math.sqrt(i / 13), x = Math.max(8.06, cx + Math.cos(a) * q), y = cy + Math.sin(a) * q * 1.15, z = .56 - q * .75 + R() * .05, r = .03 + R() * .012;
    stem(cx + Math.cos(a) * q * .7, cy + Math.sin(a) * q * .7, z - .17, x, y, z, .0028, rgb(96, 118, 62));
    lump(x, y, z - r * .55, r * .92, 1.5, rgb(150, 20, 26));
    for (let j = 0; j < 20; j++) { const f = Math.acos(1 - 1.4 * (j + .5) / 20) + (R() - .5) * .2, g = j * 2.4 + (R() - .5) * .5, N = [Math.sin(f) * Math.cos(g), Math.sin(f) * Math.sin(g), Math.cos(f)], t = R(), k = rgb(188 + t * 38, 26 + t * 24, 30 + t * 16), ro = R() * 6, T0 = [-Math.sin(g), Math.cos(g), 0], B0 = [N[1] * T0[2] - N[2] * T0[1], N[2] * T0[0] - N[0] * T0[2], N[0] * T0[1] - N[1] * T0[0]], T = T0.map((q, m) => q * Math.cos(ro) + B0[m] * Math.sin(ro)), B = T0.map((q, m) => B0[m] * Math.cos(ro) - q * Math.sin(ro)), c = [x + N[0] * r, y + N[1] * r, z + N[2] * r * .8], w = .013 + R() * .004, p = (u, v) => c.map((o, m) => o + T[m] * u * w + B[m] * v * w + N[m] * (u * u + v * v) * .0035);
      const nn = [N[0], N[1], N[2] + .25]; tri([p(-1, -.2), p(.2, -1), p(1, .2)], [nn, nn, nn], k); tri([p(-1, -.2), p(1, .2), p(-.2, 1)], [nn, nn, nn], k); } }
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; m.userData.own = true; m.userData.hit = false; m.raycast = () => {}; return m;
}
