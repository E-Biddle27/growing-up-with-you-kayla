// Finishing touches for things that looked plain: floors, lawn, trees, the big clock, frames, laundry, bottles, blankets.
// All made in code: no image files, no brands, no faces.
let seed = 21; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const CACHE = {}, keep = (k, f) => CACHE[k] || (CACHE[k] = f());
const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
function tex(THREE, n, fn, srgb = true) {
  const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = fn(x, y), i = (y * n + x) * 4; for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, Array.isArray(c) ? c[k] : c)); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
// wrapping value noise, p cells across the tile
function noise(p) { const L = Array.from({ length: p * p }, rnd); return (u, v) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y), s = t => t * t * (3 - 2 * t), g = (a, b) => L[((b % p + p) % p) * p + ((a % p + p) % p)], fx = s(x - i), fy = s(y - j); return (g(i, j) * (1 - fx) + g(i + 1, j) * fx) * (1 - fy) + (g(i, j + 1) * (1 - fx) + g(i + 1, j + 1) * fx) * fy; }; }

// floors: { map, bumpMap, bumpScale }, laid at 1.2 m a repeat (lawn 3 m)
export function ground(THREE, kind) {
  return keep('g' + kind, () => { const n = 256, big = noise(6), mid = noise(24), fine = noise(96);
    if (kind === 'vinyl' || kind === 'vinylB') {   // from Eric's kitchen photo: squares of about 20 cm with soft marble veins, each tile turned its own way, brown-gray lines
      const n = 512, N = 6, S = n / N, base = kind === 'vinyl' ? [212, 200, 174] : [204, 197, 182], ln = kind === 'vinyl' ? [150, 134, 106] : [150, 141, 124], T = Array.from({ length: N * N }, () => [rnd() - .5, rnd() * 9, rnd() * 9, rnd() * 6.28, rnd()]);
      const at = (x, y) => { const cx = x % S, cy = y % S; return { e: Math.min(cx, cy, S - cx, S - cy), id: Math.floor(x / S) + N * Math.floor(y / S), u: cx / S, v: cy / S }; };
      return { map: tex(THREE, n, (x, y) => { const q = at(x, y), t = T[q.id], c = Math.cos(t[3]), s = Math.sin(t[3]), a = (q.u * c - q.v * s) * .16 + t[1], b = (q.u * s + q.v * c) * .1 + t[2], w = mid(a, b), vein = Math.pow(1 - Math.abs(2 * mid(a * 1.7 + w * .05, b * 1.7) - 1), 5), k = 1 + t[0] * .1 + (w - .5) * .16 - vein * (.05 + .13 * t[4]) + (fine(x / n, y / n) - .5) * .03, m = ss(3.4, 1.4, q.e); return base.map((v, i) => (v * (1 - m) + ln[i] * m) * k); }), bumpMap: tex(THREE, n, (x, y) => 90 + 90 * ss(1, 5, at(x, y).e), false), bumpScale: 1.1 }; }
    if (kind === 'tile') {   // entry: long pale tiles laid like bricks
      const R = 4, H = n / R, W = n / 2, sh = Array.from({ length: 16 }, () => rnd() - .5);
      const at = (x, y) => { const r = Math.floor(y / H), xx = (x + (r % 2) * W / 2) % n, cx = xx % W, cy = y % H; return { line: Math.min(cx, cy, W - cx, H - cy) < 1.6, id: r * 2 + Math.floor(xx / W) }; };
      return { map: tex(THREE, n, (x, y) => { const q = at(x, y), k = 1 + sh[q.id] * .1 + (mid(x / n, y / n) - .5) * .1 + (big(x / n, y / n) - .5) * .08; return (q.line ? [168, 152, 132] : [221, 203, 174]).map(v => v * k); }), bumpMap: tex(THREE, n, (x, y) => at(x, y).line ? 70 : 180, false), bumpScale: 1.6 }; }
    if (kind === 'concrete') return { map: tex(THREE, n, (x, y) => { const u = x / n, v = y / n, k = .93 + (big(u, v) - .5) * .05 + (mid(u, v) - .5) * .05 + (rnd() - .5) * .14 - (rnd() < .012 ? .2 : 0); return [184 * k, 180 * k, 172 * k]; }), bumpMap: tex(THREE, n, () => 120 + rnd() * 90, false), bumpScale: .8 };
    if (kind === 'asphalt') return { map: tex(THREE, n, (x, y) => { const u = x / n, v = y / n, k = .92 + (big(u, v) - .5) * .16 + (rnd() - .5) * .34 + (rnd() < .03 ? .4 : 0); return [92 * k, 92 * k, 96 * k]; }), bumpMap: tex(THREE, n, () => rnd() * 255, false), bumpScale: 1.4 };
    // lawn: short strokes in several greens over soft patches, a little dry
    const buf = new Float32Array(n * n * 3); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const b = big(x / n, y / n), m = mid(x / n, y / n), k = .72 + b * .3 + m * .16, dry = ss(.58, .85, b) * .5; const i = (y * n + x) * 3; buf[i] = (74 + dry * 50) * k; buf[i + 1] = (104 + dry * 20) * k; buf[i + 2] = (50 + dry * 14) * k; }
    for (let s = 0; s < 9000; s++) { let x = rnd() * n, y = rnd() * n; const a = -Math.PI / 2 + (rnd() - .5) * 1.5, L = 4 + rnd() * 6, g = .7 + rnd() * .75, dry = rnd() < .1; for (let t = 0; t < L; t++) { const i = ((Math.floor(y + n) % n) * n + (Math.floor(x + n) % n)) * 3, k = g * (.75 + .5 * t / L); buf[i] = (dry ? 140 : 84) * k; buf[i + 1] = (dry ? 134 : 120) * k; buf[i + 2] = (dry ? 78 : 54) * k; x += Math.cos(a); y += Math.sin(a); } }
    return { map: tex(THREE, n, (x, y) => { const i = (y * n + x) * 3; return [buf[i], buf[i + 1], buf[i + 2]]; }) };
  });
}

