// Things that belong to scenes rather than to the house: her car, the Christmas tree, a wrapped
// present, what's in her closet, and the small staged places for college. Positions in meters (x east, y north).
import { P3 } from './house3d.js';
import { buildDorm } from './dorm3d.js';

const std = (THREE, c, r = .7, m = 0, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });
const shade = m => { m.castShadow = true; m.receiveShadow = true; return m; };
function box(THREE, parent, w, h, d, mat, x, y, z) { const b = shade(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); b.position.set(x, y, z); parent.add(b); return b; }

// a plain small hatchback, nose along +x. Color not described yet, so a soft silver-blue.
// cars in our own simple style, nose along +x. style: 'hatch' (plain parked car), 'rx' (Madison's first car: a small
// early-2000s crossover, champagne gold, rounded, sloping rear hatch that opens, roof rails, silver wheels),
// 'jeep' (her later car: navy, boxy, upright front, dark roof rails, bigger wheels). No badges, names or real grilles.
export function car(THREE, at, color = 0x9fb0c2, style = 'hatch') {
  const g = new THREE.Group(), metal = style === 'rx' ? .3 : .2;   // no reflections to show, so keep metalness low or the paint goes dark
  const paint = std(THREE, color, style === 'rx' ? .32 : .28, metal), glass = std(THREE, 0x2a3a4e, .12, .35, { emissive: 0x30445e, emissiveIntensity: .35 }), tire = std(THREE, 0x161618, .9), rim = std(THREE, style === 'jeep' ? 0x8d9298 : 0xc4c8cc, .3, .8), trim = std(THREE, 0x222428, .55);
  const W = style === 'hatch' ? 1.76 : 1.84, side = (pts, depth, mat, bevel = .05) => {
    const sh = new THREE.Shape(); pts.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 6 });
    geo.translate(0, 0, -(depth - bevel * 2) / 2); const m = shade(new THREE.Mesh(geo, mat)); g.add(m); return m;
  };
  const arches = (fx, rx, r, lo) => [[fx + r + .05, lo], [fx + r, lo + .18], [fx + r * .4, lo + r * .9], [fx - r * .4, lo + r * .9], [fx - r, lo + .18], [fx - r - .05, lo]];
  let body, glassPts, wheels, wr, rear, roofY, lightY;
  if (style === 'rx') {
    wr = .36; wheels = [1.4, -1.38]; rear = -2.26; roofY = 1.66; lightY = .98;
    body = [[-2.2, .4], [-2.28, .86], [-2.16, 1.32], [-1.78, 1.62], [.5, 1.68], [1.2, 1.16], [2.06, 1.0], [2.3, .76], [2.26, .4], ...arches(1.4, 0, .42, .4), ...arches(-1.38, 0, .42, .4)];
    glassPts = [[-2.02, 1.2], [-1.7, 1.56], [.46, 1.6], [1.12, 1.17]];
  } else if (style === 'jeep') {
    wr = .42; wheels = [1.48, -1.42]; rear = -2.33; roofY = 1.84; lightY = 1.02;   // boxy: an upright windshield, a long flat hood, a flat face, big wheels
    body = [[-2.3, .5], [-2.34, 1.02], [-2.3, 1.74], [-2.02, 1.83], [.98, 1.85], [1.2, 1.26], [2.3, 1.2], [2.42, 1.12], [2.44, .5], ...arches(1.48, 0, .48, .5), ...arches(-1.42, 0, .48, .5)];
    glassPts = [[-2.2, 1.28], [-2.02, 1.76], [.96, 1.78], [1.16, 1.27]];
  } else {
    wr = .33; wheels = [1.33, -1.25]; rear = -2.17; roofY = 1.46; lightY = .86;
    body = [[-2.12, .34], [-2.18, .74], [-2.0, .98], [-1.62, 1.04], [-1.2, 1.42], [.3, 1.46], [1.05, 1.02], [1.95, .9], [2.18, .7], [2.14, .34], [1.55, .3], [1.5, .48], [1.15, .62], [.8, .48], [.75, .3], [-.85, .3], [-.9, .48], [-1.25, .62], [-1.6, .48], [-1.65, .3]];
    glassPts = [[-1.55, 1.06], [-1.17, 1.38], [.27, 1.41], [.98, 1.04]];
  }
  // a strip that follows the car's outline between two heights, from d0 to d1 outside the paint
  const line = (pts, d) => pts.map((p, i) => { const n = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, u = i ? n(pts[i - 1], p) : n(p, pts[i + 1]), v = i < pts.length - 1 ? n(p, pts[i + 1]) : u, k = d / (1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]; });
  const clip = (pts, y0, y1) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], at = y => { const k = Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1]))); return [a[0] + (b[0] - a[0]) * k, y]; }, lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]); if (hi <= y0 || lo >= y1) continue; const c = [at(Math.max(lo, y0)), at(Math.min(hi, y1))]; if (b[1] < a[1]) c.reverse(); if (!out.length) out.push(c[0]); out.push(c[1]); } return out; };
  const strip = (parent, pts, y0, y1, d0, d1, w, mat, z = 0, off = [0, 0]) => { const c = clip(pts, y0, y1), sh = new THREE.Shape([...line(c, d0), ...line(c, d1).reverse()].map(p => new THREE.Vector2(p[0] - off[0], p[1] - off[1]))), geo = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); geo.translate(0, 0, z - w / 2); const m = shade(new THREE.Mesh(geo, mat)); parent.add(m); return m; };
  const back = body.slice(0, 4), roofEnd = back[3], fi = style === 'hatch' ? 5 : 4, shield = [body[fi], body[fi + 1]];
  if (style === 'hatch') { side(body, W, paint); side(glassPts, W + .03, glass, .01); }
  else {   // the two sides, and between them a middle with a real load space behind the hatch
    const slab = (pts, z0, z1, mat, bt, bs) => { const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: z1 - z0 - bt * 2, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: 3 }); geo.translate(0, 0, z0 + bt); const m = shade(new THREE.Mesh(geo, mat)); g.add(m); return m; };
    for (const k of [1, -1]) { const zz = (a, b) => k > 0 ? [a, b] : [-b, -a]; slab(body, ...zz(W / 2 - .12, W / 2), paint, .05, .05); slab(glassPts, ...zz(W / 2 - .06, W / 2 + .015), glass, .01, .01); }
    const fl = .6, top = roofY - .14, inX = -1.2, yy = clip(back, fl, top), front = body.slice(4, body.findIndex((p, i) => i > 4 && p[1] < (style === 'jeep' ? .55 : .5)) + 1);   // the Jeep's sill sits at .5: without the slack its hood got no middle
    slab([back[0], yy[0], [inX, fl], [inX, top], yy[yy.length - 1], roofEnd, ...front], -W / 2 + .06, W / 2 - .06, paint, .001, .05);
    const lin = new THREE.ExtrudeGeometry(new THREE.Shape([...clip(back, fl + .055, top - .055), [inX - .055, top - .055], [inX - .055, fl + .055]].map(p => new THREE.Vector2(...p))), { depth: W - .25, bevelEnabled: false }); lin.translate(0, 0, -(W - .25) / 2);
    g.add(new THREE.Mesh(lin, std(THREE, 0x3a3a40, .95, 0, { side: THREE.BackSide })));
    {   // what a trunk looks like inside: gray carpet, side trim with a little light, the back seats, a grocery bag
      const rx = Math.min(...clip(back, fl, fl + .3).map(p => p[0])) + .1, L = inX - .06 - rx, cx = rx + L / 2, iw = W - .34;
      const lit = c => ({ emissive: c, emissiveIntensity: 1 }), carpet = std(THREE, 0x55555c, 1, 0, lit(0x222226)), trimIn = std(THREE, 0x3a3a40, .9, 0, lit(0x1c1c20)), seat = std(THREE, 0x5a5550, .95, 0, lit(0x2a2724));   // a little self-light: the inside sits in the car's own shadow
      box(THREE, g, L, .03, iw, carpet, cx, fl + .07, 0);
      g.userData.trunkFloor = fl + .085; g.userData.trunkRear = rx;   // where things set in the trunk rest
      for (const k of [1, -1]) { box(THREE, g, L, .34, .05, trimIn, cx, fl + .25, k * (iw / 2 + .01)); box(THREE, g, .06, .03, .06, std(THREE, 0xfff2d0, .4, 0, { emissive: 0xfff2d0, emissiveIntensity: .5 }), rx + .25, top - .12, k * (iw / 2 - .03)); }
      box(THREE, g, .1, top - fl - .2, iw * .49, seat, inX - .1, (fl + top) / 2, iw * .255); box(THREE, g, .1, top - fl - .2, iw * .49, seat, inX - .1, (fl + top) / 2, -iw * .255);
      for (const z of [iw * .3, -iw * .3]) box(THREE, g, .08, .14, .22, seat, inX - .1, top - .02, z);   // headrests
      const bag = box(THREE, g, .2, .26, .3, std(THREE, 0xd8c7a6, 1), inX - .3, fl + .22, iw * .3); bag.rotation.y = .3;
    }
  }
  strip(g, shield.slice().reverse().map(p => p), Math.min(shield[0][1], shield[1][1]) + .05, Math.max(shield[0][1], shield[1][1]) - .06, -.06, -.052, W - .3, glass);   // the windshield
  if (style === 'hatch') strip(g, body.slice(3, 5), body[3][1] + .05, body[4][1] - .05, .04, .09, W - .34, glass);
  box(THREE, g, .04, .36, .05, trim, -.42, roofY - .44, W / 2 + .01); box(THREE, g, .04, .36, .05, trim, -.42, roofY - .44, -W / 2 - .01);
  if (style !== 'hatch') for (const z of [W / 2 - .12, -W / 2 + .12]) box(THREE, g, 2.0, .04, .05, style === 'jeep' ? trim : std(THREE, 0xb8bcc2, .3, .8), -.55, roofY + .04, z);   // roof rails
  for (const x of wheels) for (const sz of [1, -1]) {
    const t = shade(new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, .24, 24), tire)); t.rotation.x = Math.PI / 2; t.position.set(x, wr, sz * (W / 2 - .1)); g.add(t);
    const r = shade(new THREE.Mesh(new THREE.CylinderGeometry(wr * .62, wr * .62, .245, 16), rim)); r.rotation.x = Math.PI / 2; r.position.copy(t.position); g.add(r);
  }
  const front = body.reduce((a, p) => Math.max(a, p[0]), -9);
  const lamp = std(THREE, 0x8c1a18, .35, 0, { emissive: 0xc02018, emissiveIntensity: .16 });
  for (const z of [.62, -.62]) {
    if (style !== 'jeep') box(THREE, g, .05, .1, .28, std(THREE, 0xfff6d8, .3, 0, { emissive: 0xfff2c8, emissiveIntensity: .3 }), front + .03, lightY - .2, z);   // the Jeep has its own round lamps
    if (style === 'hatch') strip(g, back, lightY - .19, lightY - .05, .04, .07, .24, lamp, z);
    box(THREE, g, .14, .09, .1, paint, style === 'jeep' ? .9 : .95, roofY - .55, z > 0 ? W / 2 + .06 : -W / 2 - .06);
  }
  box(THREE, g, .06, .12, W - .1, trim, front + .03, .5, 0); box(THREE, g, .1, .12, W - .1, trim, body[0][0] - (style === 'hatch' ? .04 : .06), .5, 0);
  if (style !== 'hatch') {   // the rear hatch: hinged at the roof, opens upward; a dark load space behind it
    const hinge = new THREE.Group(), h0 = line([back[2], roofEnd], .075)[1]; hinge.position.set(h0[0], h0[1], 0); g.add(hinge); box(THREE, g, .06, .04, W - .2, paint, h0[0] + .012, h0[1] - .012, 0);
    const y0 = .6, gb = back[2][1] - (style === 'rx' ? .1 : .42);
    strip(hinge, back, y0, roofEnd[1], .062, .1, W - .16, paint, 0, h0);
    strip(hinge, back, gb, style === 'rx' ? roofEnd[1] - .07 : back[2][1] - .06, .09, .106, W - .46, glass, 0, h0);
    strip(hinge, back, .68, .8, .09, .11, .46, std(THREE, 0xe9e6dc, .6), 0, h0);   // a blank plate
    for (const z of [.7, -.7]) strip(hinge, back, lightY - .12, lightY + .08, .09, .118, .2, lamp, z, h0);
    {   // its underside: a gray inner frame with the back window set into it, the way a lifted hatch looks from below
      const inner = std(THREE, 0x46464c, .9, 0, { emissive: 0x18181b, emissiveIntensity: 1 }), w0 = style === 'rx' ? roofEnd[1] - .07 : back[2][1] - .06;
      strip(hinge, back, y0 + .04, roofEnd[1] - .03, .03, .062, W - .2, inner, 0, h0);
      strip(hinge, back, gb + .04, w0 - .03, .022, .03, W - .56, glass, 0, h0);
      strip(hinge, back, .74, .8, .012, .03, .22, std(THREE, 0x222226, .6), 0, h0);   // the pull handle
      strip(hinge, back, w0 - .05, w0 + .01, .106, .13, .5, std(THREE, 0x8e1f22, .4, 0, { emissive: 0x5a0e10, emissiveIntensity: .6 }), 0, h0);   // a thin brake light along the top of the window
      const wiper = strip(hinge, back, gb + .06, gb + .09, .106, .12, .7, std(THREE, 0x161618, .6), -.12, h0); wiper.rotation.x = 0;   // the rear wiper, parked low
    }
    g.userData.hatch = hinge; g.userData.hatchOpen = 0;
  } else strip(g, back, .5, .64, .04, .07, .46, std(THREE, 0xe9e6dc, .6));
  if (style === 'jeep') {   // round headlamps, black flares over the wheels, a spare on the back; a plain grille, no badge
    const flare = std(THREE, 0x1c1d20, .8), lens = std(THREE, 0xfff6d8, .25, 0, { emissive: 0xfff0c0, emissiveIntensity: .9 }), ring = std(THREE, 0x2a2b2e, .5, .4);
    for (const z of [.64, -.64]) { const r = shade(new THREE.Mesh(new THREE.CylinderGeometry(.115, .115, .05, 20), ring)); r.rotation.z = Math.PI / 2; r.position.set(front + .02, lightY - .12, z); g.add(r); const l = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .052, 20), lens); l.rotation.z = Math.PI / 2; l.position.set(front + .03, lightY - .12, z); g.add(l); }
    box(THREE, g, .06, lightY - .5, W - .2, paint, front - .01, (lightY + .5) / 2 - .02, 0);   // a solid front face between the fenders
    for (let i = 0; i < 9; i++) box(THREE, g, .03, .2, .045, std(THREE, 0x151517, .7), front + .03, lightY - .14, (i - 4) * .066);   // nine plain upright slots, no badge
    box(THREE, g, .12, .14, W - .02, std(THREE, 0x1c1d20, .8), front + .05, .42, 0);   // a heavy black bumper
    box(THREE, g, .08, .22, W - .5, std(THREE, 0x2a2b2e, .85), front - .08, .24, 0);   // and a skid plate under it, so the far wheels don't show through
    for (const x of wheels) for (const sz of [1, -1]) { const f = shade(new THREE.Mesh(new THREE.TorusGeometry(wr + .06, .055, 6, 18, Math.PI), flare)); f.position.set(x, wr, sz * (W / 2 + .03)); f.scale.z = 1.6; g.add(f); }
    const sp = shade(new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, .22, 22), tire)); sp.rotation.z = Math.PI / 2; sp.position.set(rear - .14, 1.02, 0); g.add(sp);
    const sr = shade(new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .225, 14), rim)); sr.rotation.z = Math.PI / 2; sr.position.copy(sp.position); g.add(sr);
  }
  const [x, , z] = P3(at[0], at[1]); g.position.set(x, 0, z);
  return g;
}

