// The small things that make the house look lived in: outlets, switches, vents, lights, curtains,
// rugs, towels, plants, the patio shade... drawn from geometry.json `details` (meters, world axes).
// Generic shapes only: no photos, names, labels or logos. Details are never tap targets.
import { surface } from './textures3d.js';
import { couchThrow, shelfTowels } from './soft3d.js';
import { shelfBottles } from './finish3d.js';
import { curtainCloth } from './things3d.js';
// cloth that hangs over a couch: which couch, over its back or an arm, where along it, how wide
const THROWS = { couch_blanket: ['couch_tv', { over: 'back', x: -.4, w: .78, color: 0xefe8d8 }], couch_throw: ['couch_side', { over: 'arm', x: 1, z: .1, w: .5, color: 0xa9b3b8, s: 2 }], dad_couch_throw: ['dad_couch', { over: 'back', x: -.5, w: .6, color: 0x7f8a78, s: 3 }] };

const DIR = { N: [0, 0, -1], S: [0, 0, 1], E: [1, 0, 0], W: [-1, 0, 0] };

// a box with rounded edges: cushions, pillows, mattresses, soft furniture
export function softBox(THREE, w, h, d, r = .04, seg = 4) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001);
  const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); c.set(Math.max(-ix, Math.min(ix, v.x)), Math.max(-iy, Math.min(iy, v.y)), Math.max(-iz, Math.min(iz, v.z)));
    v.sub(c); if (v.lengthSq() > 1e-9) v.normalize().multiplyScalar(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}

