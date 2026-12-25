// Kayla's room while she moves out and after she's gone (state 'packed'): moving boxes of every size, some stacked, some taped,
// some open with her things showing, bags, hangers, a rolled rug, her bare mattress, the cube shelf's gray bins, and the lighter
// patches on the carpet and wall where her things stood. Everything sits along the walls, so the walk from the door to both beds,
// the window and the back corner stays clear. Plain shapes, no labels or writing.
import { softBox } from './details3d.js';
import { surface } from './textures3d.js';

export function moveOut(THREE) {
  const root = new THREE.Group(); root.name = 'moveout';
  const std = (c, r = .85, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
  const M = {
    card: std(0xb48a5a, .9), cardDark: std(0x9a7448, .92), inside: std(0x6e5234, .95), flap: std(0xa98152, .9), tape: std(0xd8c49a, .35),
    bag: std(0x1d1e22, .45), bagWhite: std(0xe4e2dc, .55), steel: std(0x9aa0a6, .35, { metalness: .6 }), hanger: std(0xe9e6df, .5), hangerDark: std(0x2a2a2e, .5),
    mattress: surface(THREE, std(0xc4bdb0, .92), 'bedding'), seam: std(0xcfc8ba, .9), rug: surface(THREE, std(0x8e8fa3, .95), 'fabric'), rugBack: std(0xcbbfa9, .95),
    bin: surface(THREE, std(0x8b8d91, .95), 'fabric'), lav: surface(THREE, std(0xa996b8, .9), 'fabric'), navy: surface(THREE, std(0x34405e, .9), 'fabric'),
    cream: surface(THREE, std(0xe6dccb, .9), 'fabric'), rose: surface(THREE, std(0xc98c92, .9), 'fabric'), gray: surface(THREE, std(0x7c7f86, .9), 'fabric'),
    bookA: std(0x6f4d6a, .7), bookB: std(0x3f5b56, .7), bookC: std(0xc9a46a, .7), bookD: std(0x8a3f3a, .7), wire: std(0x2d3a2a, .5), bulb: std(0xfff0c8, .4, { emissive: 0xffd890, emissiveIntensity: .25 }),
    lampShade: std(0xefe6d4, .8), lampBase: std(0x5b5f66, .5), frameBack: std(0x6b4a33, .8), sock: std(0xf0efe9, .9), tie: std(0x6a4a8a, .6),
    patch: new THREE.MeshStandardMaterial({ color: 0xc9bca6, roughness: 1, transparent: true, opacity: .22, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    wallPatch: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .07, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    hole: std(0x3a352f, 1),
  };
  const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  // world placement: plan x, plan y (north), height; yaw turns about the vertical
  const at = (o, x, y, z = 0, yaw = 0) => { o.position.set(x, z, -y); o.rotation.y = yaw; root.add(o); return o; };
  const box = (w, h, d, m, x = 0, y = h / 2, z = 0, parent) => { const q = sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)); q.position.set(x, y, z); parent.add(q); return q; };
  const soft = (w, h, d, r, m, x = 0, y = h / 2, z = 0, parent) => { const q = sh(new THREE.Mesh(softBox(THREE, w, h, d, r), m)); q.position.set(x, y, z); parent.add(q); return q; };

  // a moving box: taped shut, flaps open (with what's inside showing), or flaps half folded
  function mbox(w, h, d, kind = 'taped', fill = null, dark = false) {
    const g = new THREE.Group(), wall = .008, body = dark ? M.cardDark : M.card;
    if (kind === 'taped') {
      soft(w, h - .006, d, .006, body, 0, (h - .006) / 2, 0, g);
      box(w * .995, .006, d / 2 - .004, M.flap, 0, h - .004, d / 4, g); box(w * .995, .006, d / 2 - .004, M.flap, 0, h - .004, -d / 4, g);
      box(.05, .003, d + .004, M.tape, 0, h + .0005, 0, g); for (const s of [-1, 1]) box(.05, h * .28, .003, M.tape, 0, h * .86, s * (d / 2 + .0016), g);
      return g;
    }
    // open: four walls and a floor, flaps standing out at an angle
    box(w, wall, d, body, 0, wall / 2, 0, g);
    box(w, h, wall, body, 0, h / 2, d / 2 - wall / 2, g); box(w, h, wall, body, 0, h / 2, -d / 2 + wall / 2, g);
    box(wall, h, d - 2 * wall, body, w / 2 - wall / 2, h / 2, 0, g); box(wall, h, d - 2 * wall, body, -w / 2 + wall / 2, h / 2, 0, g);
    box(w - 2 * wall, .002, d - 2 * wall, M.inside, 0, wall + .001, 0, g);
    const tilt = kind === 'half' ? 1.15 : .55;
    for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(0, h, s * d / 2); f.rotation.x = s * tilt; g.add(f); box(w * .99, .006, d / 2, M.flap, 0, 0, s * d / 4, f); }
    for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(s * w / 2, h, 0); f.rotation.z = -s * (tilt + .25); g.add(f); box(w * .45, .006, d * .98, M.flap, s * w * .22, 0, 0, f); }
    if (fill) fill(g, w - 2 * wall, h, d - 2 * wall);
    return g;
  }
  // what shows in the open boxes
  const clothes = (g, w, h, d) => { const cols = [M.lav, M.navy, M.cream, M.rose, M.gray]; let k = 0;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const q = soft(w / 3 - .01, .07, d / 2 - .01, .03, cols[(k++) % cols.length], -w / 3 + i * w / 3, h - .05 + ((i + j) % 2) * .025, -d / 4 + j * d / 2, g); q.rotation.y = (i - j) * .08; } };
  const books = (g, w, h, d) => { const cols = [M.bookA, M.bookB, M.bookC, M.bookD]; let x = -w / 2 + .03;
    for (let i = 0; x < w / 2 - .04; i++) { const t = .025 + (i % 3) * .008, bh = h * (.75 + (i % 4) * .05); const q = box(t, bh, d * .62, cols[i % 4], x + t / 2, bh / 2 + .01, (i % 2) * .02, g); if (i % 5 === 4) q.rotation.z = .25; x += t + .003; }
    box(w * .7, .05, d * .55, M.bookB, 0, h - .03, 0, g).rotation.y = .3; };   // one lying flat on top
  const lights = (g, w, h, d) => { soft(w - .02, h - .12, d - .02, .04, M.cream, 0, (h - .12) / 2 + .01, 0, g);   // a folded blanket under a coil of string lights
    const coil = sh(new THREE.Mesh(new THREE.TorusGeometry(Math.min(w, d) * .3, .006, 6, 40), M.wire)); coil.rotation.x = Math.PI / 2; coil.position.set(0, h - .1, 0); g.add(coil);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = Math.min(w, d) * .3; const b = new THREE.Mesh(new THREE.SphereGeometry(.011, 8, 6), M.bulb); b.position.set(Math.cos(a) * r, h - .1, Math.sin(a) * r); g.add(b); } };
  const shoes = (g, w, h, d) => { for (let i = 0; i < 4; i++) { const q = soft(.09, .07, .24, .03, i % 2 ? M.gray : M.rose, -w / 3 + (i % 2) * w / 3 + (i > 1 ? .12 : 0), h - .09 + (i > 1 ? .05 : 0), (i > 1 ? .05 : -.06), g); q.rotation.y = .3 * (i - 1.5); } };
  const bins = (g, w, h, d) => { soft(w - .02, h * .7, d - .02, .03, M.bin, 0, h * .35 + .01, 0, g); soft(w * .5, .08, d * .6, .03, M.lav, w * .15, h * .7 + .04, 0, g); };

  // ---- along the south wall (the dresser's wall): two stacks, open boxes, hangers and the rolled rug ----
  at(mbox(.6, .46, .45, 'taped'), 3.55, -.28, 0, .05); at(mbox(.5, .36, .4, 'taped', null, true), 3.57, -.29, .463, -.18);
  at(mbox(.55, .48, .45, 'open', clothes), 4.25, -.3, 0, -.08);
  at(mbox(.42, .3, .34, 'half', books), 4.86, -.33, 0, .12);
  at(mbox(.38, .26, .3, 'taped', null, true), 4.86, -.33, .302, .4);
  { const g = new THREE.Group();   // flattened boxes not yet folded up, leaning on the wall
    for (let i = 0; i < 3; i++) { const f = new THREE.Group(); f.position.set(i * .05 - .05, 0, -i * .035); f.rotation.x = .13 + i * .035; /* tops rest on the wall */ g.add(f); box(.72 - i * .08, .9 - i * .1, .012, i % 2 ? M.cardDark : M.card, 0, (.9 - i * .1) / 2, 0, f); box(.05, .25, .002, M.tape, .1, .55 - i * .1, .007, f); }
    at(g, 5.5, -.44, 0, 0); }
  { const g = new THREE.Group(), L = 1.55, r = .11;   // her rug, rolled and tied, lying along the wall
    const roll = sh(new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 22, 1, true), M.rug)); roll.rotation.z = Math.PI / 2; roll.position.y = r; g.add(roll);
    for (const s of [-1, 1]) { const end = sh(new THREE.Mesh(new THREE.CircleGeometry(r, 22), M.rugBack)); end.position.set(s * L / 2, r, 0); end.rotation.y = s * Math.PI / 2; g.add(end); }
    for (const s of [-.3, .3]) { const t = sh(new THREE.Mesh(new THREE.TorusGeometry(r + .004, .006, 5, 22), M.tape)); t.position.set(s * L, r, 0); t.rotation.y = Math.PI / 2; g.add(t); }
    at(g, 6.72, -.43, 0, 0); }
  // ---- along the east wall (under the window): a stack, the bags, an open box with her string lights ----
  at(mbox(.5, .5, .5, 'taped'), 7.5, -.22, 0, .1); at(mbox(.44, .38, .44, 'taped', null, true), 7.48, -.2, .503, -.12); at(mbox(.32, .22, .3, 'taped'), 7.5, -.22, .886, .35);
  { const lumpy = seed => { const geo = new THREE.SphereGeometry(.24, 20, 14), p = geo.attributes.position, v = new THREE.Vector3();   // a full bag: lumpy where things push out, flat where it sits, gathered at the neck
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 23 + seed) * Math.sin(v.z * 19 - seed * 2) * Math.cos(v.y * 17 + seed * 3);
        v.multiplyScalar(1 + .09 * n); if (v.y < -.15) v.y = -.15 - (v.y + .15) * .15; if (v.y > .14) { const k = 1 - (v.y - .14) / .14 * .7; v.x *= k; v.z *= k; } p.setXYZ(i, v.x, v.y, v.z); }
      geo.computeVertexNormals(); return geo; };
    const bag = (m, s) => { const g = new THREE.Group(); const q = sh(new THREE.Mesh(lumpy(s * 7), m)); q.scale.set(1.05, .95 * s, .85); q.position.y = .15 * .95 * s; g.add(q);
      const knot = sh(new THREE.Mesh(new THREE.ConeGeometry(.05, .1, 10), m)); knot.position.y = .35 * s + .03; g.add(knot); return g; };
    at(bag(M.bag, 1), 7.52, .55, 0, .4); at(bag(M.bagWhite, .9), 7.42, 1.0, 0, -.6); at(bag(M.bag, .75), 7.58, 1.36, 0, 1.2); }
  at(mbox(.6, .44, .48, 'open', lights), 7.48, 2.38, 0, Math.PI / 2 + .06); at(mbox(.4, .3, .36, 'taped', null, true), 7.5, 2.96, 0, -.1);
  { const g = new THREE.Group();   // her lamp, unplugged, lying on its side
    const base = sh(new THREE.Mesh(new THREE.CylinderGeometry(.08, .09, .03, 18), M.lampBase)); g.add(base); const pole = sh(new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .4, 8), M.lampBase)); pole.position.y = .2; g.add(pole);
    const shade = sh(new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, .17, 20, 1, true), M.lampShade)); shade.position.y = .43; g.add(shade);
    g.rotation.z = Math.PI / 2; g.position.y = .13; const w = new THREE.Group(); w.add(g); at(w, 7.25, 3.15, 0, -.5); }
  // ---- along the north wall: her bare mattress where the bed was, more boxes, the cube shelf's gray bins ----
  { const g = new THREE.Group(), W = .99, Lm = 1.88, T = .2;
    // stood on its end and leaned on the wall, the way it waits for the truck
    const m = new THREE.Group(); m.rotation.x = .11; g.add(m); soft(W, Lm, T, .05, M.mattress, 0, Lm / 2, 0, m); for (const s of [-1, 1]) box(W - .06, .01, .006, M.seam, 0, Lm - .02, s * .065, m);
    at(g, 5.05, 3.44 - T / 2 - .02 - Math.sin(.11) * Lm, 0, 0); }
  at(mbox(.62, .5, .5, 'taped'), 5.95, 3.12, 0, -.06); at(mbox(.5, .42, .44, 'taped', null, true), 5.97, 3.13, .503, .14); at(mbox(.36, .26, .32, 'taped'), 5.93, 3.12, .926, -.3);
  at(mbox(.5, .4, .42, 'open', clothes), 5.9, 2.52, 0, .25);
  at(mbox(.55, .6, .5, 'taped'), 6.62, 3.12, 0, .04); at(mbox(.5, .36, .42, 'half', shoes), 6.74, 2.42, 0, -.22);
  { const bn = (x, y, z, yaw) => at(mbox(.3, .28, .3, 'open', bins), x, y, z, yaw); bn(4.5, 2.34, 0, .2); bn(4.48, 2.36, .282, -.15); bn(4.85, 2.25, 0, -.4); }
  // ---- a few small things left behind on the carpet ----
  { const t = sh(new THREE.Mesh(new THREE.TorusGeometry(.016, .005, 6, 16), M.tie)); t.rotation.x = Math.PI / 2; t.position.y = .005; const g = new THREE.Group(); g.add(t); at(g, 4.95, .7, 0, 0); }
  { const g = new THREE.Group(); box(.3, .015, .24, M.frameBack, 0, .008, 0, g); at(g, 3.62, .12, 0, .5); }   // a picture frame, face down
  { const g = new THREE.Group(); const roll = sh(new THREE.Mesh(new THREE.TorusGeometry(.04, .02, 8, 18), M.tape)); roll.rotation.x = Math.PI / 2; roll.position.y = .02; g.add(roll); at(g, 4.62, .02, 0, 0); }
  // ---- where her things stood: lighter carpet and lighter paint ----
  const patch = (x, y, w, d) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M.patch); q.rotation.x = -Math.PI / 2; q.position.set(x, .003, -y); q.renderOrder = 1; root.add(q); };
  patch(5.21, -.32, 1.7, .46); patch(4.74, 2.77, .36, 1.28);   // the dresser and the cube shelf
  const wallPatch = (x, z, w, h) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.wallPatch); q.position.set(x, z, .579 - .002); q.rotation.y = Math.PI; q.renderOrder = 1; root.add(q); };
  wallPatch(5.21, 1.54, 1.1, .6);   // the TV
  for (const [x, z] of [[4.86, 1.83], [5.56, 1.83], [3.95, 1.6], [6.6, 1.72]]) { const h = new THREE.Mesh(new THREE.CircleGeometry(.004, 6), M.hole); h.position.set(x, z, .579 - .003); h.rotation.y = Math.PI; root.add(h); }   // nail holes
  // the room is dark at night with the big light off: a faint cold light from the window lets the boxes read
  const moon = new THREE.PointLight(0xa9bce8, .55, 5.2, 1.6); moon.position.set(7.2, 1.8, -1.4); root.add(moon);
  return root;
}
