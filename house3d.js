// Builds the house in 3D from geometry.json (meters; x east, y north, z up).
// Three.js position = (x, z, -y). Shared by the page and the picture test, so THREE is passed in.

import { gravel, bedThings } from './bed3d.js';
import { stoneBase, garageDoor } from './front3d.js';
import { buildRoof, roofUnder } from './roof3d.js';
import { surface, cornerShade } from './textures3d.js';
import { ground, blades, leafyTree, bigClock, framed, laundryBasket, frontLoader, rumpled } from './finish3d.js';
import { buildDetails, softBox } from './details3d.js';
import { moveOut } from './moveout3d.js';
import { bike, hangLamp, chinaCabinet, coffeeCart, wallShelf, foldedWood, trashCan, deskChair, wallThing, smokeAlarm, mirrorGlass, curtainCloth } from './things3d.js';
// one painted border per door shape: dark at the edge, clear inside; cached by width:height so the line stays about 7 mm wide on every door.
// Built from pixels (no canvas) at 256 x 256 so it mipmaps on every phone.
const SEAM = {}; let seamBack = null; const SEAMBACK = THREE => seamBack || (seamBack = new THREE.MeshStandardMaterial({ color: 0x1c140e, roughness: .9 }));
function seamMat(THREE, asp, groove) {
  const k = Math.max(.25, Math.min(4, Math.round(asp * 4) / 4)), key = k + (groove ? 'g' : ''); if (SEAM[key]) return SEAM[key];
  const N = 256, px = 4, py = Math.max(1, Math.min(32, Math.round(4 * k))), gx = 20, gy = Math.max(6, Math.min(120, Math.round(20 * k))), a = new Uint8Array(N * N * 4);
  const put = (i, r, g, b, al) => { a[i] = r; a[i + 1] = g; a[i + 2] = b; a[i + 3] = al; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, ex = Math.min(x, N - 1 - x), ey = Math.min(y, N - 1 - y);
    if (ex < px || ey < py) put(i, 28, 20, 14, 200);   // the gap to the next door
    else if (ex === px || ey === py) put(i, 255, 255, 255, 22);   // a faint lit lip just inside, so the door reads as a slab
    else if (groove && ex >= gx && ey >= gy && (ex < gx + 2 || ey < gy + 2) ) put(i, 40, 30, 22, 95);   // the shallow groove round the middle panel
    else if (groove && ex >= gx && ey >= gy && (ex < gx + 4 || ey < gy + 4)) put(i, 255, 255, 255, 26); }
  const t = new THREE.DataTexture(a, N, N, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return SEAM[key] = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}

export const P3 = (x, y, z = 0) => [x, z, -y];
export const FACE = { N: 0, E: -Math.PI / 2, S: Math.PI, W: Math.PI / 2 };      // camera yaw looking that way
const FRONT = { S: 0, N: Math.PI, E: Math.PI / 2, W: -Math.PI / 2 };             // object yaw so its front (+z) faces that way
export const ERA = ['early', 'middle', 'now'];

let seedN = 1;
const rnd = () => (seedN = (seedN * 16807) % 2147483647) / 2147483647;
function dataTex(THREE, w, h, fn, repeat = 1) {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = fn(x, y), i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
const noise = (THREE, base, spread, repeat) => dataTex(THREE, 128, 128, () => { const n = (rnd() - .5) * spread; return base.map(v => Math.max(0, Math.min(255, v + n))); }, repeat);
const tiles = (THREE, line, fill) => dataTex(THREE, 64, 64, (x, y) => { const e = x < 2 || y < 2, n = (rnd() - .5) * 8; return (e ? line : fill).map(v => v + n); });
function screenTex(THREE) {               // a soft landscape on screens: no real game, no logos
  const t = dataTex(THREE, 64, 40, (x, y) => {
    const sky = y > 18, hill = !sky && y > 10 + 4 * Math.sin(x / 7);
    if (Math.hypot(x - 46, y - 31) < 4) return [250, 230, 170];
    return sky ? [40 + y, 70 + y * 2, 140 + y] : hill ? [40, 110, 90] : [30, 60, 70];
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}

let _grain = null;
function grain(THREE) { if (_grain) return _grain; _grain = dataTex(THREE, 128, 32, (x, y) => { const v = Math.sin(x * .35 + Math.sin(y * .4) * 2.2 + Math.sin(x * .05) * 4) * .5 + .5; const k = 232 - v * 22 + (rnd() - .5) * 6; return [k, k * .93, k * .84]; }, 1); return _grain; }
function inPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; }
function clipX(poly, keepLeft, x0) {
  const out = [], inside = p => keepLeft ? p[0] <= x0 + 1e-9 : p[0] >= x0 - 1e-9;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], ia = inside(a), ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) { const t = (x0 - a[0]) / (b[0] - a[0]); out.push([x0, a[1] + t * (b[1] - a[1])]); }
  }
  return out;
}
// push a polygon's edges outward by e (miter joins), whichever way it winds
export function offsetPoly(poly, e) {
  let A = 0; for (let i = 0; i < poly.length; i++) { const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length]; A += x1 * y2 - x2 * y1; }
  const sg = A > 0 ? 1 : -1, n = poly.length, out = [];
  const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [sg * dy / L, -sg * dx / L]; };
  for (let i = 0; i < n; i++) {
    const p = poly[i], n1 = nrm(poly[(i - 1 + n) % n], p), n2 = nrm(p, poly[(i + 1) % n]);
    const d = 1 + n1[0] * n2[0] + n1[1] * n2[1], k = d < .25 ? 4 : 1 / d;
    out.push([p[0] + (n1[0] + n2[0]) * e * k, p[1] + (n1[1] + n2[1]) * e * k]);
  }
  return out;
}
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