export function buildDetails(THREE, G, H, states) {
  if (!G.details) return;
  const root = new THREE.Group(); root.name = 'details'; H.scene.add(root); H.details = root;
  const mats = new Map();
  const M = (hex, rough = .7, metal = 0, kind = null, extra = {}) => {
    const k = [hex, rough, metal, kind, JSON.stringify(extra)].join('|'); if (mats.has(k)) return mats.get(k);
    const m = new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal, ...extra }); if (kind) surface(THREE, m, kind); mats.set(k, m); return m;
  };
  const chrome = M(0xd6d9dc, .18, .9), brass = M(0xc9a25a, .3, .85), dark = M(0x1d1d20, .5), white = M(0xf2efe8, .5, 0, 'paint'), glass = M(0x9fb0bf, .05, .2, null, { transparent: true, opacity: .35, depthWrite: false });
  const glowM = (hex, k = 1.4) => M(0x111111, .4, 0, null, { emissive: hex, emissiveIntensity: k });
  const leaf = [M(0x4f7a42, .8), M(0x3f6a3a, .8), M(0x5e8a4a, .8)];
  const show = d => !d.states || d.states.some(s => states.has(s));
  const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; m.userData.detail = true; parent.add(m); return m; };
  const B = (w, h, d, mat, parent, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, parent, x, y, z);
  const hexOf = c => typeof c === 'string' ? parseInt(c.replace('#', ''), 16) : (c ?? 0xcccccc);
  const lum = h => (((h >> 16) & 255) * .3 + ((h >> 8) & 255) * .59 + (h & 255) * .11) / 255;

  for (const d of G.details) {
    if (!show(d)) continue;
    const [cx, cy, cz] = d.center, [sx, sy, sz] = d.size, col = hexOf(d.color), look = (d.look || '').toLowerCase();
    const g = new THREE.Group(); g.position.set(cx, cz - ({ coffee_maker: .018, coffee_maker_2: .015, porch_pot: .011 }[d.id] || 0), -cy - (d.id === 'coat_hooks' ? .024 : 0)); /* a few sat a finger above what holds them */ root.add(g); H.detailById = H.detailById || {}; H.detailById[d.id] = g; if (d.id === 'coat_hooks' || d.id === 'coats') { g.position.set(d.id === 'coats' ? 3.645 : 3.693, cz, -5.578); g.rotation.y = -Math.PI / 2; g.scale.x = .75; } else if (/^laundry_(broom|dustpan)$/.test(d.id)) g.position.z += .028;
    const W = sx, Hh = sz, D = sy;                       // three.js extents: x, y (up), z
    const f = DIR[d.faces] || null, n = f ? new THREE.Vector3(...f) : null;
    const front = (k = .5) => n ? [n.x * W * k, 0, n.z * D * k] : [0, 0, 0];
    const flatW = f && f[0] === 0 ? W : D;              // width across the face
    const base = M(col, .7, 0, null);
    try {
      switch (d.shape) {
        case 'box': {
          if (/outlet/.test(look)) { B(W, Hh, D, white, g); for (const yy of [-.025, .025]) { const [a, , c] = front(.6); for (const xx of [-.008, .008]) { const s = B(f[0] === 0 ? .004 : .006, .012, f[0] === 0 ? .006 : .004, dark, g, a + (f[0] === 0 ? xx : 0), yy, c + (f[0] === 0 ? 0 : xx)); s.castShadow = false; } } break; }
          if (/switch|plate/.test(look)) { B(W, Hh, D, /brass/.test(look) ? brass : white, g); const [a, , c] = front(.7); B(f && f[0] === 0 ? .014 : .012, .03, f && f[0] === 0 ? .012 : .014, white, g, a, 0, c); break; }
          if (/vent/.test(look)) { B(W, Hh, D, white, g); for (let i = -3; i <= 3; i++) { const s = B(W > D ? W * .85 : .004, .004, W > D ? .004 : D * .85, M(0x6d6d6a, .8), g, W > D ? 0 : i * D / 9, -Hh / 2 - .001, W > D ? i * D / 9 : 0); s.castShadow = false; } break; }
          if (/lantern|doorbell|porch light/.test(look)) { B(W, Hh, D, dark, g); const [a, , c] = front(.3); B(W * .7, Hh * .6, D * .7, glowM(0xffd9a0, d.light ? .5 : .2), g, a, 0, c); break; }
          if (/hood/.test(look)) { B(W, Hh, D, white, g); B(W * .8, .01, D * .6, glowM(0xfff0d0, .4), g, 0, -Hh / 2 - .005, 0); break; }
          if (/coffee maker|coffee machine/.test(look)) { B(W, Hh, D, M(0x18181a, .4), g); const [a, , c] = front(.35); mesh(new THREE.CylinderGeometry(Math.min(W, D) * .3, Math.min(W, D) * .26, Hh * .4, 14), glass, g, a, -Hh * .25, c); break; }
          if (/toaster/.test(look)) { mesh(softBox(THREE, W, Hh, D, .03), M(0xc8ccd0, .25, .8), g); for (const k of [-.25, .25]) B(W > D ? W * .6 : .02, .01, W > D ? .02 : D * .6, dark, g, W > D ? 0 : k * D, Hh / 2, W > D ? k * D : 0); break; }
          if (/dishwasher/.test(look)) { B(W, Hh, D, M(0x26272a, .35, .3), g); const [a, , c] = front(.6); B(f[0] === 0 ? W * .8 : .02, .02, f[0] === 0 ? .02 : D * .8, chrome, g, a, Hh * .4, c); break; }
          if (/nightstand/.test(look)) { const w = M(col, .6, 0, 'wood'); B(W, Hh, D, w, g); const [a, , c] = front(.51); B(f[0] === 0 ? W * .9 : .004, .006, f[0] === 0 ? .004 : D * .9, M(0x3a2a20, .6), g, a, Hh * .25, c); mesh(new THREE.SphereGeometry(.015, 10, 8), brass, g, a * 1.04, Hh * .32, c * 1.04); break; }
          if (/slippers/.test(look)) { for (let i = 0; i < 4; i++) { const big = i < 2, s = mesh(softBox(THREE, big ? .11 : .09, .05, big ? .28 : .23, .025), M(big ? 0x4a4f5c : 0xd7b8c4, .95, 0, 'fabric'), g, (i - 1.5) * .13, -Hh / 2 + .025, 0); s.rotation.y = (i % 2 ? .12 : -.1); } break; }
          if (/tower|pc/.test(look)) { B(W, Hh, D, M(0x111214, .4), g); const [a, , c] = front(.51); B(f[0] === 0 ? .01 : .004, .01, f[0] === 0 ? .004 : .01, glowM(0x3b6dff, 2), g, a, Hh * .4, c); break; }
          if (/power strip/.test(look)) { B(W, Math.min(Hh, .04), D, white, g, 0, -Hh / 2 + .02, 0); break; }
          if (/basket/.test(look)) { mesh(softBox(THREE, W, Hh, D, .02), M(0xb58b5a, .95, 0, 'fabric'), g); break; }
          if (/roller shade|blinds/.test(look)) { B(W, Hh, D, M(col, .9, 0, 'fabric'), g); break; }
          if (/downspout|gutter/.test(look)) { B(W, Hh, D, white, g); break; }
          if (/air condition/.test(look)) { B(W, Hh, D, M(0x9a9c9e, .5, .3), g); for (let i = 0; i < 8; i++) B(W * .9, .006, D + .004, M(0x6a6c6e, .6), g, 0, -Hh / 2 + (i + .5) * Hh / 8, 0); break; }
          if (/bin|trash/.test(look)) { mesh(softBox(THREE, W, Hh, D, .02), M(col, .6), g); break; }
          if (/wood/.test(look)) { B(W, Hh, D, M(col, .6, 0, 'wood'), g); break; }
          if (/ledge|cap|shelf/.test(look)) { B(W, Hh, D, white, g); break; }
          if (/curb|concrete/.test(look)) { B(W, Hh, D, M(col, .95, 0, 'paint'), g); break; }
          if (/tv stand|stand/.test(look)) { B(W, Hh, D, M(col, .5, 0, 'wood'), g); break; }
          B(W, Hh, D, lum(col) > .8 ? white : base, g); break;
        }
        case 'cylinder': {
          if (/smoke/.test(look)) { mesh(new THREE.CylinderGeometry(W / 2, W / 2, Hh, 24), white, g); mesh(new THREE.SphereGeometry(.004, 6, 4), glowM(0x33ff66, 2), g, W * .3, -Hh / 2, 0); break; }
          if (/pole/.test(look)) { mesh(new THREE.CylinderGeometry(.025, .03, Hh, 10), M(0x5a4a3a, .6, 0, 'wood'), g); break; }
          if (/soap/.test(look)) { mesh(new THREE.CylinderGeometry(W * .4, W * .45, Hh * .7, 14), M(0xf4f1ea, .3), g, 0, -Hh * .15, 0); mesh(new THREE.CylinderGeometry(W * .12, W * .15, Hh * .3, 10), brass, g, 0, Hh * .35, 0); break; }
          if (/cooker/.test(look)) { mesh(softBox(THREE, W, Hh, D, .06), M(0xf4f2ee, .35), g); break; }
          mesh(new THREE.CylinderGeometry(Math.min(W, D) / 2 * .95, Math.min(W, D) / 2 * .85, Hh, 18), lum(col) > .8 ? white : M(col, .6), g); break;
        }
        case 'dome': { const r = W / 2; const dm = mesh(new THREE.SphereGeometry(r * .9, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0xf6f1e6, .3, 0, null, { emissive: 0xffe9c4, emissiveIntensity: .12, transparent: true, opacity: .95 }), g, 0, Hh / 2, 0); dm.scale.y = Hh / r * 1.1; dm.castShadow = false; dm.userData.ceilingLight = true;
          const rim = mesh(new THREE.TorusGeometry(r * .9, .008, 6, 32), brass, g, 0, Hh / 2 - .005, 0); rim.rotation.x = Math.PI / 2; H.ceilingLights = H.ceilingLights || []; H.ceilingLights.push(dm); break; }
        case 'rug': { mesh(softBox(THREE, W, Math.max(Hh, .012), D, .006, 2), M(col, 1, 0, 'carpet'), g); break; }
        case 'curtain': {
          const across = f && f[0] === 0 ? 'x' : 'z', L = across === 'x' ? W : D, T = across === 'x' ? D : W, n2 = Math.max(4, Math.round(L / .09)), stripes = /stripe/.test(look);
          // clear of the window's sill and trim, which showed through the folds
          if (f) for (const w of G.walls) for (const o of w.openings) if (o.kind === 'window') { const mx = (o.a[0] + o.b[0]) / 2 - cx, my = (o.a[1] + o.b[1]) / 2 - cy, off = -(mx * f[0] - my * f[2]), lat = Math.abs(f[0] ? my : mx); if (Math.abs(off) < .3 && lat < Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]) / 2 + .5) { const need = w.thickness / 2 + .04 + .425 * T - off; if (need > 0) { g.position.x += f[0] * need; g.position.z += f[2] * need; } } }
          const cm = M(col, .95, 0, 'fabric', /sheer/.test(look) ? { transparent: true, opacity: .75 } : {});
          if (!stripes) {   // cloth with real folds; grommet curtains ride on their rod by rings, and the big front window's are nearly closed
            const big = /^living_curtain_/.test(d.id), LL = big ? 1.05 : L, tied = /tied/.test(look), rod = /grommet/.test(look) && G.details.find(q => q.shape === 'rod' && q.room === d.room); if (big) g.position.z += (d.id.endsWith('_l') ? 1 : -1) * (LL - L) / 2;
            const up = rod ? .045 : 0, cl = M(col, .95, 0, 'fabric', { side: 2, vertexColors: true, ...(/sheer/.test(look) ? { transparent: true, opacity: .8 } : {}) }), c = curtainCloth(THREE, LL, Hh + up, Math.max(T, .06), cl, { rings: rod ? [rod.center[2] - cz - up / 2, across === 'x' ? -rod.center[1] - g.position.z : rod.center[0] - g.position.x] : null, seed: cx + cy, tied, room: f ? (f[0] || f[2]) : 1 }); c.position.y = up / 2; if (across === 'z') c.rotation.y = Math.PI / 2; g.add(c);
          } else for (let i = 0; i < n2; i++) { const t = -L / 2 + (i + .5) * L / n2, off = (i % 2 ? .2 : -.2) * T, piece = across === 'x' ? B(L / n2 + .012, Hh, T * .45, cm, g, t, 0, off) : B(T * .45, Hh, L / n2 + .012, cm, g, off, 0, t); piece.receiveShadow = true; }
          if (stripes) { const lt = .008, lo = -(f ? (f[0] || f[2]) : 1) * (.425 * T + lt / 2 - .003), li = across === 'x' ? B(L - .01, Hh - .03, lt, cm, g, 0, 0, lo) : B(lt, Hh - .03, L - .01, cm, g, lo, 0, 0); li.receiveShadow = true; }   // lining
          if (d.id === 'madison_curtain_l') { const rod = mesh(new THREE.CylinderGeometry(.008, .008, 1.4, 10), white, g, .5485, Hh / 2 + .004, 0); rod.rotation.z = Math.PI / 2; for (const e of [-.7, .7]) { mesh(new THREE.SphereGeometry(.016, 10, 8), white, g, .5485 + e, Hh / 2 + .004, 0); B(.014, .014, .095, white, g, .5485 + e * .97, Hh / 2 + .004, .045); } }   // the rod both curtains hang from
          if (stripes && /tied/.test(look)) { const tie = across === 'x' ? B(L * .8, .03, T, M(col, .9), g, 0, 0, 0) : B(T, .03, L * .8, M(col, .9), g, 0, 0, 0); tie.castShadow = false; }
          if (stripes) for (let k = 0; k < 7; k++) { const s = across === 'x' ? B(L * .98, .012, T * 1.02, M(k % 2 ? 0x1a1a1a : 0xa33a3a, .9), g, 0, -Hh / 2 + .3 + k * .2, 0) : B(T * 1.02, .012, L * .98, M(k % 2 ? 0x1a1a1a : 0xa33a3a, .9), g, 0, -Hh / 2 + .3 + k * .2, 0); s.castShadow = false; }
          break;
        }
        case 'rod': {
          const L = Math.max(W, D, Hh), axis = W >= D && W >= Hh ? 'x' : D >= Hh ? 'z' : 'y', r = Math.max(.008, Math.min(W, D, Hh) / 2);
          const m = mesh(new THREE.CylinderGeometry(r, r, L, 10), /wood|bar under|stop/.test(look) && !/steel/.test(look) ? M(0xd8d6d0, .3, .6) : chrome, g); if (axis === 'x') m.rotation.z = Math.PI / 2; if (axis === 'z') m.rotation.x = Math.PI / 2;
          if (/hanger|coats/.test(look)) for (let i = 0; i < 5; i++) { const t = -L / 2 + (i + .7) * L / 5, c = /coats/.test(look) ? mesh(softBox(THREE, .08, .85, .45, .04), M([0x2b2f3a, 0x6a2f2f, 0x5a5f4a, 0x1d1d1f][i % 4], .95, 0, 'fabric'), g, axis === 'x' ? t : 0, -.45, axis === 'z' ? t : 0) : mesh(new THREE.TorusGeometry(.12, .004, 4, 3), M(0xd8d6d0, .3, .6), g, axis === 'x' ? t : 0, -.08, axis === 'z' ? t : 0); if (axis === 'x') c.rotation.y = Math.PI / 2; }
          break;
        }
        case 'cushion': { const m = mesh(softBox(THREE, W, Hh, D, Math.min(W, Hh, D) * .45, 5), M(col, .95, 0, 'bedding'), g); m.scale.set(1, 1, 1); break; }
        case 'cloth_box': {
          const T = THROWS[d.id], sofa = T && G.objects.find(o => o.id === T[0]);
          if (sofa) { const q = DIR[sofa.faces], side = q[0] !== 0, t = couchThrow(THREE, { w: side ? sofa.size[1] : sofa.size[0], d: side ? sofa.size[0] : sofa.size[1] }, T[1]); g.position.set(sofa.center[0], sofa.bottom || 0, -sofa.center[1]); g.rotation.y = Math.atan2(q[0], q[2]); g.add(t); break; }
          const cm = M(col, .95, 0, 'fabric');
          if (/robe|jacket/.test(look)) { const k = /two/.test(look) ? 2 : 1, cols = /robe/.test(look) ? [0x2d3140, 0xe9e2d6] : [0x1f2229, 0x6e2a2c]; for (let i = 0; i < k; i++) mesh(softBox(THREE, f && f[0] === 0 ? W / k * .8 : W, Hh, f && f[0] === 0 ? D : D / k * .8, .05), M(cols[i], .95, 0, 'fabric'), g, f && f[0] === 0 ? (i - (k - 1) / 2) * W / k : 0, 0, f && f[0] === 0 ? 0 : (i - (k - 1) / 2) * D / k); break; }
          mesh(softBox(THREE, W, Hh, D, Math.min(W, Hh, D) * .4, 4), cm, g); break;
        }
        case 'stack': {
          if (d.id === 'china_things' || d.id === 'cart_shelf_things') break;   // the cabinet and the cart bring their own
          const cols = /towel/.test(look) ? [0xf4f2ec, 0xeeebe4] : /plate|bowl|glass/.test(look) ? [0xf4f1ea, 0xe6e9ec, 0xd8dde2] : /book|game/.test(look) ? [0x7a4a3a, 0x3a4a6a, 0x5d6b4a, 0xc9b48a, 0x2f2f35, 0x8a3a3a] : /bins|bottle/.test(look) ? [0xf2f2f2, 0xdfe7ea, 0x9fc6d9, 0xe8d39a] : /shoe/.test(look) ? [0x2a2a2e, 0x7a6a5a, 0xe0ddd5, 0x4a5a7a] : [0xa98d6a, 0x6f7f99, 0xc7a2ae, 0xd9cfb8, 0x8a6a4a];
          const long = W >= D ? 'x' : 'z', L = long === 'x' ? W : D, T = long === 'x' ? D : W;
          if (d.id === 'bath_shelf_bins') { const t = shelfBottles(THREE, W, Hh, D); t.position.y = -Hh / 2; g.add(t); break; }
          if (d.id === 'bath_towels') { const t = shelfTowels(THREE, W, Hh, D); t.position.y = -Hh / 2; g.add(t); break; }
          if (/towel/.test(look)) { for (const s of [-.25, .25]) for (let k = 0; k < 4; k++) mesh(softBox(THREE, long === 'x' ? L * .42 : T * .9, Hh / 4 * .9, long === 'x' ? T * .9 : L * .42, .02), M(cols[k % 2], 1, 0, 'bedding'), g, long === 'x' ? s * L : 0, -Hh / 2 + (k + .5) * Hh / 4, long === 'x' ? 0 : s * L); break; }
          let x = -L / 2; let i = 0;
          while (x < L / 2 - .02) { const w = /book|game/.test(look) ? .025 + ((i * 7) % 5) * .008 : .06 + ((i * 5) % 4) * .03, h = Hh * (.55 + ((i * 3) % 5) * .09); const m = long === 'x' ? B(w * .92, h, T * .85, M(cols[i % cols.length], .8), g, x + w / 2, -Hh / 2 + h / 2, 0) : B(T * .85, h, w * .92, M(cols[i % cols.length], .8), g, 0, -Hh / 2 + h / 2, x + w / 2); m.castShadow = false; x += w; i++; }
          break;
        }
        case 'plant': case 'bush': {
          const r = Math.min(W, D) / 2, pot = d.shape === 'plant' && /pot|potted/.test(look);
          if (pot) mesh(new THREE.CylinderGeometry(r * .55, r * .42, Hh * .35, 14), M(/clay/.test(look) ? 0xa85d3e : 0xe9e5dc, .8), g, 0, -Hh / 2 + Hh * .175, 0);
          const n3 = d.shape === 'bush' ? 9 : 12, y0 = pot ? -Hh / 2 + Hh * .45 : -Hh / 2 + Hh * .35;
          for (let i = 0; i < n3; i++) { const a = i * 2.4, rr = r * (.25 + .55 * ((i * 37) % 10) / 10), s = mesh(new THREE.IcosahedronGeometry(d.shape === 'bush' ? r * .55 : r * .32, 1), leaf[i % 3], g, Math.cos(a) * rr * (W / Math.max(W, D)), y0 + ((i * 13) % 7) / 7 * Hh * (pot ? .45 : .55), Math.sin(a) * rr * (D / Math.max(W, D))); s.scale.set(1, d.shape === 'bush' ? .8 : .55, 1); s.rotation.set(i, i * 2, 0); }
          break;
        }
        case 'planter': { const wood = M(0x7a5a3e, .8, 0, 'wood'); for (const [a, b, w, dd] of [[0, D / 2, W, .03], [0, -D / 2, W, .03], [W / 2, 0, .03, D], [-W / 2, 0, .03, D]]) B(w, Hh, dd, wood, g, a, 0, b); B(W - .04, .02, D - .04, M(0x3d2c20, 1), g, 0, Hh / 2 - .04, 0); break; }
        case 'chair': {
          const wood = M(col, .6, 0, 'wood'), seatY = -Hh / 2 + Hh * .5, s = Math.min(W, D);
          B(s, .04, s, wood, g, 0, seatY, 0); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) B(.035, Hh * .5, .035, wood, g, a * (s / 2 - .03), -Hh / 2 + Hh * .25, b * (s / 2 - .03));
          const bk = f ? [-f[0], -f[2]] : [0, 1]; for (let k = 0; k < 4; k++) B(bk[0] ? .025 : s * .9, .04, bk[0] ? s * .9 : .025, wood, g, bk[0] * (s / 2 - .02), seatY + .12 + k * Hh * .11, bk[1] * (s / 2 - .02));
          for (const sgn of [-1, 1]) B(.035, Hh * .5, .035, wood, g, bk[0] ? bk[0] * (s / 2 - .02) : sgn * (s / 2 - .03), seatY + Hh * .25, bk[1] ? bk[1] * (s / 2 - .02) : sgn * (s / 2 - .03));
          break;
        }
        case 'table': { const m = M(col, .6, 0, 'wood'); mesh(new THREE.CylinderGeometry(W / 2, W / 2, .04, 28), m, g, 0, Hh / 2 - .02, 0); mesh(new THREE.CylinderGeometry(.04, .05, Hh - .04, 10), m, g, 0, -.02, 0); mesh(new THREE.CylinderGeometry(W * .25, W * .28, .03, 20), m, g, 0, -Hh / 2 + .015, 0); break; }
        case 'cloth': {
          if (!d.corners) { B(W, .02, D, M(col, .95, 0, 'fabric'), g); break; }
          g.position.set(0, 0, 0); const C = d.corners.map(([x, y, z]) => new THREE.Vector3(x, z, -y)), seg = 10, pos = [], idx = [];
          for (let j = 0; j <= seg; j++) for (let i = 0; i <= seg; i++) { const u = i / seg, v = j / seg, a = C[0].clone().lerp(C[1], u), b = C[3].clone().lerp(C[2], u), p = a.lerp(b, v); p.y -= .18 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI); pos.push(p.x, p.y, p.z); }
          for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i; idx.push(a, a + 1, a + seg + 1, a + 1, a + seg + 2, a + seg + 1); }
          const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
          mesh(geo, M(col, .95, 0, 'fabric', { side: THREE.DoubleSide, transparent: true, opacity: .92 }), g); break;
        }
        case 'glow': if (/fireplace/.test(look)) break; /* the fireplace draws its own insert */ if (d.id === 'stove_clock') { B(.755, .2, .046, dark, g, 0, -.042, -.019); B(.1, .034, .01, glowM(col, 1.2), g, 0, 0, .008).castShadow = false; for (const x of [-.3, -.2, .2, .3]) { const k = mesh(new THREE.CylinderGeometry(.02, .022, .02, 14), chrome, g, x, -.01, .012); k.rotation.x = Math.PI / 2; } break; } /* the panel at the back of the stove: clock and knobs */ { const m = B(W, Hh, D, /fireplace|insert/.test(look) ? M(0x111114, .15, .3, null, { emissive: 0xff7a30, emissiveIntensity: .08 }) : glowM(col, /clock/.test(look) ? 1.2 : 2), g); m.castShadow = false; if (/strip/.test(look)) { H.ledStrips = H.ledStrips || []; H.ledStrips.push(m); } break; }
        case 'blinds': { let W = sx, D = sy; const across = sx > sy ? 'x' : 'z', k = Math.max(6, Math.round(Hh / .025));
          // they hang inside the window frame: centered in the opening, a finger clear of the trim on each side, just in front of the glass
          for (const w of G.walls) for (const o of w.openings) if (o.kind === 'window' && Math.hypot((o.a[0] + o.b[0]) / 2 - cx, (o.a[1] + o.b[1]) / 2 - cy) < .3 && f) { const mx = (o.a[0] + o.b[0]) / 2, my = (o.a[1] + o.b[1]) / 2, wide = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]) - .036; if (across === 'x') W = wide; else D = wide; g.position.set(mx + f[0] * .044, (o.head ?? 2.1) - .018 - .04 - Hh / 2, -my + f[2] * .044); }
          for (let i = 0; i < k; i++) { const s = across === 'x' ? B(W, .004, .03, white, g, 0, -Hh / 2 + (i + .5) * Hh / k, 0) : B(.03, .004, D, white, g, 0, -Hh / 2 + (i + .5) * Hh / k, 0); s.rotation[across === 'x' ? 'x' : 'z'] = .35; s.castShadow = false; } B(across === 'x' ? W : .044, .04, across === 'x' ? .044 : D, white, g, 0, Hh / 2 + .02, 0); break; }
        case 'lamp': { mesh(new THREE.CylinderGeometry(W * .1, W * .25, Hh * .58, 14), M(0xd8cbb4, .5), g, 0, -Hh / 2 + Hh * .29, 0);   /* the base runs up into the shade */ const sh = mesh(new THREE.CylinderGeometry(W * .32, W * .48, Hh * .45, 18, 1, true), M(0xf3ead8, .8, 0, null, { emissive: 0xffd9a0, emissiveIntensity: .15, side: THREE.DoubleSide }), g, 0, Hh * .25, 0); sh.userData.lampShade = true; H.lampShades = H.lampShades || []; H.lampShades.push(sh); break; }
        case 'faucet': { mesh(new THREE.CylinderGeometry(.015, .02, Hh * .8, 10), chrome, g, 0, -Hh * .1, 0); const arc = mesh(new THREE.TorusGeometry(Math.max(W, D) * .3, .012, 6, 12, Math.PI), chrome, g, 0, Hh * .3, 0); if (f) arc.rotation.y = Math.atan2(f[0], f[2]) + Math.PI / 2; if (/two handles/.test(look)) for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(.012, .012, .03, 8), chrome, g, f && f[0] === 0 ? s * W * .4 : 0, -Hh / 2 + .02, f && f[0] === 0 ? 0 : s * D * .4); break; }
        case 'gutter': { B(W, Hh, D, white, g); break; }
        case 'bulbs': { B(W, .02, .02, chrome, g, 0, Hh * .2, 0); const k = Math.max(3, Math.round(W / .14)); for (let i = 0; i < k; i++) { const bb = mesh(new THREE.SphereGeometry(.03, 12, 8), M(0xfff8ea, .2, 0, null, { emissive: 0xfff0d0, emissiveIntensity: d.light ? .5 : .2 }), g, -W / 2 + (i + .5) * W / k, -Hh * .1, f ? f[2] * .02 : 0); bb.castShadow = false; } break; }
        case 'jug': { mesh(softBox(THREE, W, Hh, D, .03), M(0xf2f0ea, .4), g); mesh(new THREE.CylinderGeometry(.025, .025, .04, 10), M(0x3a6ab0, .4), g, W * .25, Hh / 2 + .02, 0); break; }
        case 'roll': { const r = mesh(new THREE.CylinderGeometry(Hh / 2, Hh / 2, Math.max(W, D) < .03 ? .1 : Math.max(W, D), 16), M(0xf8f6f0, 1, 0, 'bedding'), g); r.rotation.z = Math.PI / 2; if (D > W) r.rotation.set(Math.PI / 2, 0, 0); break; }
        case 'basin': {   // set in the counter: a steel rim and a dark inside drawn just above the counter top, since the counter is solid
          const y = Hh / 2 + .003, r = .022, dk = M(0x7d8287, .45, .35), dk2 = M(0x5d6166, .5, .35);
          const pl = (w, h, m, yy) => { const q = mesh(new THREE.PlaneGeometry(w, h), m, g, 0, yy, 0); q.rotation.x = -Math.PI / 2; };
          pl(W - r, D - r, dk, y); pl(W - .09, D - .09, dk2, y + .002);
          for (const s of [-1, 1]) { mesh(new THREE.BoxGeometry(r, .012, D), chrome, g, s * (W - r) / 2, y, 0); mesh(new THREE.BoxGeometry(W, .012, r), chrome, g, 0, y, s * (D - r) / 2); }
          mesh(new THREE.CylinderGeometry(.025, .025, .004, 16), chrome, g, 0, y + .003, 0); break; }
        case 'bowl': { const b = mesh(new THREE.SphereGeometry(Math.min(W, D) / 2, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(col, .5, 0, null, { side: THREE.DoubleSide }), g, 0, Hh / 2, 0); b.scale.set(W / Math.min(W, D), Hh / (Math.min(W, D) / 2), D / Math.min(W, D)); if (d.shape === 'bowl') for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(.02, 6, 4), M([0xd9a35a, 0xb5562f, 0xe8d39a][i % 3], .8), g, (i % 3 - 1) * .03, Hh * .3, (i > 2 ? .02 : -.02)); break; }
        case 'stool': { mesh(softBox(THREE, W, Hh * .25, D, .02), M(0xf4f2ee, .5), g, 0, Hh * .375, 0); for (const s of [-1, 1]) B(W > D ? .03 : W, Hh * .75, W > D ? D : .03, M(0xf4f2ee, .5), g, W > D ? s * W * .4 : 0, -Hh * .125, W > D ? 0 : s * D * .4); break; }
        case 'stick': { mesh(new THREE.CylinderGeometry(.012, .012, Hh, 8), M(col, .5, .3), g, 0, 0, 0).rotation.z = .08; mesh(softBox(THREE, Math.max(W, .08) * .9, .06, Math.max(D, .05) * .9, .02), M(/broom/.test(look) ? 0xb59a5a : col, .8), g, 0, -Hh / 2 + .03, 0); break; }
        case 'reel': { const r = Math.min(Hh, D) / 2; for (const s of [-1, 1]) { const wh = mesh(new THREE.CylinderGeometry(r * .62, r * .62, .012, 18), M(0x2a2a2a, .6), g, s * W * .34); wh.rotation.z = Math.PI / 2; } for (let i = -2; i <= 2; i++) { const hose = mesh(new THREE.TorusGeometry(r * (i % 2 ? .74 : .8), .02, 8, 24), M(0x3f7a4a, .6), g, i * .03); hose.rotation.y = Math.PI / 2; } B(.16, .05, .05, M(0x2a2a2a, .6), g, .05, 0, 0); B(.02, .3, .14, M(0x2a2a2a, .6), g, .115, 0, 0); break;   /* discs with the green hose wound between, on a wall plate */ }
        case 'ring': { const m = mesh(new THREE.RingGeometry(Math.min(W, D) * .15, Math.min(W, D) / 2, 32), M(0x4a3626, 1, 0, 'carpet', { side: THREE.DoubleSide }), g); m.rotation.x = -Math.PI / 2; m.castShadow = false; break; }
        case 'mailbox': { const Lp = cz - Hh / 2; mesh(new THREE.CylinderGeometry(.045, .045, Lp, 8), M(0x6b5644, .8, 0, 'wood'), g, 0, -Hh / 2 - Lp / 2, 0); const bx = mesh(softBox(THREE, W, Hh, D, .06), M(0x1b1b1e, .4, .4), g, 0, 0, 0); bx.castShadow = true; break; }
        case 'hooks': { B(W, Hh, D, M(col, .6, 0, 'wood'), g); for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(.012, 8, 6), brass, g, -W / 2 + (i + .5) * W / 4, -.02, f ? f[2] * .02 : 0); break; }
        case 'papers': { const cols = [0xf8f5ea, 0xfff4c2, 0xe0f0ff, 0xffe0e8, 0xf4f4f4]; for (let i = 0; i < 9; i++) { const pw = .15 + ((i * 7) % 4) * .03, ph = .2 + ((i * 3) % 3) * .04, along = f && f[0] === 0 ? 'x' : 'z', L = along === 'x' ? W : D, t = -L / 2 + ((i * 37) % 100) / 100 * (L - pw) + pw / 2, y = -Hh / 2 + ((i * 53) % 100) / 100 * (Hh - ph) + ph / 2; const p = along === 'x' ? B(pw, ph, .002, M(cols[i % 5], .9), g, t, y, 0) : B(.002, ph, pw, M(cols[i % 5], .9), g, 0, y, t); const out = .004 + i * .0016; p.position.x += f ? f[0] * out : 0; p.position.z += f ? f[2] * out : 0; p.rotation[along === 'x' ? 'z' : 'x'] = ((i % 3) - 1) * .06; p.castShadow = false; } break; }
        case 'dots': { const along = W >= D ? 'x' : 'z', L = Math.max(W, D); for (let i = 0; i < 8; i++) { const t = -L / 2 + (i + .5) * L / 8; for (const yy of [-Hh * .35, Hh * .35]) B(.012, .04, .012, brass, g, along === 'x' ? t : 0, yy, along === 'z' ? t : 0).castShadow = false; } break; }
        case 'bins': { const cs = [0x1b1b1e, 0x2f4f8a, 0x3f6a3a], k = 3, along = W >= D ? 'x' : 'z', L = Math.max(W, D); for (let i = 0; i < k; i++) { const t = -L / 2 + (i + .5) * L / k; mesh(softBox(THREE, along === 'x' ? L / k * .85 : Math.min(W, D), Hh * .92, along === 'x' ? Math.min(W, D) : L / k * .85, .03), M(cs[i], .6), g, along === 'x' ? t : 0, -Hh * .04, along === 'z' ? t : 0); mesh(softBox(THREE, along === 'x' ? L / k * .9 : Math.min(W, D) * 1.05, Hh * .06, along === 'x' ? Math.min(W, D) * 1.05 : L / k * .9, .02), M(cs[i], .5), g, along === 'x' ? t : 0, Hh * .45, along === 'z' ? t : 0); } break; }
        case 'lines': { const m = M(0x8a867f, 1); B(W, .004, .02, m, g, 0, 0, 0).castShadow = false; B(.02, .004, D, m, g, 0, 0, 0).castShadow = false; break; }
        case 'line': { if (!d.ends) { B(W, Hh, D, white, g); break; } g.position.set(0, cz, 0); const [[x1, y1], [x2, y2]] = d.ends, L = Math.hypot(x2 - x1, y2 - y1), m = B(L, Hh, .17, white, g, (x1 + x2) / 2, 0, -(y1 + y2) / 2); m.rotation.y = Math.atan2(y2 - y1, x2 - x1); break; }
        case 'mirror': { B(W, Hh, D, M(0xc9d3dc, .05, .9), g); for (const [a, b, c, e] of [[0, Hh / 2, 1, .03], [0, -Hh / 2, 1, .03]]) B(W + .01, e, D + .02, M(0x5a4030, .6, 0, 'wood'), g, a, b, 0); break; }
        case 'dresser': { const w = M(col, .6, 0, 'wood'); B(W, Hh, D, w, g); const [a, , c] = front(.505); for (let k = 0; k < 3; k++) { B(f[0] === 0 ? W * .92 : .005, .005, f[0] === 0 ? .005 : D * .92, M(0x3a2a20, .6), g, a, -Hh / 2 + (k + 1) * Hh / 3.2, c); for (const s of [-.25, .25]) mesh(new THREE.SphereGeometry(.015, 8, 6), brass, g, a + (f[0] === 0 ? s * W : 0), -Hh / 2 + (k + .5) * Hh / 3.2 + .03, c + (f[0] === 0 ? 0 : s * D)); } break; }
        case 'bed': { mesh(softBox(THREE, W, Hh * .45, D, .02), M(0x3c3a40, .7, 0, 'wood'), g, 0, -Hh / 2 + Hh * .225, 0); mesh(softBox(THREE, W * .97, Hh * .4, D * .97, .06), M(0xf1efe9, .95, 0, 'bedding'), g, 0, -Hh / 2 + Hh * .62, 0); mesh(softBox(THREE, W * .99, Hh * .15, D * .7, .05), M(col, .95, 0, 'bedding'), g, f ? f[0] * W * .15 : 0, -Hh / 2 + Hh * .86, f ? f[2] * D * .15 : 0); break; }
        default: B(W, Hh, D, base, g);
      }
    } catch (e) { B(W, Hh, D, base, g); }
    g.traverse(o => { if (o.isMesh) o.userData.detail = true; });
  }
}