// standing blades on the parts of the lawn you walk past. polys: lawn outlines [x, y]; spots: where he can stand; keepOff(x, y): no grass there
export function blades(THREE, polys, spots, keepOff = () => false, max = 16000) {
  const inside = (p, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > p[1]) !== (q[j][1] > p[1]) && p[0] < (q[j][0] - q[i][0]) * (p[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
  seed = 5; const pos = [], nor = [], col = []; let n = 0; const near = spots.filter(s => polys.some(q => inside(s, q)) || polys.some(q => q.some(v => Math.hypot(v[0] - s[0], v[1] - s[1]) < 5)) || true);
  for (let tries = 0; tries < max * 8 && n < max; tries++) {
    const s = near[Math.floor(rnd() * near.length)], r = .5 + 5.5 * Math.sqrt(rnd()), a = rnd() * Math.PI * 2, x = s[0] + Math.cos(a) * r, y = s[1] + Math.sin(a) * r;
    if (!polys.some(q => inside([x, y], q)) || keepOff(x, y)) continue;
    const h = .03 + rnd() * .045, w = .004 + rnd() * .004, d = rnd() * Math.PI, lx = (rnd() - .5) * .05, lz = (rnd() - .5) * .05, dx = Math.cos(d) * w, dz = Math.sin(d) * w, k = .8 + rnd() * .5, dry = rnd() < .08, lo = [.05, .085, .025], hi = dry ? [.36, .33, .14] : [.13 * k, .24 * k, .065 * k];
    pos.push(x - dx, 0, -y - dz, x + dx, 0, -y + dz, x + lx, h, -y + lz); for (let i = 0; i < 3; i++) nor.push(0, 1, 0); col.push(...lo, ...lo, ...hi); n++;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, upright(THREE, 'blade', 1)); m.receiveShadow = true; m.userData.own = true; m.userData.hit = false; m.raycast = () => {}; return m;
}
// two-sided material whose back faces are lit like the front (leaves, blades)
function upright(THREE, key, rough) { return keep('u' + key, () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: THREE.DoubleSide }); m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; m.customProgramCacheKey = () => 'flat2'; return m; }); }

