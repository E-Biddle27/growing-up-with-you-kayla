import { firstPersonGrip } from './figure3d.js';
// takeout dinner, each person's own: built small and detailed, in pieces that can be eaten one at a time.
// Every builder returns { group, bites: [meshes, eaten from the end], left: what's left on the plate at the end, bite: color of a forkful }.
const M = (THREE, c, r = .6, e = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...e });
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const lump = (THREE, r, amp, s, detail = 1) => { const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + amp * Math.sin(x * 61 + s) * Math.cos(z * 47 + s * 2) + amp * .5 * Math.sin(y * 83 + s); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; };
function mesh(THREE, geo, mat, parent, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }

// a burger: sesame bun, lettuce frill, tomato, melted cheese corners, patty; fries in a paper boat; a ketchup cup
function burger(THREE) {
  const g = new THREE.Group(), bites = [], bun = M(THREE, 0xc98a45, .55), bunIn = M(THREE, 0xe8cf9a, .8), patty = M(THREE, 0x4a2e1e, .9), cheese = M(THREE, 0xf2b631, .45), let_ = M(THREE, 0x7fae4a, .7, { side: THREE.DoubleSide }), tom = M(THREE, 0xc9392c, .45), seedM = M(THREE, 0xf6ecd0, .5);
  const B = new THREE.Group(); B.position.set(-.035, 0, .01); g.add(B);
  const bot = mesh(THREE, new THREE.CylinderGeometry(.05, .047, .018, 24), bun, B, 0, .011, 0); mesh(THREE, new THREE.CylinderGeometry(.049, .049, .002, 24), bunIn, B, 0, .021, 0);
  mesh(THREE, lump(THREE, .052, .04, 1, 2).scale(1, .17, 1), patty, B, 0, .029, 0);
  const ch = mesh(THREE, new THREE.BoxGeometry(.078, .003, .078), cheese, B, 0, .037, 0); ch.rotation.y = .4;
  for (let i = 0; i < 2; i++) mesh(THREE, new THREE.CylinderGeometry(.03, .03, .006, 18), tom, B, (i - .5) * .03, .042, (i - .5) * -.012);
  { const lg = new THREE.CylinderGeometry(.058, .058, .004, 30, 1), p = lg.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)); if (r > .04) p.setY(i, p.getY(i) + Math.sin(a * 9) * .005 - .003); } lg.computeVertexNormals(); mesh(THREE, lg, let_, B, 0, .047, 0); }
  const top = mesh(THREE, new THREE.SphereGeometry(.052, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), bun, B, 0, .05, 0); top.scale.y = .62;
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = rnd() * .042, y = Math.sqrt(Math.max(0, .052 * .052 - r * r)) * .62; const s = mesh(THREE, new THREE.SphereGeometry(.0025, 5, 3), seedM, top, Math.cos(a) * r, y / .62 + .001, Math.sin(a) * r); s.scale.set(1.6, .6, 1); }
  bites.push(B);
  // fries in a paper boat
  const boat = new THREE.Group(); boat.position.set(.06, 0, -.02); boat.rotation.y = -.3; g.add(boat); const paper = M(THREE, 0xd94232, .7, { side: THREE.DoubleSide }), fry = M(THREE, 0xf0bf5a, .6, { emissive: 0x6a4614, emissiveIntensity: 1 });
  { const s = new THREE.CylinderGeometry(.045, .032, .04, 4, 1, true); s.rotateY(Math.PI / 4); s.scale(1, 1, .7); mesh(THREE, s, paper, boat, 0, .022, 0); mesh(THREE, new THREE.BoxGeometry(.044, .002, .03), paper, boat, 0, .003, 0); }
  for (let i = 0; i < 22; i++) { const f = mesh(THREE, new THREE.BoxGeometry(.007, .065 + rnd() * .025, .007), fry, boat, (rnd() - .5) * .05, .045 + rnd() * .012, (rnd() - .5) * .03); f.rotation.set((rnd() - .5) * .7, rnd() * 3, (rnd() - .5) * .8); bites.push(f); }
  const cup = new THREE.Group(); cup.position.set(.07, 0, .065); g.add(cup); mesh(THREE, new THREE.CylinderGeometry(.018, .014, .022, 16, 1, true), M(THREE, 0xf6f4ee, .5, { side: THREE.DoubleSide }), cup, 0, .011, 0); mesh(THREE, new THREE.CylinderGeometry(.016, .016, .002, 16), M(THREE, 0xa3201a, .25), cup, 0, .018, 0);
  return { group: g, bites, bite: 0xc98a45 };
}
// a rice bowl: steamed rice, glazed chicken pieces, broccoli, carrot coins, sesame and green onion, a fork
function riceBowl(THREE) {
  const g = new THREE.Group(), bites = [], bowl = M(THREE, 0x1d1f22, .35), rice = M(THREE, 0xf3efe4, .9), chick = M(THREE, 0x8a4b22, .4), broc = M(THREE, 0x3f7a35, .85), stem = M(THREE, 0x8fb764, .7), car = M(THREE, 0xe27a2a, .5), onion = M(THREE, 0x6fb24a, .6);
  const prof = []; for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push(new THREE.Vector2(.035 + .055 * Math.sin(t * Math.PI / 2), t * .055)); }
  mesh(THREE, new THREE.LatheGeometry(prof, 32), M(THREE, 0x1d1f22, .35, { side: THREE.DoubleSide }), g, 0, 0, 0);
  mesh(THREE, lump(THREE, .085, .05, 4, 2).scale(1, .3, 1), rice, g, 0, .042, 0);
  for (let i = 0; i < 18; i++) { const r = mesh(THREE, new THREE.SphereGeometry(.004, 4, 3), rice, g, (rnd() - .5) * .13, .056, (rnd() - .5) * .13); r.scale.set(1.8, .8, .8); }
  for (let i = 0; i < 9; i++) { const a = -.3 + i * .38, r = .03 + rnd() * .02, c = mesh(THREE, lump(THREE, .013, .12, i, 1).scale(1.3, .7, 1), chick, g, Math.cos(a) * r, .062, Math.sin(a) * r - .005); c.rotation.y = rnd() * 3; bites.push(c); }
  for (let i = 0; i < 5; i++) { const a = 2.4 + i * .5, r = .045, b = new THREE.Group(); b.position.set(Math.cos(a) * r, .058, Math.sin(a) * r); g.add(b); mesh(THREE, new THREE.CylinderGeometry(.004, .005, .016, 6), stem, b, 0, .006, 0); for (let k = 0; k < 4; k++) mesh(THREE, new THREE.SphereGeometry(.008, 7, 5), broc, b, (rnd() - .5) * .01, .015 + rnd() * .004, (rnd() - .5) * .01); bites.push(b); }
  for (let i = 0; i < 6; i++) { const a = 4.9 + i * .3, c = mesh(THREE, new THREE.CylinderGeometry(.009, .009, .004, 12), car, g, Math.cos(a) * .05, .06, Math.sin(a) * .05); c.rotation.set(rnd(), 0, rnd()); bites.push(c); }
  for (let i = 0; i < 14; i++) mesh(THREE, new THREE.CylinderGeometry(.002, .002, .004, 6), onion, g, (rnd() - .5) * .08, .07, (rnd() - .5) * .08);
  return { group: g, bites, bite: 0xf3efe4 };
}
// pizza: two slices with crust, cheese, pepperoni, a little basil, on a paper plate
function pizza(THREE) {
  const g = new THREE.Group(), bites = [], dough = M(THREE, 0xd9a35a, .7), cheese = M(THREE, 0xf1c04f, .5), pep = M(THREE, 0xa52c1f, .45), crust = M(THREE, 0xb87a3a, .7);
  for (let s = 0; s < 2; s++) {
    const S = new THREE.Group(); S.position.set((s - .5) * .07, .0, (s - .5) * .02); S.rotation.y = s ? 2.6 : -.5; g.add(S);
    const tri = new THREE.Shape([new THREE.Vector2(0, -.06), new THREE.Vector2(.04, .05), new THREE.Vector2(-.04, .05)]);
    const d = new THREE.ExtrudeGeometry(tri, { depth: .006, bevelEnabled: false }); d.rotateX(-Math.PI / 2); mesh(THREE, d, dough, S, 0, .002, 0);
    const c = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, -.055), new THREE.Vector2(.036, .046), new THREE.Vector2(-.036, .046)]), { depth: .002, bevelEnabled: true, bevelThickness: .001, bevelSize: .002, bevelSegments: 2 }); c.rotateX(-Math.PI / 2); mesh(THREE, c, cheese, S, 0, .008, 0);
    const cr = mesh(THREE, new THREE.CylinderGeometry(.009, .009, .085, 10), crust, S, 0, .011, -.052); cr.rotation.z = Math.PI / 2;
    for (let i = 0; i < 4; i++) mesh(THREE, new THREE.CylinderGeometry(.009, .009, .003, 14), pep, S, (rnd() - .5) * .03, .012, -.03 + i * .018 + rnd() * .006);
    bites.push(S);
  }
  return { group: g, bites, bite: 0xd9a35a };
}
// chicken nuggets and fries for the little one, with a sauce cup
function nuggets(THREE) {
  const g = new THREE.Group(), bites = [], nug = M(THREE, 0xc98a3a, .8), fry = M(THREE, 0xf0bf5a, .6, { emissive: 0x6a4614, emissiveIntensity: 1 });
  for (let i = 0; i < 6; i++) { const n = mesh(THREE, lump(THREE, .016, .15, i * 3, 1).scale(1.3, .55, 1), nug, g, -.03 + (i % 3) * .025, .012, -.02 + Math.floor(i / 3) * .03); n.rotation.y = rnd() * 3; bites.push(n); }
  for (let i = 0; i < 12; i++) { const f = mesh(THREE, new THREE.BoxGeometry(.007, .006, .06), fry, g, .05 + (rnd() - .5) * .03, .006 + i * .0015, (rnd() - .5) * .05); f.rotation.y = rnd() * 3; bites.push(f); }
  const cup = new THREE.Group(); cup.position.set(-.06, 0, .05); g.add(cup); mesh(THREE, new THREE.CylinderGeometry(.016, .013, .02, 14), M(THREE, 0xf6f4ee, .5), cup, 0, .01, 0); mesh(THREE, new THREE.CylinderGeometry(.015, .015, .002, 14), M(THREE, 0xc98d2a, .3), cup, 0, .02, 0);
  return { group: g, bites, bite: 0xc98a3a };
}
// a burrito half in crumpled foil with a torn edge; the tortilla shows past it, with a flat bitten end full of filling.
// Each bite takes a slice off the open end; the foil end stays. bites are plain markers: eatMe hides one and calls onBite.
// the cut face of the burrito as a texture: blotches of rice, beans, meat and a little salsa and lettuce, muted and warm
function fillFace(THREE) { const N = 64, d = new Uint8Array(N * N * 4), cols = [[216, 201, 168], [212, 196, 160], [74, 44, 28], [110, 65, 38], [92, 58, 36], [138, 90, 46], [120, 70, 52], [104, 112, 66]], seeds = Array.from({ length: 70 }, (_, i) => [rnd() * N, rnd() * N, cols[i < 26 ? i % 2 : i < 64 ? 2 + i % 4 : 6 + i % 2]]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let b = 1e9, c = cols[0]; for (const [sx, sy, sc] of seeds) { const q = (x - sx) ** 2 + (y - sy) ** 2; if (q < b) { b = q; c = sc; } } const n = .85 + rnd() * .3, o = (y * N + x) * 4; d[o] = Math.min(255, c[0] * n); d[o + 1] = Math.min(255, c[1] * n); d[o + 2] = Math.min(255, c[2] * n); d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return M(THREE, 0xffffff, .9, { map: t, emissive: 0x3a2414, emissiveIntensity: 1 }); }
function burrito(THREE) {
  const g = new THREE.Group(), R = new THREE.Group(), L = .19, r = .031, n = 4, foilM = M(THREE, 0xd2d5d8, .35, { metalness: .5, flatShading: true }), tortM = M(THREE, 0xe7cb94, .85, { emissive: 0x2a1c08, emissiveIntensity: 1 }), grill = M(THREE, 0xc49a5a, .9);
    R.rotation.y = .5; R.position.y = r; g.add(R);
  const fx0 = -L / 2, fx1 = -L / 2 + L * .56;   // the foil covers the back 56%
  { const seg = 9, rings = 7, pos = [], idx = []; for (let k = 0; k <= rings; k++) for (let a = 0; a < seg; a++) { const t = a / seg * Math.PI * 2, last = k === rings, x = fx0 + (fx1 - fx0) * k / rings + (last ? (rnd() - .5) * .024 : (rnd() - .5) * .006), q = r * (1.07 + (rnd() - .3) * .09) * (k === 0 ? .6 : 1); pos.push(x, Math.sin(t) * q, Math.cos(t) * q); }
    for (let k = 0; k < rings; k++) for (let a = 0; a < seg; a++) { const i0 = k * seg + a, i1 = k * seg + (a + 1) % seg, j0 = i0 + seg, j1 = i1 + seg; idx.push(i0, j0, i1, i1, j0, j1); }
    const c = pos.length / 3; pos.push(fx0 - r * .35, 0, 0); for (let a = 0; a < seg; a++) idx.push(c, a, (a + 1) % seg);   // the twisted-shut back end
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const f = mesh(THREE, geo, M(THREE, 0xe2e5e8, .4, { metalness: .15, flatShading: true, side: THREE.DoubleSide, emissive: 0x202224, emissiveIntensity: 1 }), R); f.castShadow = false; f.userData.noRecv = true; }   // crumpled foil takes no self-shadow (it striped)
  const tort = mesh(THREE, new THREE.CylinderGeometry(r, r, 1, 20, 1, true), tortM, R); tort.rotation.z = Math.PI / 2;
  for (let k = 0; k < 7; k++) { const sp = mesh(THREE, new THREE.CircleGeometry(.004 + rnd() * .004, 6), grill, R); sp.userData.grill = { u: rnd(), a: rnd() * 6.28 }; }   // toasted spots on the tortilla
  const cap = new THREE.Group(); R.add(cap); { const d = mesh(THREE, new THREE.CircleGeometry(r * .97, 24), fillFace(THREE), cap); d.rotation.y = Math.PI / 2; d.castShadow = false;   // the cut face: rice, beans and meat packed edge to edge
    const warm = [0xd8c9a8, 0x4a2c1c, 0x6e4126, 0x5c3a24, 0xcdb68c, 0x8a5a2e, 0x7d6a3a, 0x8c4a34], wm = warm.map(c => M(THREE, c, .85, { emissive: new THREE.Color(c).multiplyScalar(.28), emissiveIntensity: 1 }));
    for (let k = 0; k < 46; k++) { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * r * .9, b = mesh(THREE, lump(THREE, .0035 + rnd() * .003, .35, k, 1), wm[k % wm.length], cap, .0006 + rnd() * .0018, Math.cos(a) * q, Math.sin(a) * q); b.scale.x = .35; b.castShadow = false; }
    const lip = mesh(THREE, new THREE.TorusGeometry(r * .98, .0025, 4, 20), tortM, cap); lip.rotation.y = Math.PI / 2;
    for (let k = 0; k < 5; k++) { const a = -.6 + k * .3, nb = mesh(THREE, new THREE.SphereGeometry(.007, 6, 4), tortM, cap, -.001, Math.sin(a) * r, Math.cos(a) * r); nb.scale.set(.5, 1, 1); } }   // a ragged rim where the teeth went
  const bites = Array.from({ length: n }, () => ({ visible: true }));
  const place = () => { const left = bites.filter(b => b.visible).length, end = fx1 + (L - (fx1 - fx0)) * (left / n) * .92 + .004, len = end - (fx1 - .01); tort.scale.y = len; tort.position.x = (fx1 - .01) + len / 2; cap.position.x = end;
    R.children.forEach(m => { const gr = m.userData.grill; if (gr) { const x = fx1 + (end - fx1) * gr.u; m.visible = x < end - .006; m.position.set(x, Math.sin(gr.a) * (r + .0005), Math.cos(gr.a) * (r + .0005)); m.lookAt(m.position.x, m.position.y * 3, m.position.z * 3); } }); };
  place();
  return { group: g, bites, bite: 0xe7cb94, hand: true, onBite: place, held: R };
}
// a hand from his side of the camera: palm and fingers wrapped round what he holds
export function handGrip(THREE, r = .034) { const real = firstPersonGrip(THREE, r); if (real) return real; const g = new THREE.Group(), sk = M(THREE, 0xe7c2a4, .62, { emissive: 0x3a1a10, emissiveIntensity: .15 });
  const palm = mesh(THREE, new THREE.SphereGeometry(1, 12, 8), sk, g, -.012, -r - .006, -.008); palm.scale.set(.042, .014, .036);   // the palm under it
  for (let k = 0; k < 4; k++) { const f = mesh(THREE, new THREE.TorusGeometry(r + .008, .0085 - k * .0006, 6, 10, 1.9 - k * .12), sk, g, -.04 + k * .019, 0, 0); f.rotation.set(-Math.PI / 2 - .2, Math.PI / 2, 0, 'XYZ'); }   // fingers curled over the far side
  const th = mesh(THREE, new THREE.TorusGeometry(r + .009, .0095, 6, 10, 1.3), sk, g, .02, 0, 0); th.rotation.set(Math.PI - .2, Math.PI / 2, 0, 'XYZ');   // the thumb up the near side
  g.traverse(m => { if (m.isMesh) m.userData.noRecv = true; }); return g; }

// three street tacos in a basket with checked paper: two small corn tortillas, chopped meat, onion and cilantro, a lime wedge, a salsa cup
function tacos(THREE) {
  const g = new THREE.Group(), bites = [], items = [], corn = M(THREE, 0xf0d48c, .8, { side: THREE.DoubleSide, emissive: 0x2a1e08, emissiveIntensity: 1 }), meat = M(THREE, 0x7a3f22, .75), onion = M(THREE, 0xf4f1ea, .5), cil = M(THREE, 0x3f8a3a, .7), lime = M(THREE, 0x8cc04a, .5), limeIn = M(THREE, 0xd6e89a, .4);
  { const bk = M(THREE, 0xb3261e, .5, { side: THREE.DoubleSide }), b = new THREE.CylinderGeometry(.13, .11, .045, 4, 1, true); b.rotateY(Math.PI / 4); b.scale(1.25, 1, 1); mesh(THREE, b, bk, g, 0, .022, 0); mesh(THREE, new THREE.BoxGeometry(.21, .004, .15), bk, g, 0, .002, 0);
    const N = 32, d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const w = ((x >> 2) + (y >> 2)) % 2; d.set(w ? [235, 232, 222, 255] : [196, 52, 46, 255], (y * N + x) * 4); } const t = new THREE.DataTexture(d, N, N); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
    const paper = mesh(THREE, new THREE.PlaneGeometry(.26, .2, 6, 6), new THREE.MeshStandardMaterial({ map: t, roughness: .9, side: THREE.DoubleSide }), g, 0, .006, 0); paper.rotation.x = -Math.PI / 2; paper.rotation.z = .2; const pp = paper.geometry.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.abs(pp.getX(i)) > .1 || Math.abs(pp.getY(i)) > .08 ? .01 : 0); paper.geometry.computeVertexNormals(); }
  for (let k = 0; k < 3; k++) { const T = new THREE.Group(); T.position.set((k - 1) * .012, .012, (k - 1) * .045); T.rotation.set((k - 1) * .1, .25 - k * .12, 0); /* lying across the basket, leaning on each other, so you see the folded shells */ g.add(T); const halves = [];
    for (const end of [1, -1]) { const H = new THREE.Group(); T.add(H); halves.push(H);   // a taco is a round tortilla folded: two half-disc walls leaning apart; each half of its length is one bite
      for (const wall of [-1, 1]) for (let l = 0; l < 2; l++) { const q = mesh(THREE, new THREE.CircleGeometry(.05 - l * .003, 12, end > 0 ? 0 : Math.PI / 2, Math.PI / 2), corn, H, 0, .004, wall * (.004 + l * .002)); q.rotation.x = wall * .32; }
      for (let i = 0; i < 9; i++) mesh(THREE, new THREE.BoxGeometry(.009, .007, .008), meat, H, end * (.004 + rnd() * .036), .012 + rnd() * .014, (rnd() - .5) * .016).rotation.y = rnd() * 3;
      for (let i = 0; i < 6; i++) mesh(THREE, new THREE.BoxGeometry(.004, .003, .004), onion, H, end * (.004 + rnd() * .03), .03 + rnd() * .006, (rnd() - .5) * .02);
      for (let i = 0; i < 6; i++) mesh(THREE, new THREE.BoxGeometry(.006, .001, .004), cil, H, end * (.004 + rnd() * .03), .034 + rnd() * .005, (rnd() - .5) * .022).rotation.y = rnd() * 3; }
    items.push({ group: T, parts: halves }); bites.push(...halves); }
  { const w = new THREE.Group(); w.position.set(.09, .015, .05); g.add(w); const q = mesh(THREE, new THREE.CylinderGeometry(.022, .022, .03, 12, 1, false, 0, Math.PI / 2), lime, w); q.rotation.z = Math.PI / 2; mesh(THREE, new THREE.PlaneGeometry(.03, .022), limeIn, w, 0, 0, .0005); }
  { const c = new THREE.Group(); c.position.set(-.1, 0, .06); g.add(c); mesh(THREE, new THREE.CylinderGeometry(.02, .016, .025, 14, 1, true), M(THREE, 0xf6f4ee, .5, { side: THREE.DoubleSide }), c, 0, .0125, 0); mesh(THREE, new THREE.CylinderGeometry(.018, .018, .002, 14), M(THREE, 0x9a2a1a, .3), c, 0, .02, 0); }
  g.traverse(m => { if (m.isMesh && m.material.side === THREE.DoubleSide) m.castShadow = false; });   // thin double-sided things cast no shadow on themselves
  return { group: g, bites, items, bite: 0xe6c57a, hand: true };
}
const MENU = { burger, riceBowl, pizza, nuggets, burrito, tacos };
export function food(THREE, kind) { seed = 3 + kind.length * 7; const f = MENU[kind](THREE); f.kind = kind; f.group.traverse(m => { if (m.isMesh) { m.receiveShadow = !m.userData.noRecv; if (m.geometry.type === 'BoxGeometry' && Math.max(...['width', 'height', 'depth'].map(k => m.geometry.parameters[k])) < .1) m.castShadow = false; } }); return f; }   // small pieces (fries, crumbs) cast no shadow on each other, which turned the fries dark
// a fork with four tines, sized for a hand; and a little forkful that rides on it
export function fork(THREE) { const g = new THREE.Group(), st = M(THREE, 0xc9ccd0, .25, { metalness: .8 }); mesh(THREE, new THREE.BoxGeometry(.012, .003, .1), st, g, 0, 0, -.05); for (let i = 0; i < 4; i++) mesh(THREE, new THREE.BoxGeometry(.0018, .002, .035), st, g, (i - 1.5) * .0035, 0, -.115); mesh(THREE, new THREE.BoxGeometry(.016, .003, .012), st, g, 0, 0, -.098); return g; }
export function forkful(THREE, color) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.009, 1), M(THREE, color, .7)); m.scale.set(1.2, .7, 1); return m; }
// what's left: crumbs, a crumpled napkin
export function leftovers(THREE) { const g = new THREE.Group(), cr = M(THREE, 0xc4955a, .9); for (let i = 0; i < 14; i++) mesh(THREE, new THREE.IcosahedronGeometry(.003 + rnd() * .003, 0), cr, g, (rnd() - .5) * .14, .003, (rnd() - .5) * .14);
  const n = mesh(THREE, lump(THREE, .022, .25, 9, 1), M(THREE, 0xf4f1ea, .9), g, .05, .015, .04); n.scale.set(1.2, .7, 1); return g; }