// the Christmas tree: stacked cones, small warm and colored bulbs, a star
export function christmasTree(THREE, at, h = 2.1) {
  const g = new THREE.Group(), green = std(THREE, 0x2f5a3c, .9), trunk = std(THREE, 0x5a3f2c, .9);
  const t = shade(new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, .3, 10), trunk)); t.position.y = .15; g.add(t);
  const skirt = shade(new THREE.Mesh(new THREE.CylinderGeometry(.55, .6, .03, 28), std(THREE, 0x8c2f36, .9))); skirt.position.y = .015; g.add(skirt);
  const tiers = 5; g.userData.bulbs = [];
  for (let i = 0; i < tiers; i++) {
    const r = .62 * (1 - i / tiers) + .1, y0 = .28 + i * (h - .4) / tiers, ch = (h - .2) / tiers * 1.5;
    // each tier: a cone with a ragged, branchy edge, and a darker inner cone so it reads as full
    const cg = new THREE.ConeGeometry(r, ch, 28, 3); const p = cg.attributes.position;
    for (let q = 0; q < p.count; q++) { const vx = p.getX(q), vz = p.getZ(q), vy = p.getY(q), ang = Math.atan2(vz, vx), rr = Math.hypot(vx, vz); if (rr > .01) { const k2 = 1 + .12 * Math.sin(ang * 9 + i * 2) * (vy < 0 ? 1 : .4); p.setX(q, vx * k2); p.setZ(q, vz * k2); if (vy < -ch * .45) p.setY(q, vy - .04 * Math.abs(Math.sin(ang * 9 + i))); } }
    cg.computeVertexNormals(); const c = shade(new THREE.Mesh(cg, green)); c.position.y = y0 + ch / 2; c.rotation.y = i * .7; g.add(c);
    const inner = shade(new THREE.Mesh(new THREE.ConeGeometry(r * .8, ch * .95, 16), std(THREE, 0x1f3f2a, .95))); inner.position.y = y0 + ch / 2 - .02; g.add(inner);
    for (let k = 0; k < 6 - Math.floor(i / 2); k++) { const a2 = k * 2.1 + i * .9, oc = [0x9a2a30, 0xc9a04a, 0x2f4f8a, 0xe8e0d0][(k + i) % 4]; const o = shade(new THREE.Mesh(new THREE.SphereGeometry(.035, 12, 8), new THREE.MeshStandardMaterial({ color: oc, roughness: .2, metalness: .6 }))); o.position.set(Math.cos(a2) * r * .78, y0 + ch * .18, Math.sin(a2) * r * .78); g.add(o); }
    const n = 9 - i;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 + i, col = [0xffd38a, 0xff8a7a, 0x9fd0ff, 0xffe9a8, 0xb8ffb0][(k + i) % 5];
      const b = new THREE.Mesh(new THREE.SphereGeometry(.022, 8, 6), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.6 }));
      b.position.set(Math.cos(a) * r * .72, y0 + ch * .25, Math.sin(a) * r * .72); g.add(b); g.userData.bulbs.push(b);
    }
  }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(.08), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffd37a, emissiveIntensity: 1.4 }));
  star.position.y = h + .02; g.add(star);
  const glow = new THREE.PointLight(0xffc98a, 2.2, 5, 1.6); glow.position.y = h * .55; g.add(glow);
  const [x, , z] = P3(at[0], at[1]); g.position.set(x, 0, z);
  return g;
}