// a tree with a forked trunk and real leaves: h its height, r how far the crown reaches, n leaves. Origin at the foot. night darkens it.
export function leafyTree(THREE, { h = 7, r = 2.6, leaf = 0x5f7d3f, bark = 0x6b5442, n = 5200, size = .17, s = 1, night = false } = {}) {
  seed = 100 + s * 17; const g = new THREE.Group(), K = new THREE.Color(leaf), wood = new THREE.MeshStandardMaterial({ color: bark, roughness: 1 }), dim = night ? .35 : 1, crown = h * .64;
  const limb = (a, b, ra, rb) => { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, d.length(), 9, 1), wood); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.castShadow = m.receiveShadow = true; g.add(m); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), fork = V(.04 * h * .1, h * .33, 0), tr = h * .026; limb(V(0, -.05, 0), fork, tr * 1.5, tr);
  const blobs = [[0, crown + r * .28, 0, r * .72]]; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + rnd() * .6, e = r * (.42 + rnd() * .16), y = crown + (rnd() - .5) * r * .5, R = r * (.44 + rnd() * .14); blobs.push([Math.cos(a) * e, y, Math.sin(a) * e, R]); limb(fork, V(Math.cos(a) * e * .85, y, Math.sin(a) * e * .85), tr * .62, tr * .16); }
  const pos = [], nor = [], col = [], c0 = V(0, crown - r * .3, 0), v = V(0, 0, 0), t = V(0, 0, 0), b = V(0, 0, 0), nn = V(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const B = blobs[Math.floor(rnd() * blobs.length)], z = rnd() * 2 - 1, a = rnd() * Math.PI * 2, q = Math.sqrt(1 - z * z), R = B[3] * (.62 + .42 * Math.sqrt(rnd())), lump = 1 + .12 * Math.sin(a * 3 + z * 5 + B[0]);
    v.set(B[0] + q * Math.cos(a) * R * lump, B[1] + z * R * .82, B[2] + q * Math.sin(a) * R * lump); nn.copy(v).sub(c0).normalize();
    t.set(rnd() - .5, rnd() - .7, rnd() - .5).normalize(); b.crossVectors(t, nn).normalize(); const L = size * (.7 + rnd() * .7), w = L * .42, low = ss(crown - r * .6, crown + r * .7, v.y), sh = (.5 + .55 * low) * (.75 + rnd() * .5) * dim;
    const p0 = v, p1 = [v.x + t.x * L * .5 + b.x * w, v.y + t.y * L * .5 + b.y * w, v.z + t.z * L * .5 + b.z * w], p2 = [v.x + t.x * L, v.y + t.y * L, v.z + t.z * L], p3 = [v.x + t.x * L * .5 - b.x * w, v.y + t.y * L * .5 - b.y * w, v.z + t.z * L * .5 - b.z * w];
    pos.push(p0.x, p0.y, p0.z, ...p1, ...p2, p0.x, p0.y, p0.z, ...p2, ...p3); for (let k = 0; k < 6; k++) { nor.push(nn.x, nn.y, nn.z); col.push(K.r * sh * (1 + (rnd() - .5) * .1), K.g * sh, K.b * sh * .9); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const crownM = new THREE.Mesh(geo, upright(THREE, 'leaf', .9)); crownM.castShadow = crownM.receiveShadow = true; crownM.userData.own = true; g.add(crownM); return g;
}

const std = (THREE, c, r = .8, m = 0) => keep(['s', c, r, m].join(), () => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }));
const put = (THREE, par, geo, mat, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; par.add(q); return q; };
// the huge round clock: open dark metal, Roman numerals as raised strokes. r its radius, facing +z, stopped at ten past ten
export function bigClock(THREE, r) {
  const g = new THREE.Group(), iron = std(THREE, 0x2c2622, .55, .45), T = (R, w) => { const m = put(THREE, g, new THREE.TorusGeometry(R, w, 8, 56), iron); m.scale.z = .7; return m; }; T(r * .97, r * .045); T(r * .64, r * .022); T(r * .16, r * .02);
  const bar = (len, w, x, y, rot, par) => { const m = put(THREE, par, new THREE.BoxGeometry(w, len, .012), iron, x, y, 0); m.rotation.z = rot; return m; }, NUM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'], h = r * .24, w = r * .028;
  NUM.forEach((s, i) => { const n = new THREE.Group(), a = -i * Math.PI / 6; n.position.set(-Math.sin(a) * r * .8, Math.cos(a) * r * .8, 0); n.rotation.z = a; g.add(n); const W = { I: r * .055, V: r * .12, X: r * .12 }; let x = -[...s].reduce((t, c) => t + W[c], 0) / 2; for (const c of s) { const m = x + W[c] / 2; if (c === 'I') bar(h, w, m, 0, 0, n); if (c === 'V') { bar(h, w, m - r * .024, 0, .2, n); bar(h, w * .7, m + r * .024, 0, -.2, n); } if (c === 'X') { bar(h, w, m, 0, .36, n); bar(h, w * .7, m, 0, -.36, n); } x += W[c]; } });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; bar(r * .46, w * .8, Math.cos(a) * r * .4, Math.sin(a) * r * .4, a - Math.PI / 2, g); }
  const hand = (a, L, W) => { const m = bar(L, W, Math.sin(a) * L * .42, Math.cos(a) * L * .42, -a, g); m.position.z = .014; }; hand((10 + 10 / 60) * Math.PI / 6, r * .42, r * .045); hand(Math.PI / 3, r * .62, r * .032); put(THREE, g, new THREE.CylinderGeometry(r * .05, r * .05, .03, 16), iron, 0, 0, .012).rotation.x = Math.PI / 2; return g;
}
// one framed picture facing +z: dark frame, cream mat, a soft plain landscape (no people)
export function framed(THREE, w, h, i = 0) {
  const g = new THREE.Group(), f = std(THREE, 0x1f1b19, .5), t = .022; for (const s of [-1, 1]) { put(THREE, g, new THREE.BoxGeometry(w, t, .028), f, 0, s * (h - t) / 2); put(THREE, g, new THREE.BoxGeometry(t, h, .028), f, s * (w - t) / 2); }
  put(THREE, g, new THREE.BoxGeometry(w - t, h - t, .01), std(THREE, 0xe9e2d2, .9), 0, 0, -.004);
  const pic = keep('pic' + i % 6, () => { const P = [[[182, 196, 206], [122, 134, 118], [92, 96, 74]], [[214, 190, 160], [150, 120, 98], [94, 82, 70]], [[170, 188, 204], [96, 124, 140], [196, 180, 146]], [[206, 206, 198], [132, 142, 124], [116, 104, 82]], [[224, 200, 172], [128, 128, 138], [86, 98, 88]], [[188, 198, 196], [140, 148, 132], [168, 152, 118]]][i % 6], q = noise(5); const pm = new THREE.MeshStandardMaterial({ roughness: .7, map: tex(THREE, 48, (x, y) => { const v = y / 48, u = x / 48, hill = .42 + .12 * Math.sin(u * 5 + i) + .08 * q(u, .3), k = .9 + .2 * q(u, v); return (v > hill ? P[0] : v > hill * .55 ? P[1] : P[2]).map(c => c * k); }) }); pm.userData.surface = 'own'; return pm; });   // own: the wood finish must not touch it
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * .62, h * .6), pic); m.position.z = .004; m.userData.own = true; g.add(m); return g;
}
// white laundry basket with rows of holes and a heap of clothes; w, h, d outside. Origin on the floor.
export function laundryBasket(THREE, w, h, d) {
  const g = new THREE.Group(), p = std(THREE, 0xeeeae0, .5), dk = std(THREE, 0x8f8a80, .9), n = 5, t = .012, B = (a, b, c, x, y, z, m = p) => put(THREE, g, new THREE.BoxGeometry(a, b, c), m, x, y, z);
  B(w - .02, .02, d - .02, 0, .012, 0); B(w - t * 2.4, h * .8, d - t * 2.4, 0, h * .42, 0, dk);   // dark inside, seen through the slots
  for (const y of [.05, h * .3, h * .55, h * .8, h - .03]) { const k = y > h - .05 ? .02 : 0, hh = y > h - .05 ? .06 : .045; for (const s of [-1, 1]) { B(w + k, hh, t, 0, y, s * (d / 2 - t / 2 + k / 2)); B(t, hh, d + k, s * (w / 2 - t / 2 + k / 2), y, 0); } }
  for (const [L, ax] of [[w, 'x'], [d, 'z']]) { const m = Math.round(L / .055); for (let i = 0; i <= m; i++) for (const s of [-1, 1]) { const q = -L / 2 + .012 + i * (L - .024) / m; ax === 'x' ? B(.02, h * .9, t, q, h * .48, s * (d / 2 - t / 2)) : B(t, h * .9, .02, s * (w / 2 - t / 2), h * .48, q); } }
  [[-.2, .02, .1, 0x5b6f8c], [.22, .03, -.12, 0xd9d4c8], [.02, .06, .02, 0x8c5a5a], [-.1, .05, -.2, 0x4a4f55], [.2, .05, .22, 0x9aa58a]].forEach(([x, y, z, c], i) => { const q = put(THREE, g, heap(THREE, w * .5, .09, d * .5, i), std(THREE, c, 1), x * w, h - .01 + y, z * d); q.rotation.y = i * 1.3; }); return g;
}
function heap(THREE, w, h, d, s) { const g = new THREE.SphereGeometry(.5, 14, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .13 * Math.sin(x * 11 + s * 2 + z * 5) + .1 * Math.sin(z * 13 - y * 9 + s); p.setXYZ(i, x * w * k, y * h * 1.5 * k, z * d * k); } g.computeVertexNormals(); return g; }
// front-loading washer or dryer facing +z: rounded door ring, dark glass, a control strip. Origin on the floor.
export function frontLoader(THREE, w, h, d) {
  const g = new THREE.Group(), navy = std(THREE, 0x222f4e, .35, .25), chrome = std(THREE, 0xc6ccd2, .2, .85), glass = std(THREE, 0x0c0f16, .08, .4), B = (a, b, c, x, y, z, m) => put(THREE, g, new THREE.BoxGeometry(a, b, c), m, x, y, z), z = d / 2 - .012;
  B(w - .006, h - .03, d - .03, 0, h / 2 + .012, -.012, navy); B(w - .012, .012, d - .035, 0, h - .001, -.012, std(THREE, 0x2b3a5e, .3, .3)); B(w - .03, .1, .012, 0, h - .075, z, std(THREE, 0x161d30, .3, .3)); B(.17, .045, .006, w * .1, h - .075, z + .008, std(THREE, 0x0a0c10, .15, .2));
  const R = w * .29, cy = h * .47, ring = put(THREE, g, new THREE.TorusGeometry(R, .026, 12, 44), chrome, 0, cy, z + .006); ring.scale.z = .8; const gl = put(THREE, g, new THREE.SphereGeometry(R, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, cy, z); gl.rotation.x = Math.PI / 2; gl.scale.set(1, .22, 1); const kn = put(THREE, g, new THREE.CylinderGeometry(.03, .033, .03, 24), chrome, -w * .27, h - .075, z + .016); kn.rotation.x = Math.PI / 2;
  B(.02, .1, .02, R + .012, cy, z + .03, chrome); B(w - .05, .07, .006, 0, .075, z + .001, std(THREE, 0x1b2540, .4, .2)); return g;
}
// bath things on one shelf: a clear bin, pump bottles, jars; w wide, h tall, d deep. Origin at the middle of the underside.
export function shelfBottles(THREE, w, h, d) {
  const g = new THREE.Group(), C = (r1, r2, hh, x, y, z, m) => put(THREE, g, new THREE.CylinderGeometry(r1, r2, hh, 16), m, x, y, z), wht = std(THREE, 0xf1efe9, .35), black = std(THREE, 0x1d1d20, .4), clear = keep('clr', () => new THREE.MeshStandardMaterial({ color: 0xdfe8ec, roughness: .1, transparent: true, opacity: .32, depthWrite: false }));
  const bottle = (x, z, r, hh, c, top) => { const m = std(THREE, c, .35); C(r, r, hh * .72, x, hh * .36, z, m); C(r * .42, r, hh * .1, x, hh * .77, z, m); if (top === 'pump') { C(r * .22, r * .3, hh * .14, x, hh * .88, z, black); put(THREE, g, new THREE.BoxGeometry(r * 1.3, hh * .035, r * .4), black, x + r * .35, hh * .96, z); } else C(r * .45, r * .45, hh * .14, x, hh * .88, z, top === 'dark' ? black : wht); };
  put(THREE, g, new THREE.BoxGeometry(w * .27, h * .72, d * .85), wht, -w * .35, h * .36, 0); put(THREE, g, new THREE.BoxGeometry(w * .29, h * .06, d * .9), std(THREE, 0xe2ded4, .4), -w * .35, h * .7, 0);
  const bin = new THREE.Mesh(new THREE.BoxGeometry(w * .36, h * .62, d * .85), clear); bin.position.set(w * .0, h * .31 + .004, 0); g.add(bin);
  bottle(-w * .1, .02, .024, h * .8, 0xe9eef0, 'cap'); bottle(-w * .01, -.03, .028, h * .92, 0x7fa9bd, 'pump'); bottle(w * .08, .03, .022, h * .7, 0xd9b9a4, 'cap'); bottle(w * .13, -.03, .024, h * .86, 0xcfd9c4, 'cap');
  bottle(w * .27, -.02, .03, h, 0xe3b764, 'cap'); bottle(w * .37, .03, .026, h * .8, 0xb9a9d6, 'dark'); bottle(w * .45, -.03, .024, h * .9, 0xf0eee8, 'pump'); C(.032, .032, h * .34, w * .27, h * .17, d * .3, std(THREE, 0xefe3cc, .4)); return g;
}
// a soft cover with wrinkles and rows of stitching, same box as before but not flat; sits on y = 0 center
export function rumpled(THREE, w, h, d, { s = 1, quilt = .26 } = {}) {
  const nx = 36, nz = 40, g = new THREE.BoxGeometry(w, h, d, nx, 3, nz), p = g.attributes.position, r = Math.min(h * .48, .034);
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const cx = Math.max(-w / 2 + r, Math.min(w / 2 - r, x)), cy = Math.max(-h / 2 + r, Math.min(h / 2 - r, y)), cz = Math.max(-d / 2 + r, Math.min(d / 2 - r, z)), l = Math.hypot(x - cx, y - cy, z - cz) || 1; x = cx + (x - cx) / l * r; y = cy + (y - cy) / l * r; z = cz + (z - cz) / l * r;
    if (y > 0) { const q = Math.pow(Math.abs(Math.sin(x / quilt * Math.PI)) * Math.abs(Math.sin(z / quilt * Math.PI)), .35), e = ss(0, .12, Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(z))); y += e * (.012 * q - .008 + .006 * Math.sin(x * 9 + z * 5 + s) + .005 * Math.sin(z * 14 - x * 6 + s * 2)); }
    p.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); return g;
}