export function buildHouse(THREE, G, opt = {}) {
  TH = THREE;
  const era = opt.era ?? 1, states = new Set([ERA[era], ...(opt.states || [])]);
  const scene = new THREE.Scene(), H = { scene, doors: {}, objs: {}, screens: [], lamps: [], nightOnly: [], shelf: null };
  const std = (c, r = .8, m = 0, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });
  seedN = 7;
  const mat = {
    wall: std(0xaeb0a0, .96),
    trim: std(0xf1eee6, .55), ceil: std(0xe9e7e0, 1, 0, { side: THREE.DoubleSide }),
    door: std(0xede5d3, .5), brass: std(0xc9a25a, .3, .85),
    carpet: std(0xb29976, 1, 0, { side: THREE.DoubleSide }),
    vinyl: std(0xffffff, .5, 0, { ...ground(THREE, 'vinyl'), side: THREE.DoubleSide }),
    vinylB: std(0xffffff, .55, 0, { ...ground(THREE, 'vinylB'), side: THREE.DoubleSide }),
    tile: std(0xffffff, .6, 0, { ...ground(THREE, 'tile'), side: THREE.DoubleSide }),
    concrete: std(0xffffff, .95, 0, { ...ground(THREE, 'concrete'), side: THREE.DoubleSide }),
    asphalt: std(0xffffff, .95, 0, { ...ground(THREE, 'asphalt'), side: THREE.DoubleSide }),
    flowers: std(0xffffff, 1, 0, { map: dataTex(THREE, 64, 64, () => rnd() < .12 ? [170, 40, 48] : [92 + rnd() * 20, 70, 52], 2), side: THREE.DoubleSide }),
    grass: std(0xffffff, 1, 0, { ...ground(THREE, 'grass'), side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ color: 0x1d2a4d, roughness: .08, metalness: .3, transparent: true, opacity: .3 }),
    oak: std(0xc8904f, .5), roof: std(0xa65b3e, .85, 0, { side: THREE.DoubleSide }), fascia: std(0xe8e4da, .7), dark: std(0x2a2522, .6), darkwood: std(0x46332a, .6), white: std(0xf0eee8, .55),
    tan: std(0xc4a47c, .95), red: std(0x8a4a34, .6), steel: std(0xb9bcc0, .3, .8), blue: std(0x26355a, .45, .2),
    black: std(0x151518, .4), screenOff: std(0x0a0a0d, .25, .2), cardboard: std(0xb48a5a, .9), sheet: std(0xeeeeea, .9),
    blanket: std(0x46506a, .95), pillow: std(0xf4f2ec, .95), can: std(0xc8ccd2, .28, .9),
  };
  mat.flowers = gravel(THREE);
  surface(THREE, mat.wall, 'wall'); surface(THREE, mat.ceil, 'ceil'); surface(THREE, mat.carpet, 'carpet');
  surface(THREE, mat.roof, 'rooftile'); surface(THREE, mat.trim, 'paint'); surface(THREE, mat.door, 'paint'); surface(THREE, mat.oak, 'wood'); surface(THREE, mat.darkwood, 'wood');
  const screenMat = () => new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: screenTex(THREE), emissiveIntensity: 1.1, roughness: .4 });
  const shadow = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const add = (m, parent = scene) => { parent.add(m); return m; };
  const boxAt = (w, h, d, m, x, y, z, parent) => { const b = shadow(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); b.position.set(x, y, z); return add(b, parent); };

  // ---- walls: extrude each cut piece; baseboards where a piece reaches the floor ----
  function prism(poly, z0, ztop) {
    const pos = [], push = (...v) => pos.push(...v);
    const B = poly.map(([x, y]) => P3(x, y, z0)), T = poly.map(([x, y], i) => P3(x, y, Array.isArray(ztop) ? ztop[i] : ztop));
    const n = poly.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; push(...B[i], ...B[j], ...T[j], ...B[i], ...T[j], ...T[i]); }
    for (let i = 1; i < n - 1; i++) { push(...T[0], ...T[i], ...T[i + 1]); push(...B[0], ...B[i + 1], ...B[i]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    return g;
  }
  const grow = (poly, e) => { const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length, cy = poly.reduce((a, p) => a + p[1], 0) / poly.length; return poly.map(([x, y]) => [x + Math.sign(x - cx) * e, y + Math.sign(y - cy) * e]); };
  const wallMat2 = std(0xaeb0a0, .96, 0, { side: THREE.DoubleSide }); surface(THREE, wallMat2, 'wall');
  // outside faces of outside walls get siding: a thin skin 3 mm out, on the side no room is on
  const sidingMat = std(0xd8bf8a, .85, 0, { side: THREE.DoubleSide }); surface(THREE, sidingMat, 'siding');
  const indoor = G.areas.filter(a => a.ceiling), inside = (x, y) => indoor.some(a => inPoly([x, y], a.poly));
  const grown = indoor.map(a => offsetPoly(a.poly, .03)), nearRoom = (x, y) => grown.some(q => inPoly([x, y], q));
  // pieces of wall run a few mm into each other, so no hairline of roof shows where they meet
  for (const p of G.wall_pieces) if (/^bay_(left|right)$/.test(p.wall)) p.poly = p.poly.map(([x, y]) => [Math.min(x, -5.445), y]);   // stop inside the kitchen wall
  if (!G.wall_pieces.some(p => p.id === 'closet_top')) G.wall_pieces.push({ id: 'closet_top', wall: 'hall_east', z0: 2.12, ztop: [2.438, 2.438, 2.438, 2.438], poly: [[0, -.99], [.122, -.99], [.122, 0], [0, 0]] });   // the hall closet was open at the top of its left side
  const runs = {}; for (const p of G.wall_pieces) p.poly.forEach((a, i) => { const b = p.poly[(i + 1) % p.poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!(runs[p.wall]?.l >= l)) runs[p.wall] = { l, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; });
  const longer = p => { const { u } = runs[p.wall], ends = (G.walls.find(w => w.id === p.wall)?.openings || []).flatMap(o => [o.a, o.b]).map(q => q[0] * u[0] + q[1] * u[1]), t = p.poly.map(q => q[0] * u[0] + q[1] * u[1]), m = (Math.min(...t) + Math.max(...t)) / 2; return p.poly.map((q, i) => { const e = extW.has(p.wall) ? .002 : .0065, s = ends.some(v => Math.abs(v - t[i]) < .012) ? 0 : t[i] > m ? e : -e; return [q[0] + u[0] * s, q[1] + u[1] * s]; }); };
  for (const a of G.areas) if (a.id === 'madison_closet') a.poly = a.poly.map(([x, y]) => [x, y > -.6 && y < -.3 ? -.15 : y]);   // the floor and ceiling reach the back wall
  const extW = new Set(G.walls.filter(w => w.exterior).map(w => w.id));
  for (const p of G.wall_pieces) {
    if (!extW.has(p.wall) || p.poly.length !== 4) continue;
    const P = p.poly, edges = [[P[0], P[1]], [P[1], P[2]], [P[2], P[3]], [P[3], P[0]]].map(([a, b]) => ({ a, b, L: Math.hypot(b[0] - a[0], b[1] - a[1]) }));   // the ends too, so corners aren't bare
    const cx = P.reduce((s2, q) => s2 + q[0], 0) / 4, cy = P.reduce((s2, q) => s2 + q[1], 0) / 4;
    for (const e of edges) {
      const mx = (e.a[0] + e.b[0]) / 2, my = (e.a[1] + e.b[1]) / 2, nx = mx - cx, ny = my - cy, nl = Math.hypot(nx, ny) || 1, ex = (e.b[0] - e.a[0]) / e.L, ey = (e.b[1] - e.a[1]) / e.L;
      if (G.wall_pieces.some(o => o !== p && inPoly([mx + nx / nl * .01, my + ny / nl * .01], o.poly) && o.z0 <= p.z0 + .01 && (o.ztop[0] ?? o.ztop) >= (p.ztop[0] ?? p.ztop) - .05)) continue;   // runs into the next piece
      // only along the stretches no room can see (whole faces left yellow strips in his room's corner and by the back door)
      const k = Math.max(3, Math.round(e.L / .01)), clear = [...Array(k)].map((_, i) => { const t = (i + .5) / k * e.L; return ![.004, .1, .25].some(q => nearRoom(e.a[0] + ex * t + nx / nl * q, e.a[1] + ey * t + ny / nl * q)); }), out = clear.map((c, i) => c && clear[i - 1] !== false && clear[i + 1] !== false);
      for (let i = 0; i < k; i++) { if (!out[i] || out[i - 1]) continue; let j = i; while (j < k && out[j]) j++;
      const o = .003 / nl, wrap2 = (q, d) => [.05, .003, -.05].some(h => nearRoom(q[0] + ex * d + nx / nl * h, q[1] + ey * d + ny / nl * h)) ? 0 : .003, t0 = i ? i / k * e.L : -wrap2(e.a, -.03), t1 = j < k ? j / k * e.L : e.L + wrap2(e.b, .03), [ax, ay] = [e.a[0] + ex * t0 + nx * o, e.a[1] + ey * t0 + ny * o], [bx, by] = [e.a[0] + ex * t1 + nx * o, e.a[1] + ey * t1 + ny * o];
      const zA = Array.isArray(p.ztop) ? p.ztop[P.indexOf(e.a)] : p.ztop, zB = Array.isArray(p.ztop) ? p.ztop[P.indexOf(e.b)] : p.ztop, za = zA + (zB - zA) * t0 / e.L + .02, zb = zA + (zB - zA) * t1 / e.L + .02;
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute([...P3(ax, ay, p.z0), ...P3(bx, by, p.z0), ...P3(bx, by, zb), ...P3(ax, ay, p.z0), ...P3(bx, by, zb), ...P3(ax, ay, za)], 3)); gg.computeVertexNormals();
      add(shadow(new THREE.Mesh(gg, sidingMat))); }
    }
  }
  for (const p of G.wall_pieces) {
    add(shadow(new THREE.Mesh(prism(longer(p), p.z0, Array.isArray(p.ztop) ? p.ztop.map(z => z + (Math.max(...p.ztop) - Math.min(...p.ztop) > .01 ? .014 : .006)) : p.ztop + .006), wallMat2)));   // a hair past the ceiling, so the two never share a plane
    if (p.z0 < .01) add(shadow(new THREE.Mesh(prism(offsetPoly(p.poly, .012), -.004, .09), mat.trim)));   // follows slanted walls too
  }
  for (const b of G.bulkheads) {
    const [ax, ay] = b.a, [bx, by] = b.b, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...P3(ax, ay, b.z0[0]), ...P3(bx, by, b.z0[1]), ...P3(bx, by, b.z1[1]), ...P3(ax, ay, b.z0[0]), ...P3(bx, by, b.z1[1]), ...P3(ax, ay, b.z1[0])], 3));
    g.computeVertexNormals(); add(shadow(new THREE.Mesh(g, wallMat2)));
  }

  const floorMat = f => /asphalt/.test(f) ? mat.asphalt : /flowers|dirt/.test(f) ? mat.flowers : /carpet/.test(f) ? mat.carpet : /gray-beige vinyl/.test(f) ? mat.vinylB : /vinyl/.test(f) ? mat.vinyl : /tile/.test(f) ? mat.tile : /concrete/.test(f) ? mat.concrete : /grass/.test(f) ? mat.grass : mat.carpet;
  const C = G.ceiling, vaultZ = x => x <= C.ridge_x ? C.west.z0 + C.west.slope * (x - C.west.x0) : C.east.z0 + C.east.slope * (C.east.x0 - x);
  const flat = (poly, z, m, scale = 1.2) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y)))), pos = g.attributes.position, uv = [];
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setXYZ(i, x, typeof z === 'function' ? z(x) : z, -y); uv.push(x / scale, y / scale); }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; return add(mesh);
  };
  // ---- openings: door leaves on hinges, window glass and trim, casings ----
  const areaAt = p => G.areas.find(a => inPoly(p, a.poly)), nx0 = uy => -uy;
  for (const w of G.walls) for (const op of w.openings) {
    const [ax, ay] = op.a, [bx, by] = op.b, L = Math.hypot(bx - ax, by - ay); if (L < .05) continue;
    const ux = (bx - ax) / L, uy = (by - ay) / L, cx = (ax + bx) / 2, cy = (ay + by) / 2, T = w.thickness, ry = Math.atan2(uy, ux);
    const casing = (h, sill = 0) => {
      const g = new THREE.Group(); g.position.set(...P3(cx, cy)); g.rotation.y = ry; add(g);
      const I = .014;   // the casing stands 14 mm into the opening, so it never shares a face with the cut wall behind it (that flickered)
      boxAt(L + .16, .07, T + .034, mat.trim, 0, sill + h + .035 - I, 0, g);
      boxAt(.07, h - I, T + .032, mat.trim, -L / 2 - .035 + I, sill + (h - I) / 2, 0, g); boxAt(.07, h - I, T + .032, mat.trim, L / 2 + .035 - I, sill + (h - I) / 2, 0, g);
      return g;
    };
    if (op.kind === 'window') {
      const sill = op.sill ?? .9, head = op.head ?? 2.1, g = casing(head - sill, sill);
      boxAt(L, head - sill, .02, mat.glass, 0, (sill + head) / 2, 0, g).castShadow = false;
      boxAt(L + .2, .04, T + .074, mat.trim, 0, sill - .012, 0, g);
      boxAt(.035, head - sill, .04, mat.trim, 0, (sill + head) / 2, 0, g);
    } else if (op.kind === 'door' || op.kind === 'garage_door') {
      const h = op.height || 2.03;
      casing(h);
      const ends = [[ax, ay], [bx, by]], key = { E: p => p[0], W: p => -p[0], N: p => p[1], S: p => -p[1] }[op.hinge] || (p => p[0]);
      const hinge = key(ends[0]) >= key(ends[1]) ? ends[0] : ends[1], other = hinge === ends[0] ? ends[1] : ends[0];
      const dir = Math.atan2(other[1] - hinge[1], other[0] - hinge[0]);
      const nx = -uy, ny = ux, a1 = areaAt([cx + nx * .5, cy + ny * .5]), a2 = areaAt([cx - nx * .5, cy - ny * .5]);
      const is = a => a && op.swings_into && (a.id.startsWith(op.swings_into) || a.room === op.swings_into);
      // swing toward the named side; if neither side is named that, swing out of a closet, not into it
      const s = is(a1) ? 1 : is(a2) ? -1 : (a1 && a1.id === op.id) ? -1 : 1;
      const openA = dir + wrap(Math.atan2(s * ny, s * nx) - dir);
      const pivot = new THREE.Group(); pivot.position.set(...P3(hinge[0], hinge[1])); add(pivot);
      if (op.kind === 'garage_door') pivot.add(garageDoor(THREE, L, h)); else boxAt(L - .02, h - .015, .04, mat.door, L / 2, h / 2, 0, pivot);
      if (op.kind === 'door') for (const z of [.045, -.045]) { const k = new THREE.Mesh(new THREE.SphereGeometry(.03, 12, 8), mat.brass); k.position.set(L - .09, .95, z); pivot.add(k); }
      // a strip of light under the door, for a lit room behind a closed door (off unless a scene turns it on)
      { const strip = new THREE.Mesh(new THREE.BoxGeometry(L - .04, .012, T + .03), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffc27a, emissiveIntensity: 0 }));
        const sg = new THREE.Group(); sg.position.set(...P3(cx, cy, .006)); sg.rotation.y = ry; sg.add(strip); strip.visible = false; add(sg); H.doorLights = H.doorLights || {}; H.doorLights[op.id] = strip; }
      H.doors[op.id] = { pivot, closedA: dir, openA, now: dir, target: dir, open: false, set(o) { this.open = o; this.target = o ? this.openA : this.closedA; } };
      pivot.rotation.y = dir;
    } else if (op.kind === 'sliding') {
      const h = op.height || 2.03, g = casing(h);
      // a glass slider gets framed glass panels; a closet gets plain white panels
      const panel = (x, z) => { if (!op.glass) { const pg = new THREE.Group(); pg.position.set(x, 0, z); g.add(pg); const pw = L / 2 + .03;
          boxAt(pw, h - .02, .03, mat.white, 0, h / 2, 0, pg);                                                   // the panel
          for (const sx of [-1, 1]) { boxAt(.022, .16, .008, std(0x2a2826, .6), sx * (pw / 2 - .07), 1.0, sx === -1 ? .017 : .017, pg); }   // finger pulls, both faces
          boxAt(.012, h - .06, .042, std(0x3a3632, .8), pw / 2 - .006, h / 2, 0, pg);                                  // dark edge where the panels meet
          boxAt(pw, .03, .035, std(0xd8d4cc, .6), 0, h - .035, 0, pg); return pg; }
        const pg = new THREE.Group(); pg.position.set(x, 0, z); g.add(pg); const pw = L / 2 + .03, fr = .05;
        boxAt(pw, fr, .04, mat.white, 0, fr / 2, 0, pg); boxAt(pw, fr + .016, .04, mat.white, 0, h - .012 - fr / 2, 0, pg); boxAt(fr, h - .02, .04, mat.white, -pw / 2 + fr / 2, (h - .02) / 2, 0, pg); boxAt(fr, h - .02, .04, mat.white, pw / 2 - fr / 2, (h - .02) / 2, 0, pg);
        const gl = new THREE.Mesh(new THREE.BoxGeometry(pw - fr * 2, h - .02 - fr * 2, .008), mat.glass); gl.position.set(0, (h - .02) / 2, 0); pg.add(gl);
        boxAt(.02, .14, .03, mat.steel, pw / 2 - fr - .03, 1.0, .03, pg); return pg; };
      const pa = panel(-L / 4, .02), pb = panel(L / 4, -.02);
      // sliding closet: one panel slides over the other
      H.slides = H.slides || {};
      H.slides[op.id] = { a: pa, b: pb, from: -L / 4, to: L / 4 - .02, now: -L / 4, target: -L / 4, set(o) { this.target = o ? this.to : this.from; } };
    } else if (op.kind === 'opening' && op.height && op.height < 2.4) casing(op.height);
    if (op.kind !== 'window' && op.kind !== 'niche') {
      const hw = T / 2 + .015, sides = [areaAt([cx + nx0(uy) * .35, cy + ux * .35]), areaAt([cx - nx0(uy) * .35, cy - ux * .35])].filter(Boolean);
      const inside = sides.find(a => a.ceiling) || sides[0];
      if (inside) flat([[ax - uy * hw, ay + ux * hw], [bx - uy * hw, by + ux * hw], [bx + uy * hw, by - ux * hw], [ax + uy * hw, ay - ux * hw]], .009, floorMat(inside.floor));
    }
  }

  // ---- floors and ceilings (flat, or the sloped vault that peaks at the ridge) ----
  flat([[-40, -40], [40, -40], [40, 50], [-40, 50]], -.01, mat.grass, 3); add(bedThings(THREE));
  for (const p of G.wall_pieces) if (p.z0 < .01 && !extW.has(p.wall)) flat(offsetPoly(p.poly, .1), .0035, mat.carpet);   // floor under inside walls, so nothing shows at their ends
  for (const a of G.areas) {
    if (G.surroundings?.street && /^(street|sidewalk)$/.test(a.id)) continue;   // the neighborhood draws these; two copies flickered
    flat(a.poly, a.ceiling ? .005 : .002, floorMat(a.floor), /grass/.test(a.floor) ? 3 : 1.2);   // indoor floors a little over the yard, where a patio reaches under the bay window
    if (!a.ceiling) continue;
    const cp = offsetPoly(a.poly, .07).map(([x, y]) => [a.id === 'bay' ? Math.min(x, -5.445) : a.id === 'laundry_alcove' ? Math.max(x, 2.215) : x, y]);   // the bay's and the laundry nook's low ceilings stop inside their openings
    //           // reach over the wall tops, so no slit shows between rooms
    if (a.ceiling.type === 'flat') flat(cp, a.ceiling.z, mat.ceil).castShadow = true;
    else for (const half of [clipX(cp, true, C.ridge_x), clipX(cp, false, C.ridge_x)]) if (half.length >= 3) flat(half, vaultZ, mat.ceil).castShadow = true;
  }
  { // standing grass near the places he can walk outside
    const lawn = G.areas.filter(a => /grass/.test(a.floor)).map(a => a.poly), hard = G.areas.filter(a => !/grass/.test(a.floor)).map(a => a.poly), out = G.spots.filter(s => /yard|walk|drive|patio|curb|side/i.test(s.id)).map(s => [s.x, s.y]);
    const off = (x, y) => hard.some(p => inPoly([x, y], p)) || G.objects.some(q => (q.bottom ?? 0) < .1 && Math.abs(x - q.center[0]) < q.size[0] / 2 && Math.abs(y - q.center[1]) < q.size[1] / 2);
    if (out.length) add(blades(THREE, lawn, out, off)); }
  // roof: its own file
  buildRoof(THREE, scene); const R = roofUnder;
  for (const y of [5.29, 6.752]) boxAt(.085, 2.26, .085, mat.trim, -6.018, 1.13, -y).rotation.y = Math.PI / 8 * (y < 6 ? 1 : -1);   // corner boards on the bay
  // close the gap between outside walls and the roof above them
  const ext = new Set(G.walls.filter(w => w.exterior).map(w => w.id));
  for (const p of G.wall_pieces) {
    const tops = Array.isArray(p.ztop) ? p.ztop : p.poly.map(() => p.ztop);
    if (!ext.has(p.wall) || Math.min(...tops) < 2) continue;
    const g = new THREE.BufferGeometry(), pos = [], n = p.poly.length;
    const B = p.poly.map(([x, y], i) => P3(x, y, tops[i] + .015)), T = p.poly.map(([x, y]) => P3(x, y, R(x, y) + .05)), up = q => [q[0], R(q[0], -q[2]) + .05, q[2]];
    const mid = [0, 1].map(c => p.poly.reduce((s2, q) => s2 + q[c], 0) / n), mix = (u, v, t) => u.map((q, c) => q + (v[c] - q) * t);
    // boards where it faces outdoors, plaster where a room could see it
    const pin = [];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, [xa, ya] = p.poly[i], [xb, yb] = p.poly[j], L = Math.hypot(xb - xa, yb - ya), k = Math.max(3, Math.round(L / .01)); let nx = (yb - ya) / L, ny = (xa - xb) / L; if (nx * ((xa + xb) / 2 - mid[0]) + ny * ((ya + yb) / 2 - mid[1]) < 0) { nx = -nx; ny = -ny; }
      const ok = [...Array(k)].map((_, s) => { const t = (s + .5) / k; return ![.004, .1, .25].some(q => nearRoom(xa + (xb - xa) * t + nx * q, ya + (yb - ya) * t + ny * q)); });
      for (let s = 0; s < k;) { let e = s; while (e < k && ok[e] === ok[s]) e++; for (let q = s; q < e;) { const w = Math.min(e, q + 12), a0 = mix(B[i], B[j], q / k), a1 = mix(B[i], B[j], w / k), b0 = up(mix(T[i], T[j], q / k)), b1 = up(mix(T[i], T[j], w / k)); (ok[s] ? pos : pin).push(...a0, ...a1, ...b1, ...a0, ...b1, ...b0); q = w; } s = e; } }
    if (pin.length) { const gi = new THREE.BufferGeometry(); gi.setAttribute('position', new THREE.Float32BufferAttribute(pin, 3)); gi.computeVertexNormals(); add(shadow(new THREE.Mesh(gi, wallMat2))); }
    if (!pos.length) continue;
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); add(shadow(new THREE.Mesh(g, sidingMat)));
  }

  // ---- objects: furniture from the plan, by kind; some only in certain eras or states ----
  { const k = G.objects.find(o => o.kind === 'bike'); if (k) Object.assign(k, { center: [2.6, 5.612, .57], size: [1.86, .2, 1.14], bottom: 0, states: ['bike'] }); }   // the bike leans on the back of the couch, only in the later years
  const showObj = o => !o.states || o.states.some(s => states.has(s));
  for (const o of G.objects) {
    if (!showObj(o)) continue;
    const [x, y, zc] = o.center, [sx, sy, sz] = o.size, g = new THREE.Group();
    const facing = typeof o.faces === 'string' && FRONT[o.faces] !== undefined ? o.faces : null;
    g.position.set(...P3(x, y, zc - sz / 2)); add(g); H.objs[o.id] = g;
    let w = sx, d = sy;
    if (facing === 'E' || facing === 'W') { w = sy; d = sx; }
    if (facing) g.rotation.y = FRONT[facing];
    if (o.faces === 'SW') g.rotation.y = -0.836;   // the clock hangs flat on the angled wall
    const b = (ww, hh, dd, m, lx = 0, ly = hh / 2, lz = 0) => boxAt(ww, hh, dd, m, lx, ly, lz, g);
    const sb = (ww, hh, dd, r, m, lx = 0, ly = hh / 2, lz = 0) => { const q = shadow(new THREE.Mesh(softBox(THREE, ww, hh, dd, r), m)); q.position.set(lx, ly, lz); g.add(q); return q; };
    const knob = (lx, ly, lz, r = .016) => { const k = shadow(new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat.brass)); k.position.set(lx, ly, lz); g.add(k); return k; };
    const bar = (lx, ly, lz, len = .12, vert = false) => { const k = shadow(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, len, 8), mat.steel)); if (!vert) k.rotation.z = Math.PI / 2; k.position.set(lx, ly, lz); g.add(k); return k; };
    // doors and drawers on a front: thin raised panels with a dark seam between them
    /* the gap between doors is drawn, not cut: doors meet edge to edge and a soft dark border is painted on each face.
       A real 1 cm gap is thinner than a pixel from across the room and broke up into flickering dashes on a phone; a mipmapped line fades smoothly instead. */
    const edge = (ww, hh, lx, ly, lz, groove) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), seamMat(THREE, ww / hh, groove)); q.position.set(lx, ly, lz); q.renderOrder = 1; g.add(q); return q; };
    const fronts = (x0, x1, y0, y1, cols, rows, m, handle) => { const cw = (x1 - x0) / cols, rh = (y1 - y0) / rows;
      b(x1 - x0 - .004, y1 - y0 - .004, .008, SEAMBACK(THREE), (x0 + x1) / 2, (y0 + y1) / 2, d / 2 + .002);   // dark behind the doors, so a hairline crack where two doors meet shows dark like the painted seam
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const cx = x0 + (i + .5) * cw, cy = y0 + (j + .5) * rh; b(cw, rh, .012, m, cx, cy, d / 2 + .006); const arch = m === mat.oak && rh > .25 && cw > .2; edge(cw, rh, cx, cy, d / 2 + .0122, !arch); if (m === mat.oak && rh > .25 && cw > .2) { const pw = cw - .09, ph = rh - .09, sh2 = new THREE.Shape(); sh2.moveTo(-pw / 2, -ph / 2); sh2.lineTo(pw / 2, -ph / 2); sh2.lineTo(pw / 2, ph / 2 - pw * .3); sh2.quadraticCurveTo(0, ph / 2 + pw * .15, -pw / 2, ph / 2 - pw * .3); sh2.lineTo(-pw / 2, -ph / 2);
          const ag = new THREE.ExtrudeGeometry(sh2, { depth: .008, bevelEnabled: true, bevelThickness: .004, bevelSize: .006, bevelSegments: 2, curveSegments: 10 }); const am = shadow(new THREE.Mesh(ag, m)); am.position.set(cx, cy, d / 2 + .01); g.add(am); }
        // (the middle panel of a plain door is painted as a groove in its border, not raised: a 6 mm raised edge flickered as dashes)
        if (handle === 'knob') knob(cx + (cols > 1 ? (i % 2 ? -1 : 1) * (cw / 2 - .05) : 0), cy + (rows > 1 ? 0 : rh * .3), d / 2 + .03); else if (handle === 'bar') bar(cx + (cols > 1 ? (i % 2 ? -1 : 1) * (cw / 2 - .05) : 0), cy + rh * (j === rows - 1 ? -.35 : .35), d / 2 + .03, .12, true); else if (handle === 'pull') bar(cx, cy, d / 2 + .03, Math.min(.14, cw * .5)); } };
    switch (o.kind) {
      case 'desk': b(w, .035, d, mat.darkwood, 0, sz - .02); b(.04, sz - .04, d - .04, mat.darkwood, -w / 2 + .03); b(.04, sz - .04, d - .04, mat.darkwood, w / 2 - .03); b(w - .06, .3, .02, mat.darkwood, 0, sz - .2, -d / 2 + .02);
        if (era === 0) { b(.3, .04, .22, std(0x8a6c9e), -.3, sz + .02); const lamp = new THREE.Mesh(new THREE.ConeGeometry(.1, .14, 20, 1, true), std(0xefe6cf, .9)); lamp.position.set(.42, sz + .36, -.12); g.add(lamp); b(.02, .3, .02, mat.black, .42, sz + .15, -.12); }
        if (era === 1) b(.2, .45, .45, mat.black, w / 2 - .18, .23, 0);
        break;
      case 'monitor': b(w, sz * .8, .03, mat.black, 0, sz * .6, 0); { const s = b(w - .04, sz * .8 - .04, .004, screenMat(), 0, sz * .6, .017); s.castShadow = false; H.screens.push(s); } b(.05, sz * .25, .04, mat.black, 0, sz * .12, -.01); b(.22, .015, .16, mat.black, 0, .008, -.01); break;
      case 'keyboard': b(w, .02, d, mat.black, 0, .01); for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) b(.024, .008, .022, std(0x2c2c33, .6), -w / 2 + .03 + k * ((w - .05) / 12), .024, -d / 2 + .025 + r * ((d - .04) / 3)); break;
      case 'mouse': { const m = new THREE.Mesh(new THREE.SphereGeometry(.035, 16, 10), mat.black); m.scale.set(.85, .45, 1.3); m.position.y = .016; g.add(shadow(m)); b(.22, .003, .2, std(0x2a2a33, .9), 0, .001); } break;
      case 'can': { const c = shadow(new THREE.Mesh(new THREE.CylinderGeometry(.033, .033, .122, 24), mat.can)); c.position.y = .061; g.add(c); const l = new THREE.Mesh(new THREE.CylinderGeometry(.028, .031, .006, 24), std(0x9ea3aa, .3, .9)); l.position.y = .124; g.add(l); } break;
      case 'laptop': b(w, .012, d * .9, mat.steel, 0, .006, .04); { const lid = new THREE.Group(); lid.position.set(0, .012, -d * .4); lid.rotation.x = -.25; g.add(lid); boxAt(w, .21, .008, mat.steel, 0, .105, 0, lid); const s = boxAt(w - .02, .19, .002, screenMat(), 0, .105, .006, lid); s.castShadow = false; H.screens.push(s); } break;
      case 'patiochair': { const fr = std(0x2e2f31, .5, .4), cl = std(0x8c8570, .95); surface(THREE, cl, 'fabric');
        const sb = (ww, hh, dd, r, x, y, z, m) => { const q = shadow(new THREE.Mesh(softBox(THREE, ww, hh, dd, r), m)); q.position.set(x, y, z); g.add(q); return q; };
        sb(w * .9, .08, d * .85, .03, 0, .42, .02, cl); sb(w * .9, .45, .07, .03, 0, .68, -d / 2 + .06, cl);
        for (const xx of [-w / 2 + .03, w / 2 - .03]) { b(.03, .4, .03, fr, xx, .2, d / 2 - .05); b(.03, .85, .03, fr, xx, .42, -d / 2 + .04); b(.03, .03, d * .8, fr, xx, .62, 0); } break; }
      case 'chair': g.add(deskChair(THREE, sz)); break;
      case 'bed': { const frame = std(0x3c3a40, .7); surface(THREE, frame, 'wood'); const bl = o.id.startsWith('madison') ? std(era === 0 ? 0xe4a9bb : 0x8c8f96, .95) : o.id.startsWith('kayla') ? std(0x6f7f99, .95) : o.id.startsWith('dad') ? std(0x6b5a4e, .95) : mat.blanket; surface(THREE, bl, 'bedding');
        sb(w, .26, d, .015, frame, 0, .13); for (const xx of [-w / 2 + .03, w / 2 - .03]) for (const zz of [-d / 2 + .03, d / 2 - .03]) b(.05, .1, .05, frame, xx, .05, zz);
        sb(w - .03, .24, d - .03, .07, mat.sheet, 0, .38);                                               // mattress
        { const q = shadow(new THREE.Mesh(rumpled(THREE, w + .02, .07, d * .74), bl)); q.position.set(0, .52, d * .13); g.add(q); }                                           // blanket over the mattress, hanging a little
        sb(w + .03, .2, .035, .015, bl, 0, .42, d / 2 - .0 + .01);                                        // blanket falling over the foot
        sb(w + .025, .09, .14, .04, bl, 0, .55, -d / 2 + d * .26 + .02);                               // folded back at the top
        const np = w > 1.2 ? 2 : 1; for (let i = 0; i < np; i++) { const pw = np === 2 ? w * .42 : w * .78, pg = new THREE.BoxGeometry(1, 1, 1, 14, 2, 10), pp = pg.attributes.position;   // plump in the middle, thin at the seam, soft corners
          for (let j = 0; j < pp.count; j++) { const u = pp.getX(j) * 2, v = pp.getZ(j) * 2, y = pp.getY(j) * 2, puff = Math.pow(Math.max(0, 1 - u * u * u * u), .5) * Math.pow(Math.max(0, 1 - v * v * v * v), .5), t = 1 - .07 * u * u * v * v; pp.setXYZ(j, u * pw / 2 * (1 - .035 * (1 - v * v)) * t, y * (.006 + .074 * puff), v * .2 * (1 - .05 * (1 - u * u)) * t); }
          pg.computeVertexNormals(); const pl = shadow(new THREE.Mesh(pg, mat.pillow)); pl.position.set(np === 2 ? (i - .5) * w * .48 : 0, .595, -d / 2 + .25); g.add(pl); pl.rotation.x = .12; }
        sb(w, sz + .25, .05, .02, frame, 0, (sz + .25) / 2, -d / 2); break; }
      case 'dresser': sb(w, sz - .03, d, .012, mat.white, 0, (sz - .03) / 2 + .03); b(w + .02, .025, d + .02, mat.white, 0, sz - .012); for (const xx of [-w / 2 + .03, w / 2 - .03]) b(.04, .04, .04, mat.white, xx, .02, d / 2 - .03);
        fronts(-w / 2 + .02, w / 2 - .02, .05, sz - .03, w > 1 ? 2 : 1, 3, mat.white, 'knob'); break;
      case 'tv': b(w, sz, d, mat.black); b(w - .04, sz - .04, .004, mat.screenOff, 0, sz / 2, d / 2 + .002); break;
      case 'fireplace': { b(w, sz, d, mat.red); b(w + .12, .06, d + .08, mat.red, 0, sz + .03, .02);
        // the electric insert: a black glass front in a dark frame, a faint ember line at the bottom
        const fw = Math.min(.8, w * .62), fh = Math.min(.74, sz * .66), z0 = d / 2;
        b(fw + .06, fh + .06, .02, std(0x161618, .5, .3), 0, .06 + fh / 2, z0 + .01);
        b(fw, fh, .012, std(0x060607, .12, 0), 0, .06 + fh / 2, z0 + .021);
        // (no logs: up close they read as lumps; the glass stays black with a thin ember line)
        b(fw * .9, .012, .01, new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: .22 }), 0, .075, z0 + .03);
      } break;
      case 'console': g.position.y += .002;   // sits on top of the mantel shelf
        b(w, sz, d, std(0x1a1a1c, .4)); b(.02, .01, .005, new THREE.MeshBasicMaterial({ color: 0x7be08a }), w / 2 - .05, sz * .6, d / 2 + .003); break;
      case 'couch': { const c = o.id.startsWith('dad') ? std(0x5a5550, .95) : mat.tan; surface(THREE, c, 'fabric'); const arm = .2, n = w > 1.3 ? (w > 1.9 ? 3 : 2) : 1, cw = (w - arm * 2) / n;
        sb(w, .26, d, .04, c, 0, .2); for (const xx of [-w / 2 + .05, w / 2 - .05]) for (const zz of [-d / 2 + .06, d / 2 - .06]) b(.04, .08, .04, mat.darkwood, xx, .04, zz);
        for (let i = 0; i < n; i++) { sb(cw - .01, .14, d - .26, .05, c, -w / 2 + arm + (i + .5) * cw, .4, .06); const bk = sb(cw - .01, .42, .2, .07, c, -w / 2 + arm + (i + .5) * cw, .62, -d / 2 + .16); bk.rotation.x = -.12; }
        sb(w, .5, .16, .05, c, 0, .5, -d / 2 + .08);
        for (const sx of [-1, 1]) { sb(arm, .32, d, .06, c, sx * (w / 2 - arm / 2), .45); const roll = shadow(new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, d, 18), c)); roll.rotation.x = Math.PI / 2; roll.position.set(sx * (w / 2 - arm / 2), .58, 0); roll.scale.set(.95, 1, 1); g.add(roll); }
        break; }
      case 'table': {   // a real table: a top with a soft edge, an apron, four legs; the low table gets a shelf and a few things on it
        const kit = o.id.startsWith('kitchen'), wood = std(kit ? 0x5a3f2a : 0x7a5434, .55); surface(THREE, wood, 'wood');
        const top = kit ? mat.white : wood, low = sz < .6, lg = low ? .05 : .055, tt = low ? .045 : .04;
        sb(w, tt, d, .012, top, 0, sz - tt / 2);
        sb(w - .08, .06, d - .08, .006, wood, 0, sz - tt - .03);
        for (const sx of [-1, 1]) for (const sz2 of [-1, 1]) { const L = shadow(new THREE.Mesh(new THREE.CylinderGeometry(lg * .6, lg * .42, sz - tt, 10), wood)); L.position.set(sx * (w / 2 - .06), (sz - tt) / 2, sz2 * (d / 2 - .06)); g.add(L); }
        if (low) {
          sb(w - .1, .02, d - .1, .006, wood, 0, .1);
          const blk = std(0x1d1d20, .5), cer = std(0xe9e2d6, .35);
          b(.16, .018, .045, blk, w * .18, sz + .009, -d * .12).rotation.y = .3;   // remote
          for (const [x, z] of [[-w * .28, d * .1], [-w * .2, -d * .14]]) { const c = shadow(new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .008, 18), std(0xb59a76, .8))); c.position.set(x, sz + .004, z); g.add(c); }
          const bowl = shadow(new THREE.Mesh(new THREE.SphereGeometry(.09, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), cer)); bowl.scale.set(1, .55, 1); bowl.position.set(w * .02, sz + .05, d * .05); g.add(bowl);
          b(.28, .03, .2, std(0x8c7a64, .8), -w * .05, .125, 0);   // a few magazines on the shelf
        }
      } break;
      case 'tree': g.add(leafyTree(THREE, { h: Math.max(6, sz), r: 2.9, leaf: 0x66803f, n: 6400 })); break;
      case 'car': b(w, sz * .5, d, std(0x9fb3c8, .35, .4), 0, sz * .35); b(w * .6, sz * .4, d * .9, std(0x9fb3c8, .35, .4), -w * .05, sz * .8); break;
      case 'clock': { const c = bigClock(THREE, o.radius || .35); c.position.set(0, sz / 2, .03); g.add(c); } break;
      case 'frames': for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { const q = framed(THREE, w / 3 - .05, sz / 2 - .05, r * 3 + k); q.position.set(-w / 3 + k * w / 3, r * sz / 2 + sz / 4, 0); g.add(q); } break;
      case 'lamp': { const [lx, ly] = o.center, ar = areaAt([lx, ly]), top = (ar?.ceiling?.type === 'flat' ? ar.ceiling.z : vaultZ(lx)) - g.position.y;   // it hangs from the ceiling on a chain or rod
        const L = hangLamp(THREE, /chandelier/.test(o.id) ? 'arms' : /entry/.test(o.id) ? 'glass' : 'cone', w, sz, top); g.add(L.group); H.lamps.push(L.shade); } break;
      case 'panel': { const lit = std(0xf4f1ea, .5, 0, { emissive: 0xffeacc, emissiveIntensity: .25 }); b(w - .08, sz * .5, d - .08, lit, 0, sz * .25 + .006); H.lamps.push(g.children[g.children.length - 1]);
        const fw = std(0x8a5a32, .6); surface(THREE, fw, 'wood'); for (const [ww, dd, x, z] of [[w, .06, 0, d / 2 - .03], [w, .06, 0, -d / 2 + .03], [.06, d, w / 2 - .03, 0], [.06, d, -w / 2 + .03, 0], [w, .025, 0, 0], [.025, d, 0, 0]]) b(ww, sz, dd, fw, x, sz / 2, z); break; }
      case 'machine': g.add(frontLoader(THREE, w, sz, d)); break;
      case 'fridge': b(w, sz, d, std(0x3a3a3e, .5, .3)); b(w * .9, sz * .5, .01, std(0xf2efe4, .9), 0, sz * .55, d / 2 + .005); break;
      case 'stove': b(w, sz, d, mat.steel); b(w + .006, .02, d + .006, mat.black, 0, sz); break;
      case 'cabinet': { const m = o.id === 'vanity' ? std(0x4a3022, .6) : mat.white; if (o.id === 'vanity') surface(THREE, m, 'wood');
        const upper = /upper/.test(o.id), top = !upper && sz > .6 && sz < 1.1;
        const sk = o.id === 'counter_west' && top ? G.details?.find(q => q.id === 'sink_bowl') : null;
        if (sk) {   // the kitchen sink is a real hole: body and counter top built around it, so the steel well below can be seen into
          const cx = sk.center[1] - o.center[1], cz = sk.center[0] - o.center[0], hx = sk.size[1] / 2 - .02, hz = sk.size[0] / 2 - .015, H0 = sz - .04, dep = .24, topM = std(0xf3f1ec, .35);
          const ring = (X0, X1, Z0, Z1, hh, y, mm, e = 0) => { const ax = hx + e, az = hz + e; for (const [x0, x1, z0, z1] of [[X0, cx - ax, Z0, Z1], [cx + ax, X1, Z0, Z1], [cx - ax, cx + ax, Z0, cz - az], [cx - ax, cx + ax, cz + az, Z1]]) if (x1 - x0 > .001 && z1 - z0 > .001) b(x1 - x0, hh, z1 - z0, mm, (x0 + x1) / 2, y, (z0 + z1) / 2); };
          b(w, H0 - dep, d - .02, m, 0, (H0 - dep) / 2, -.01); ring(-w / 2, w / 2, -d / 2, d / 2 - .02, dep, H0 - dep / 2, m, .008);   /* the body's opening is a little wider than the steel well, so their walls never share a plane */ ring(-w / 2 - .01, w / 2 + .01, -d / 2 - .005, d / 2 + .025, .04, sz - .02, topM);
          b(w - .012, .09, .02, std(0x2a2a2a, .8), 0, .045, d / 2 - .025);
        } else {
        b(w, sz - (top ? .04 : 0), d - (upper ? 0 : .02), m, 0, (sz - (top ? .04 : 0)) / 2, upper ? 0 : -.01); if (!upper && sz > .6) b(w - .012, .09, .02, std(0x2a2a2a, .8), 0, .045, d / 2 - .025);
        if (top) b(w + .02, .04, d + .03, o.id === 'vanity' ? mat.white : std(0xf3f1ec, .35), 0, sz - .02, .01); }
        const cols = Math.max(1, Math.round(w / .45)); if (sz > .4) fronts(-w / 2 + .01, w / 2 - .01, upper ? .02 : .1, sz - (top ? .06 : .02), cols, 1, m, 'bar');
        break; }
      case 'oak': { if (o.id === 'wood_pieces') { const q = foldedWood(THREE, w, sz, d); q.rotation.y = Math.PI; g.add(q); break; } b(w, sz, d, mat.oak);
        if (o.id === 'unit_base') { fronts(-w / 2 + .02, w / 2 - .02, sz * .55, sz - .04, 4, 1, mat.oak, 'none'); fronts(-w / 2 + .02, w / 2 - .02, .06, sz * .55 - .02, 4, 1, mat.oak, 'none'); b(w + .03, .035, d + .03, mat.oak, 0, sz + .017); }
        else if (o.id === 'unit_upper') fronts(-w / 2 + .02, w / 2 - .02, .03, sz - .03, 4, 1, mat.oak, 'none');
        else if (o.id === 'wood_cabinet') { fronts(-w / 2 + .02, w / 2 - .02, .08, sz * .62, 1, 1, mat.oak, 'none'); fronts(-w / 2 + .02, w / 2 - .02, sz * .62 + .02, sz - .04, 1, 1, mat.oak, 'none'); knob(w / 2 - .07, sz * .55, d / 2 + .03); knob(w / 2 - .07, sz * .7, d / 2 + .03); }
        else if (sz > .4 && w > .4) fronts(-w / 2 + .02, w / 2 - .02, .05, sz - .03, w > 1 ? 2 : 1, 3, mat.oak, 'knob');
        break; }
      case 'glasscab': g.add(chinaCabinet(THREE, w, sz, d)); break;
      case 'darkwood': if (o.id === 'bath_shelf') { for (const xx of [-w / 2 + .02, w / 2 - .02]) b(.04, sz, d, mat.black, xx, sz / 2); for (const yy of [sz * .55, sz * .75, sz - .02]) b(w, .025, d, mat.black, 0, yy); break; }
        if (o.id === 'coffee_cart') { g.add(coffeeCart(THREE, w, sz, d)); break; }
        if (/shelves/.test(o.id)) { g.add(wallShelf(THREE, w, sz, d, { rows: o.id === 'eric_shelves' ? 1 : 2, fill: o.id === 'main_shelves' ? 'keepsakes' : null })); if (o.id === 'eric_shelves') H.shelf = g; break; }
        b(w, sz, d, mat.darkwood); break;
      case 'boxes': { const tape = std(0xd8c49a, .35), flap = std(0xb58a58, .9);   // two moving boxes: folded flaps with a seam, taped shut
        for (const [bw, bh, bd, x, y, r] of [[w, sz * .55, d, 0, 0, 0], [w * .8, sz * .45, d * .8, .03, sz * .55 + .005, .05]]) { const q = new THREE.Group(); q.position.set(x, y, 0); q.rotation.y = r; g.add(q); const p = (a, c, e, m, X, Y, Z) => { const t = shadow(new THREE.Mesh(new THREE.BoxGeometry(a, c, e), m)); t.position.set(X, Y, Z); q.add(t); return t; };
          p(bw, bh - .008, bd, mat.cardboard, 0, (bh - .008) / 2, 0); for (const s of [-1, 1]) p(bw * .995, .006, bd / 2 - .003, flap, 0, bh - .006, s * bd / 4).rotation.x = s * .012;
          p(.048, .003, bd + .004, tape, 0, bh - .0005, 0); for (const s of [-1, 1]) p(.048, bh * .3, .003, tape, 0, bh * .85 - .001, s * (bd / 2 + .0015)); }
        break; }
      case 'vacuum': for (const [zz, c, k] of [[-d * .27, 0x6c7a8c, 1], [d * .27, 0x8c4a4a, .92]]) { const body = std(c, .5), gray = std(0x2c2d31, .6);   // two uprights side by side: foot, canister, handle
          sb(w, .09, .19, .03, body, 0, .05, zz); const can = shadow(new THREE.Mesh(new THREE.CylinderGeometry(.065, .075, .42, 16), body)); can.position.set(-w * .2, .33, zz); g.add(can); sb(.09, .1, .13, .03, gray, -w * .2, .57, zz);
          const pole = shadow(new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, sz * k - .6, 8), gray)); pole.position.set(-w * .2, .6 + (sz * k - .6) / 2, zz); g.add(pole); sb(.1, .035, .035, .012, gray, -w * .2 + .035, sz * k, zz); } break;
      case 'bike': { const k = bike(THREE); k.position.y = .0075; g.add(k); } break;
      case 'mirror': b(w, sz, d, std(0xb9bcbd, .4)); { const m = mirrorGlass(THREE, w - .012, sz - .012); m.position.set(0, sz / 2, d / 2 + .0015); g.add(m); } break;
      case 'tub': { const t = std(0xf6f5f1, .25); sb(w, sz, d, .03, t, 0, sz / 2); b(w - .14, .02, d - .14, std(0xe8ecee, .2), 0, sz - .01); const sp = shadow(new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .12, 8), mat.steel)); sp.rotation.x = Math.PI / 2; sp.position.set(0, sz + .25, -d / 2 + .06); g.add(sp); break; }
      case 'basket': g.add(laundryBasket(THREE, w, sz, d)); break;
      case 'toilet': { const p = std(0xf7f6f2, .2); sb(w * .45, sz * .5, d * .45, .05, p, 0, sz * .25, d * .05); const bowl = shadow(new THREE.Mesh(new THREE.SphereGeometry(.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), p)); bowl.scale.set(w * .9, sz * .2, d * .62); bowl.rotation.x = Math.PI; bowl.position.set(0, sz * .55, d * .12); g.add(bowl);
        sb(w * .95, .03, d * .62, .015, p, 0, sz * .56, d * .12); sb(w, sz * .42, d * .26, .03, p, 0, sz * .78, -d * .36); bar(-w / 2 + .06, sz * .93, -d * .36 + d * .13 + .01, .06); break; }
      case 'rod': { const r = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, w, 8), mat.steel); r.rotation.z = Math.PI / 2; r.position.y = sz / 2; g.add(r); } break;
      case 'curtain': { const m = std(0x8b8fa6, .95, 0, { side: THREE.DoubleSide, vertexColors: true }); surface(THREE, m, 'fabric'); const c = curtainCloth(THREE, w, sz, Math.max(d, .07), m, { seed: w }); c.position.y = sz / 2; g.add(c); } break;
      case 'wallcab': b(w, sz, d, std(0x7a5538, .6)); b(.006, sz - .06, .005, std(0x4e3523, .6), 0, sz / 2, d / 2 + .003); break;
      case 'stringlights': { const n = 18; H.stringLights = H.stringLights || [];
        for (let i = 0; i < n; i++) { const t = i / (n - 1), x2 = -w / 2 + t * w, y2 = sz * .85 - Math.sin(t * Math.PI * 3) ** 2 * sz * .5;
          const bl = new THREE.Mesh(new THREE.SphereGeometry(.014, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc878, emissiveIntensity: 1.4 })); bl.position.set(x2, y2, .01); g.add(bl); H.stringLights.push(bl); } } break;
      case 'cubes': b(w, sz, d, mat.white); { const n = 4, cw = (w - .05) / n, ch = (sz - .05) / n;
        for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) b(cw - .04, ch - .05, .02, std(0x8f9296, .95), -w / 2 + .025 + (k + .5) * cw, .025 + (r + .5) * ch, d / 2 + .004); } break;
      case 'bunk': { const wood = std(0xd9c9ae, .7), bedding = c => { const m = std(c, .95); surface(THREE, m, 'bedding'); return m; };
        for (const xx of [-w / 2 + .03, w / 2 - .03]) for (const zz of [-d / 2 + .03, d / 2 - .03]) b(.06, sz, .06, wood, xx, sz / 2, zz);
        b(w, .08, d, wood, 0, .22); b(w - .08, .16, d - .08, mat.sheet, 0, .34); b(w * .9, .05, d * .8, bedding(0x5d7aa0), .05, .44);
        b(w, .08, d, wood, 0, sz - .5); b(w - .08, .16, d - .08, mat.sheet, 0, sz - .38); b(w * .9, .05, d * .8, bedding(0x6d9a7c), .05, sz - .28);
        b(w, .18, .04, wood, 0, sz - .12, -d / 2 + .02); b(w * .55, .18, .04, wood, -w * .2, sz - .12, d / 2 - .02); H.bunk = g; } break;
      case 'ladder': { const wood = std(0xd9c9ae, .7); for (const xx of [-w / 2, w / 2]) b(.04, sz, .04, wood, xx, sz / 2, 0); for (let y = .3; y < sz; y += .3) b(w, .03, .04, wood, 0, y, 0); H.ladder = g; } break;
      case 'palewood': b(w, sz, d, std(0xffffff, .55, 0, { map: grain(THREE) })); for (const yy of [.28, .55]) b(w + .004, .008, d - .02, std(0xcbb79a, .6), 0, yy); for (const xx of [-w / 4, w / 4]) for (const yy of [.14, .42, .69]) { const k = new THREE.Mesh(new THREE.SphereGeometry(.016, 10, 8), std(0xb9a27c, .4, .3)); k.position.set(xx, yy, d / 2 + .01); g.add(k); } break;
      case 'mirrorcab': b(w, sz, d, mat.white); { const m = mirrorGlass(THREE, w - .06, sz - .06); m.position.set(0, sz / 2, d / 2 + .004); g.add(m); } break;
      case 'whiteshelf': b(w, sz, d, mat.white); break;
      case 'trinkets': { const cols = [0xd9a3b5, 0x9fc6d9, 0xe8d39a, 0xb4d1a8, 0xc9b6e3]; for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(i % 2 ? new THREE.SphereGeometry(.022, 10, 8) : new THREE.CylinderGeometry(.018, .022, .06, 10), std(cols[i], .5)); t.position.set(-w / 2 + .05 + i * (w - .1) / 4, i % 2 ? .022 : .03, (i % 3 - 1) * .02); g.add(t); } } break;
      case 'hedge': b(w, sz, d, std(0xffffff, 1, 0, { map: noise(THREE, [58, 92, 52], 60, 2) })); break;
      case 'fence': for (let i = 0; i * .16 < w; i++) b(.14, sz, .025, std(0x9a7a5a, .9), -w / 2 + .08 + i * .16, sz / 2); b(w, .06, .04, std(0x8a6a4a, .9), 0, sz * .7, -.03); break;
      case 'stonebase': g.add(stoneBase(THREE, w, sz, d)); break;
      case 'chimney': b(w, sz + o.bottom + .02, d, std(0xe6dccb, .9), 0, (sz - o.bottom - .02) / 2);   // it stands on the ground
        b(w + .06, .08, d + .06, std(0xcfc4b2, .9), 0, sz - .04); break;
      case 'small': g.add(o.id === 'smoke_alarm' ? smokeAlarm(THREE, w, sz) : wallThing(THREE, o.id, w, sz, d)); break;
      default: if (o.id === 'trash_can') { g.add(trashCan(THREE, w, sz, d)); break; }
        b(w, sz, d, mat.white);
    }
    dress(g, o.kind);
  }
  H.mat = mat;   // the shared materials, for the light effects
  buildDetails(THREE, G, H, states);
  if (states.has('packed')) scene.add(moveOut(THREE));   // Kayla's room while she moves out and once she's gone
  // soft corners and contact shadows on everything built so far
  H.ao = makeAO(THREE, G, H);
  const seen = new Set(); scene.traverse(m => { if (m.isMesh && m.material && !Array.isArray(m.material) && m.material.isMeshStandardMaterial && !seen.has(m.material)) { seen.add(m.material); cornerShade(m.material, H.ao); } });
  mergeStatic(THREE, H, new Set(opt.keep || []));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.6, 24, 16), new THREE.MeshBasicMaterial({ color: 0xf6efd2 }));
  moon.position.set(-6, 20, 38); add(moon); H.nightOnly.push(moon);
  return H;
}