// a small wrapped present
export function present(THREE, at, color = 0x7a2f3e) {
  const g = new THREE.Group(), paper = std(THREE, color, .55), ribbon = std(THREE, 0xe8cf8a, .35, .4);
  box(THREE, g, .16, .1, .16, paper, 0, .05, 0);
  box(THREE, g, .17, .105, .025, ribbon, 0, .052, 0); box(THREE, g, .025, .105, .17, ribbon, 0, .052, 0);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(.025, .008, 6, 14), ribbon); bow.position.y = .11; bow.rotation.x = Math.PI / 2 - .4; g.add(bow);
  const [x, , z] = P3(at[0], at[1]); g.position.set(x, 0, z);
  return g;
}

// what's in her closet years later: hanging clothes, a see-through plastic drawer unit that's full,
// and on top of it the dish with her ring and her graduation cap
export function closetThings(THREE, makeDish, makeCap) {
  const g = new THREE.Group(), rail = std(THREE, 0xb9bcc0, .3, .8);
  const [x0, , z0] = P3(0.86, -0.68);
  g.position.set(x0, 0, z0);
  const r = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1.3, 8), rail); r.rotation.z = Math.PI / 2; r.position.set(0, 1.7, 0); g.add(r);
  const cols = [0xc7a2ae, 0x6f7f99, 0xe8e2d6, 0x9fb5a6, 0x3e4658, 0xd8b7a0, 0xb8a4c9];
  // clothes hang over the half without drawers, so what sits on the drawers stays in view
  for (let i = 0; i < 6; i++) { const c = box(THREE, g, .05, .55 + (i % 3) * .1, .42, std(THREE, cols[i % cols.length], .95), .06 + i * .1, 1.38 - (i % 3) * .05, 0); c.rotation.y = (i % 2 ? .08 : -.06); }
  // plastic drawers, half the closet wide, full of soft color behind frosted plastic
  const W = .62, Hd = .92, D = .42, dx = -.33, plastic = new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: .35, transparent: true, opacity: .45, depthWrite: false });
  const frame = box(THREE, g, W, Hd, D, plastic, dx, Hd / 2, .02); frame.castShadow = false;
  for (let k = 0; k < 3; k++) {
    const y = .08 + k * (Hd - .1) / 3;
    box(THREE, g, W - .02, .01, D - .02, std(THREE, 0xdfe5ea, .5), dx, y + (Hd - .1) / 3 - .02, .02);
    for (let i = 0; i < 4; i++) { const blob = box(THREE, g, .12 + (i % 2) * .05, .1 + (k % 2) * .04, .22, std(THREE, cols[(i + k * 2) % cols.length], .95), dx - W / 2 + .1 + i * .15, y + .07, .02); blob.castShadow = false; }
  }
  const top = Hd + .005;
  const dish = makeDish(); dish.group.position.set(dx - .16, top, .08); g.add(dish.group);
  const cap = makeCap(); cap.group.position.set(dx + .12, top, 0); cap.group.rotation.y = -.5; g.add(cap.group);
  return { group: g, dish, cap };
}

// staged places for college: a dark room with a laptop, a table for two, and her front door
export function stage(THREE, name) {
  const scene = new THREE.Scene(), H = { scene, doors: {}, objs: {}, screens: [], lamps: [], nightOnly: [], stage: name };
  scene.background = new THREE.Color(0x05070f); scene.fog = new THREE.Fog(0x05070f, 3, 9);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 48), std(THREE, 0x1c1f2a, .95)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  scene.add(new THREE.HemisphereLight(0x46507a, 0x14121a, .35));
  if (name === 'dorm') {
    buildDorm(THREE, scene, H, car);   // his dorm room, in dorm3d.js
  } else if (name === 'food') {
    const t = new THREE.Group(); scene.add(t);
    box(THREE, t, .8, .04, .8, std(THREE, 0x7a5636, .6), 0, .74, 0);
    box(THREE, t, .12, .72, .12, std(THREE, 0x3a2a20, .6), 0, .36, 0);
    H.foodTable = t;   // the food and what's on the table come from index.html (foods3d.js)
    { const c = std(THREE, 0x4a3426, .7), z0 = -.66; box(THREE, scene, .42, .04, .42, c, 0, .44, z0); box(THREE, scene, .42, .46, .035, c, 0, .72, z0 - .2); for (const x of [-.18, .18]) for (const z of [-.18, .18]) box(THREE, scene, .035, .43, .035, c, x, .215, z0 + z); }   // her chair
    const pend = new THREE.PointLight(0xffc98a, 3, 4, 1.5); pend.position.set(0, 1.8, 0); pend.castShadow = true; scene.add(pend);
    const shade2 = new THREE.Mesh(new THREE.ConeGeometry(.18, .16, 20, 1, true), std(THREE, 0xefe6cf, .8, 0, { side: THREE.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: .4 })); shade2.position.set(0, 1.86, 0); scene.add(shade2);
    H.cam = { x: 0, y: 1.22, z: .78, yaw: 0, pitch: -.3 };
    H.seat = { at: [0, -.62], y: .46 };                  // where she sits, across the table (stage coords: x, z)
  } else if (name === 'flashback') {
    // the old house, only the TV's glow: no layout shown
    scene.fog = new THREE.Fog(0x05070f, 2, 6);
    const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .65), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveIntensity: 1.2 }));
    tv.position.set(0, 1.0, -2.2); scene.add(tv); H.tv = tv;
    box(THREE, scene, 1.2, .08, .35, std(THREE, 0x1a1a1c, .6), 0, .62, -2.15);
    const glow = new THREE.PointLight(0x9cc4ff, 3.2, 6, 1.4); glow.position.set(0, 1.0, -1.7); scene.add(glow); H.glow = glow;
    const couch = new THREE.Group(); scene.add(couch); couch.position.set(0, 0, .1);
    const cm = std(THREE, 0x3b3f52, .95);
    box(THREE, couch, 2.0, .42, .85, cm, 0, .21, 0); box(THREE, couch, 2.0, .5, .2, cm, 0, .62, .38);
    H.cam = { x: 0, y: 1.12, z: 1.25, yaw: 0, pitch: -.12 };
  } else if (name === 'herdoor') {
    const wall = new THREE.Group(); scene.add(wall); wall.position.set(0, 0, -1.6);
    const wm = std(THREE, 0x2a2c38, .95);
    box(THREE, wall, 1.6, 2.6, .12, wm, -1.25, 1.3, 0); box(THREE, wall, 1.6, 2.6, .12, wm, 1.25, 1.3, 0); box(THREE, wall, .9, .55, .12, wm, 0, 2.33, 0);
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(.9, 2.05), new THREE.MeshBasicMaterial({ color: 0xffc98a })); inside.position.set(0, 1.03, -.08); wall.add(inside);
    const pivot = new THREE.Group(); pivot.position.set(-.45, 0, .02); wall.add(pivot);
    box(THREE, pivot, .9, 2.03, .04, std(THREE, 0x3c4152, .6), .45, 1.02, 0);
    const warm = new THREE.PointLight(0xffc98a, 0, 6, 1.4); warm.position.set(0, 1.2, -1.2); scene.add(warm);
    H.herDoor = { pivot, warm, inside };
    H.cam = { x: 0, y: 1.72, z: 1.3, yaw: 0, pitch: -.04 };
  }
  return H;
}