// lights: day is soft and warm; night is dark blue with the screens and the moon
// surface detail by what a thing is made of; metal, glass, screens and tiny parts stay plain
const WOODY = new Set(['desk', 'table', 'wallcab', 'bunk', 'ladder', 'palewood', 'oak', 'glasscab', 'darkwood', 'frames', 'fence', 'cabinet', 'dresser', 'cubes', 'whiteshelf', 'mirrorcab', 'tub', 'toilet']);
const SOFT = new Set(['couch', 'chair', 'curtain', 'basket']);
function dress(g, kind) {
  g.traverse(m => {
    if (!m.isMesh || !m.material || Array.isArray(m.material)) return; const x = m.material;
    if (!x.isMeshStandardMaterial || x.transparent || x.metalness > .3 || x.emissiveIntensity > .2 && x.emissive?.getHex()) return;
    if (x.userData.surface === 'bedding' || x.roughness < .15) return;   // bunk blankets and mirror glass aren't wood
    m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, big = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z);
    if (big < .12) return;
    const c = x.color, lum = .3 * c.r + .59 * c.g + .11 * c.b;
    let k = null;
    if (WOODY.has(kind)) k = lum > .62 ? 'paint' : lum < .02 ? null : 'wood';
    else if (SOFT.has(kind)) k = lum < .02 && kind === 'chair' ? 'fabric' : 'fabric';
    else if (kind === 'bed') k = x.roughness >= .9 ? 'bedding' : 'fabric';
    else if (kind === 'fireplace') k = lum > .05 && c.r > c.b * 1.3 ? 'brick' : null;
    if (k) surface(TH, x, k);
  });
}
let TH = null;
// phones draw fast when there are few draw calls: weld every still, plain mesh that shares a look into one
function matKey(m) {
  return [m.type, m.color?.getHex(), m.roughness?.toFixed(2), m.metalness?.toFixed(2), m.emissive?.getHex(), m.emissiveIntensity, m.map?.uuid, m.bumpMap?.uuid, m.bumpScale, m.side, m.transparent, m.opacity, m.userData.surface, Object.keys(m.userData.patches || {}).sort().join(',')].join('|');
}
function mergeStatic(THREE, H, keep) {
  H.scene.updateMatrixWorld(true);
  const skip = new Set();
  const mark = o => o && o.traverse(q => skip.add(q));
  for (const d of Object.values(H.doors)) mark(d.pivot);
  for (const s of Object.values(H.slides || {})) { mark(s.a); mark(s.b); }
  for (const [id, g] of Object.entries(H.objs)) if (keep.has(id)) mark(g);
  for (const [id, g] of Object.entries(H.detailById || {})) if (keep.has(id)) mark(g);   // details a quest taps stay whole
  for (const k of ['screens', 'lamps', 'nightOnly', 'stringLights', 'ceilingLights', 'lampShades', 'ledStrips']) for (const o of H[k] || []) mark(o.isObject3D ? o : o.mesh || o.light || null);
  for (const o of Object.values(H.doorLights || {})) mark(o);
  const groups = new Map();
  H.scene.traverse(m => {
    if (!m.isMesh || m.userData.own || skip.has(m) || Array.isArray(m.material) || !m.material.isMeshStandardMaterial) return;
    const x = m.material; if (x.transparent || x.emissiveMap || (x.emissiveIntensity > 0 && x.emissive?.getHex())) return;
    const k = matKey(x) + '|' + m.castShadow + m.receiveShadow; if (!groups.has(k)) groups.set(k, { mat: x, cast: m.castShadow, recv: m.receiveShadow, list: [] }); groups.get(k).list.push(m);
  });
  const n3 = new THREE.Matrix3();
  for (const grp of groups.values()) {
    if (grp.list.length < 2) continue;
    let count = 0; const parts = [];
    for (const m of grp.list) { let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; if (!geo.attributes.normal) { geo = geo.clone(); geo.computeVertexNormals(); } parts.push([geo, m.matrixWorld.clone()]); count += geo.attributes.position.count; }
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), v = new THREE.Vector3(); let o = 0; const uv = grp.mat.map && parts.every(([q]) => q.attributes.uv) ? new Float32Array(count * 2) : null; let ou = 0;
    for (const [geo, mw] of parts) { n3.getNormalMatrix(mw); const P = geo.attributes.position, N = geo.attributes.normal; if (uv) { const U = geo.attributes.uv; for (let i = 0; i < U.count; i++) { uv[ou++] = U.getX(i); uv[ou++] = U.getY(i); } }
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mw); pos[o] = v.x; pos[o + 1] = v.y; pos[o + 2] = v.z; v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nor[o] = v.x; nor[o + 1] = v.y; nor[o + 2] = v.z; o += 3; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeBoundingSphere();
    const mm = new THREE.Mesh(g, grp.mat); mm.castShadow = grp.cast; mm.receiveShadow = grp.recv; mm.userData.merged = true; H.scene.add(mm);
    for (const m of grp.list) m.parent.remove(m);
  }
}
// top-down map, 5 cm a cell: walls and furniture footprints, blurred, so floors darken softly near them
function makeAO(THREE, G, H) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const p of G.wall_pieces) for (const [x, y] of p.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  x0 -= 3; y0 -= 3; x1 += 3; y1 += 3;
  const R = .05, W = Math.ceil((x1 - x0) / R), Hh = Math.ceil((y1 - y0) / R), occ = new Float32Array(W * Hh);
  const fill = (poly, v) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of poly) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); }
    for (let j = Math.max(0, Math.floor((c - y0) / R)); j <= Math.min(Hh - 1, Math.ceil((d - y0) / R)); j++) for (let i = Math.max(0, Math.floor((a - x0) / R)); i <= Math.min(W - 1, Math.ceil((b - x0) / R)); i++) { const px = x0 + (i + .5) * R, py = y0 + (j + .5) * R; if (inPoly([px, py], poly)) occ[j * W + i] = Math.max(occ[j * W + i], v); } };
  for (const p of G.wall_pieces) if (p.z0 < .1) fill(p.poly, 1);
  const skip = new Set(['tree', 'car', 'hedge', 'rod', 'curtain', 'stringlights', 'lamp', 'panel', 'clock', 'frames', 'monitor', 'keyboard', 'mouse', 'can', 'laptop', 'trinkets', 'console', 'wallcab', 'mirror', 'mirrorcab', 'tv']);
  for (const o of G.objects) {
    if (skip.has(o.kind) || (o.bottom ?? 0) > .2 || !o.size) continue;
    const [cx, cy] = o.center, [sx, sy] = o.size, v = o.kind === 'chair' ? .5 : .85;
    fill([[cx - sx / 2, cy - sy / 2], [cx + sx / 2, cy - sy / 2], [cx + sx / 2, cy + sy / 2], [cx - sx / 2, cy + sy / 2]], v);
  }
  // three box blurs, about 30 cm across
  let a = occ, b = new Float32Array(W * Hh); const r = 3;
  for (let pass = 0; pass < 3; pass++) {
    for (let j = 0; j < Hh; j++) { let acc = 0; for (let i = -r; i <= r; i++) acc += a[j * W + Math.min(W - 1, Math.max(0, i))]; for (let i = 0; i < W; i++) { b[j * W + i] = acc / (2 * r + 1); acc += a[j * W + Math.min(W - 1, i + r + 1)] - a[j * W + Math.max(0, i - r)]; } }
    for (let i = 0; i < W; i++) { let acc = 0; for (let j = -r; j <= r; j++) acc += b[Math.min(Hh - 1, Math.max(0, j)) * W + i]; for (let j = 0; j < Hh; j++) { a[j * W + i] = acc / (2 * r + 1); acc += b[Math.min(Hh - 1, j + r + 1) * W + i] - b[Math.max(0, j - r) * W + i]; } }
  }
  const d = new Uint8Array(W * Hh * 4); for (let k = 0; k < W * Hh; k++) { const v = Math.min(255, a[k] * 255); d[k * 4] = d[k * 4 + 1] = d[k * 4 + 2] = v; d[k * 4 + 3] = 255; }
  // three.js x = plan x, three.js z = -plan y; the texture's v runs with three.js z
  const flip = new Uint8Array(W * Hh * 4); for (let j = 0; j < Hh; j++) flip.set(d.subarray(j * W * 4, (j + 1) * W * 4), (Hh - 1 - j) * W * 4);
  const t = new THREE.DataTexture(flip, W, Hh, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
  return { uniforms: { uAO: { value: t }, uAOr: { value: new THREE.Vector4(x0, -y1, W * R, Hh * R) } } };
}
export function light(THREE, H, night) {
  const L = [], add = l => { H.scene.add(l); L.push(l); return l; };
  if (night) {
    add(new THREE.HemisphereLight(0x4a5c94, 0x2a2633, .7));
    const moon = add(new THREE.DirectionalLight(0x8ea4ff, 1.6)); moon.position.set(-2.5, 9, 5); moon.target.position.set(-.5, 0, -2.7); H.scene.add(moon.target);
    moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: .5, far: 40 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .03;
    for (const s of H.screens) {
      const p = new THREE.Vector3(), q = new THREE.Quaternion(); s.getWorldPosition(p); s.getWorldQuaternion(q);
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
      const sp = add(new THREE.SpotLight(0x9cc4ff, 9, 7, 1.2, .9, 1.4)); sp.position.copy(p).addScaledVector(fwd, .05); sp.target.position.copy(p).addScaledVector(fwd, 3).setY(0); H.scene.add(sp.target);
      const pt = add(new THREE.PointLight(0x7fa8ff, 1.4, 3.2, 2)); pt.position.copy(p).addScaledVector(fwd, .25);
    }
    for (const bl of (H.stringLights || []).filter((_, i) => i % 6 === 3)) { const p = bl.getWorldPosition(new THREE.Vector3()); const sl = add(new THREE.PointLight(0xffc27a, 1.3, 4.5, 1.4)); sl.position.copy(p).add(new THREE.Vector3(0, -.15, 0)); }
    const kf = add(new THREE.PointLight(0x6d82c4, .8, 6, 1.5)); kf.position.set(...P3(5.4, 1.4, 1.3));   // a little moonlight in the east bedroom
    const nl = add(new THREE.PointLight(0xffc27a, .9, 4, 2)); nl.position.set(-2.1, .4, -.4);   // night-light by the bathroom door
    const hood = add(new THREE.PointLight(0xffc98a, 1.1, 6, 2)); hood.position.set(-3.9, 1.5, -9.2);   // the light over the stove, left on
    const fill = add(new THREE.PointLight(0x6d82c4, 1.3, 10, 1.4)); fill.position.set(-1.5, 1.6, -5);      // moonlight spilling across the main room
    const fill2 = add(new THREE.PointLight(0x6d82c4, 1.1, 8, 1.4)); fill2.position.set(2, 1.5, -7.5);
    // warm lamps left on: a pool of light against the blue
    for (const l of (H.lamps || []).slice(0, 3)) { const p = l.getWorldPosition(new THREE.Vector3()); l.material.emissiveIntensity = .9; const pl = add(new THREE.PointLight(0xffc78a, 1.6, 4.5, 1.8)); pl.position.copy(p).add(new THREE.Vector3(0, -.12, 0)); }
    H.scene.background = new THREE.Color(0x0b1028);
  } else {
    // morning: low warm sun from the front (east) so it comes in through the windows and lays bright patches
    // on the carpet; a cooler sky fill so the shade side stays soft, not flat
    add(new THREE.HemisphereLight(0xeef2fa, 0xcdb898, .95)); add(new THREE.AmbientLight(0xfff4e6, .15));
    const sun = add(new THREE.DirectionalLight(0xffd6a0, 2.6)); sun.position.set(11, 5.2, 4); sun.target.position.set(1, 0, -2); H.scene.add(sun.target);
    for (const l of H.lamps || []) { l.material.emissiveIntensity = .05; }
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: .5, far: 40 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
    H.scene.background = new THREE.Color(0xcfe2f2);
  }
  H.nightOnly.forEach(o => o.visible = night);
  return L;
}

// how far the camera can step back from a spot without backing into a wall, a door or furniture
export function standBack(THREE, H, x, z, yaw, eye, max = .45) {
  if (!H._rc) { H._rc = new THREE.Raycaster(); H._meshes = []; H.scene.traverse(o => o.isMesh && H._meshes.push(o)); }
  H.scene.updateMatrixWorld(true);
  const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  let d = max;
  for (const h of [eye, eye * .6, .5]) {
    H._rc.set(new THREE.Vector3(x, h, z), dir); H._rc.far = max + .3;
    const hit = H._rc.intersectObjects(H._meshes, false).find(i => i.object.visible);
    if (hit) d = Math.min(d, hit.distance - .25);
  }
  return Math.max(0, d);
}