// Dax's toy trike: the low red plastic kind, one big front wheel with pedals and two small back ones; no name or logo on it
export function trike(THREE, at, turn = 0) {
  const g = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: 0xc8202a, roughness: .45 }), dark = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: .7 }), white = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: .5 });
  const wheel = (r, w, x, y, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18), dark); m.rotation.z = Math.PI / 2; m.position.set(x, y, z); g.add(m); const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * .45, r * .45, w * 1.05, 14), white); hub.rotation.z = Math.PI / 2; hub.position.set(x, y, z); g.add(hub); };
  wheel(.13, .05, 0, .13, .28); wheel(.075, .04, -.16, .075, -.12); wheel(.075, .04, .16, .075, -.12);
  const axle = new THREE.Mesh(new THREE.BoxGeometry(.34, .035, .05), red); axle.position.set(0, .085, -.12); g.add(axle);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.055, .32, 6, 12), red); body.rotation.x = Math.PI / 2 - .35; body.position.set(0, .18, .08); g.add(body);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(.15, .05, .17), red); seat.position.set(0, .25, -.06); seat.rotation.x = -.08; g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(.15, .1, .03), red); back.position.set(0, .3, -.15); g.add(back);
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .26, 10), red); fork.position.set(0, .3, .28); g.add(fork);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .3, 10), red); bar.rotation.z = Math.PI / 2; bar.position.set(0, .43, .26); g.add(bar);
  for (const s of [-1, 1]) { const grip = new THREE.Mesh(new THREE.CylinderGeometry(.024, .024, .06, 10), white); grip.rotation.z = Math.PI / 2; grip.position.set(s * .16, .43, .26); g.add(grip);
    const ped = new THREE.Mesh(new THREE.BoxGeometry(.05, .015, .035), dark); ped.position.set(s * .07, .13 + s * .05, .28 + s * .03); g.add(ped); }
  g.traverse(o => o.isMesh && (o.castShadow = true, o.receiveShadow = true));
  const [x, y] = at; g.position.set(x, 0, -y); g.rotation.y = turn; return g;
}
