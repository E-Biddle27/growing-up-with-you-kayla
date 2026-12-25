// Things that were only a shape or two and are now the real thing. THREE is passed in, like in the other files.
const mk = (THREE, c, r = .6, m = 0, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...x });

// a black fat-tire bike, front toward +z, tires on y = 0, leaning toward +x by `lean`, front wheel turned by `steer` (minus is toward -x). No brand.
// Its size: wheels .75 across, 1.86 long, bars 1.13 high.
// many copies of one shape as a single mesh (the house joins still things together, which loses instanced copies)
const many = (THREE, geo, list, mat) => { const p = geo.index ? geo.toNonIndexed() : geo, a = p.attributes.position, n = p.attributes.normal, P = [], N = [], v = new THREE.Vector3(), q = new THREE.Matrix3(); for (const m of list) { q.getNormalMatrix(m); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(q).normalize(); N.push(v.x, v.y, v.z); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; };

export function bike(THREE, { lean = .24, steer = -.36 } = {}) {
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g); g.rotation.z = -lean;
  const paint = mk(THREE, 0x3a3d43, .4, .25), rubber = mk(THREE, 0x29292b, .95), rim = mk(THREE, 0x4a4d53, .5, .3), silver = mk(THREE, 0xa9adb3, .35, .5), black = mk(THREE, 0x141416, .75), red = mk(THREE, 0x8c1a18, .4, 0, { emissive: 0x5a0c08, emissiveIntensity: .3 });
  const V = (x, y, z) => new THREE.Vector3(x, y, z), put = (geo, mat, p) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
  const rod = (a, b, r, mat = paint, p = g, r2 = r, seg = 10) => { const d = b.clone().sub(a), m = put(new THREE.CylinderGeometry(r2, r, d.length(), seg), mat, p); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
  const tube = (pts, r, mat, p = g, n = 20) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 7), mat, p);
  const R = .32, T = .053, Y = R + T;   // tire: ring and thickness
  const wheel = (p, hub) => {   // turns about x
    const w = new THREE.Group(); w.position.copy(hub); p.add(w); const ring = (r, t, mat, s = 12, k = 40) => { const m = put(new THREE.TorusGeometry(r, t, s, k), mat, w); m.rotation.y = Math.PI / 2; return m; };
    ring(R, T - .004, rubber); ring(R - .052, .013, rim, 8, 36); { const r = put(new THREE.CylinderGeometry(R - .045, R - .045, .062, 36, 1, true), rim, w); r.rotation.z = Math.PI / 2; }
    const kn = new THREE.BoxGeometry(.03, .012, .024), N = 30, knobs = [], o = new THREE.Object3D();   // chunky tread, in rows across the tire
    for (let k = 0; k < N; k++) for (const [u, sh] of [[-.62, 0], [-.2, .5], [.2, 0], [.62, .5]]) { const a = (k + sh) / N * Math.PI * 2, rr = R + (T - .001) * Math.cos(u); o.position.set((T - .001) * Math.sin(u), rr * Math.cos(a), rr * Math.sin(a)); o.rotation.set(a, 0, 0); o.rotateZ(-u); o.updateMatrix(); knobs.push(o.matrix.clone()); } w.add(many(THREE, kn, knobs, rubber));
    const h = put(new THREE.CylinderGeometry(.022, .022, .11, 12), silver, w); h.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const f = put(new THREE.CylinderGeometry(.034, .034, .006, 16), silver, w); f.rotation.z = Math.PI / 2; f.position.x = s * .04; }
    const sp = [], up = V(0, 1, 0);
    for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2, b = a + (k % 4 < 2 ? .5 : -.5), s = k % 2 ? 1 : -1, p0 = V(s * .04, .032 * Math.cos(b), .032 * Math.sin(b)), p1 = V(s * .008, (R - .05) * Math.cos(a), (R - .05) * Math.sin(a)), d = p1.clone().sub(p0); o.position.copy(p0).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(up, d.clone().normalize()); o.scale.set(1, d.length(), 1); o.updateMatrix(); sp.push(o.matrix.clone()); } o.scale.set(1, 1, 1); w.add(many(THREE, new THREE.CylinderGeometry(.0017, .0017, 1, 4, 1, true), sp, silver));
    const disc = put(new THREE.RingGeometry(.05, .082, 28), mk(THREE, 0xb9bdc2, .35, .5, { side: THREE.DoubleSide }), w); disc.rotation.y = Math.PI / 2; disc.position.x = .058; return w;
  };
  const rear = V(0, Y, -.555), bb = V(0, .315, -.12), seatTop = V(0, .70, -.262), headLo = V(0, .755, .402), headHi = V(0, .895, .356), front = V(0, Y, .56);
  wheel(g, rear);
  // frame
  rod(bb, seatTop, .02); rod(V(0, .665, -.249), V(0, .868, .362), .021); rod(V(0, .33, -.105), V(0, .79, .384), .028); rod(headLo, headHi, .027);
  { const b = put(new THREE.CylinderGeometry(.03, .03, .1, 14), paint, g); b.rotation.z = Math.PI / 2; b.position.copy(bb); }
  for (const s of [-1, 1]) { tube([V(s * .03, .32, -.14), V(s * .078, .335, -.24), V(s * .083, Y, -.555)], .0125, paint, g, 10); tube([V(s * .02, .672, -.258), V(s * .075, .62, -.32), V(s * .083, Y, -.555)], .0105, paint, g, 10); const e = put(new THREE.CylinderGeometry(.018, .018, .012, 10), silver, g); e.rotation.z = Math.PI / 2; e.position.set(s * .092, Y, -.555); }
  rod(V(-.07, .632, -.31), V(.07, .632, -.31), .009);
  // seat
  rod(seatTop, V(0, .895, -.333), .0145, silver); { const c = put(new THREE.CylinderGeometry(.027, .027, .025, 12), black, g); c.position.copy(seatTop); c.rotation.x = -.35; }
  { const sh = new THREE.Shape(); sh.moveTo(0, .15); sh.bezierCurveTo(.03, .15, .03, .02, .045, -.02); sh.bezierCurveTo(.06, -.06, .1, -.08, .09, -.12); sh.bezierCurveTo(.08, -.155, .03, -.14, 0, -.14); sh.bezierCurveTo(-.03, -.14, -.08, -.155, -.09, -.12); sh.bezierCurveTo(-.1, -.08, -.06, -.06, -.045, -.02); sh.bezierCurveTo(-.03, .02, -.03, .15, 0, .15);
    const s = put(new THREE.ExtrudeGeometry(sh, { depth: .022, bevelEnabled: true, bevelThickness: .014, bevelSize: .012, bevelSegments: 3, curveSegments: 8 }), black, g); s.rotation.x = Math.PI / 2 - .05; s.position.set(0, .945, -.34); }
  // cranks, chain, pedals: the chain is on the -x side
  { const c = put(new THREE.TorusGeometry(.082, .006, 6, 28), silver, g); c.rotation.y = Math.PI / 2; c.position.set(-.066, bb.y, bb.z); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .4; rod(V(-.066, bb.y, bb.z), V(-.066, bb.y + .08 * Math.cos(a), bb.z + .08 * Math.sin(a)), .006, silver, g, .006, 6); }
    const cog = put(new THREE.CylinderGeometry(.045, .045, .02, 18), silver, g); cog.rotation.z = Math.PI / 2; cog.position.set(-.066, Y, -.555);
    rod(V(-.066, bb.y + .083, bb.z), V(-.066, Y + .045, -.555), .0045, black, g, .0045, 6); rod(V(-.066, bb.y - .083, bb.z), V(-.066, Y - .12, -.53), .0045, black, g, .0045, 6); rod(V(-.066, Y - .12, -.53), V(-.066, Y - .035, -.525), .0045, black, g, .0045, 6);
    rod(V(-.072, Y - .02, -.548), V(-.076, Y - .13, -.53), .01, black);   // derailleur
    for (const s of [-1, 1]) { const a = s < 0 ? 1.95 : 1.95 + Math.PI, e = V(s * .092, bb.y + .165 * Math.cos(a), bb.z + .165 * Math.sin(a)); rod(V(s * .078, bb.y, bb.z), e, .0115, black, g, .009); const p = put(new THREE.BoxGeometry(.08, .018, .085), black, g); p.position.set(s * .137, e.y, e.z); } }
  // kickstand, down, on the side it leans toward
  rod(V(.05, .33, -.24), V(.15, .15 * Math.tan(lean) + .012, -.3), .0085, silver); 
  // fork, front wheel and bars turn together about the head tube
  const axis = headHi.clone().sub(headLo).normalize(), st = new THREE.Group(); st.position.copy(headLo); g.add(st); st.quaternion.setFromAxisAngle(axis, steer); const f = new THREE.Group(); f.position.copy(headLo).negate(); st.add(f);
  wheel(f, front); rod(V(-.085, .742, .41), V(.085, .742, .41), .02, paint, f);
  for (const s of [-1, 1]) { rod(V(s * .08, .755, .405), V(s * .08, .56, .468), .021, paint, f); rod(V(s * .08, .6, .455), V(s * .08, Y - .01, .552), .0145, silver, f); rod(V(s * .08, Y - .02, .56), V(s * .062, Y, .56), .016, silver, f); }
  rod(headHi, V(0, .95, .338), .017, black, f); rod(V(0, .945, .34), V(0, .965, .395), .019, black, f);
  tube([V(-.37, 1.105, .27), V(-.26, 1.11, .325), V(-.12, 1.07, .385), V(-.05, .968, .398), V(.05, .968, .398), V(.12, 1.07, .385), V(.26, 1.11, .325), V(.37, 1.105, .27)], .0125, black, f, 40);
  for (const s of [-1, 1]) { rod(V(s * .385, 1.1035, .262), V(s * .27, 1.1105, .32), .0175, rubber, f); rod(V(s * .235, 1.1, .345), V(s * .33, 1.082, .345), .005, silver, f, .004, 6); const cl = put(new THREE.BoxGeometry(.03, .03, .035), black, f); cl.position.set(s * .23, 1.1, .34); tube([V(s * .23, 1.09, .345), V(s * .16, .98, .47), V(s * .05, .84, .43), V(s * .075, .7, .43)], .003, black, f, 14); }
  { const l = put(new THREE.CylinderGeometry(.03, .024, .035, 14), black, f); l.rotation.x = Math.PI / 2; l.position.set(0, .86, .425); const q = put(new THREE.CylinderGeometry(.025, .025, .004, 14), mk(THREE, 0xf2efe6, .25), f); q.rotation.x = Math.PI / 2; q.position.set(0, .86, .444); }
  { const r = put(new THREE.BoxGeometry(.035, .022, .012), red, g); r.position.set(0, .8, -.325); }
  // the turned front wheel still stands on the floor
  root.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(root); root.userData.low = bx.min.y; return root;
}

/* ---- the rest below: w is across the front, d is front to back with the front at +z, everything stands on y = 0 ---- */
// join the parts of one thing that share a look, so a phone draws a few pieces instead of a hundred
const weld = (THREE, g) => { g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), v = new THREE.Vector3(), n3 = new THREE.Matrix3(), M = new THREE.Matrix4();
  g.traverse(m => { if (!m.isMesh || m.userData.own) return; const x = m.material, k = [x.color.getHex(), x.roughness, x.metalness, x.side, x.opacity, x.emissive.getHex(), x.emissiveIntensity, x.map?.uuid, m.castShadow].join(); (by.get(k) || by.set(k, []).get(k)).push(m); });
  for (const l of by.values()) { if (l.length < 2) continue; const P = [], N = []; for (const m of l) { const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, a = q.attributes.position, b = q.attributes.normal; M.multiplyMatrices(inv, m.matrixWorld); n3.getNormalMatrix(M); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(b, i).applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); const m = new THREE.Mesh(q, l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = true; for (const o of l) o.parent.remove(o); g.add(m); }
  return g; };
const kit = (THREE, g) => {
  const put = (geo, m, x = 0, y = 0, z = 0, p = g) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; p.add(q); return q; };
  const box = (w, h, d, m, x = 0, y = 0, z = 0, p = g) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
  const cyl = (r1, r2, h, m, x = 0, y = 0, z = 0, p = g, s = 16) => put(new THREE.CylinderGeometry(r1, r2, h, s), m, x, y, z, p);
  const lathe = (pts, m, x = 0, y = 0, z = 0, p = g, s = 20) => put(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), s), m, x, y, z, p);
  return { put, box, cyl, lathe };
};
const DARK = 0x46332a;   // the dark wood of the shelves, cart and china cabinet: light enough to read as wood in a dim room

// lamps on a chain or rod. kind: 'cone' ribbed glass over the kitchen table, 'arms' the dining chandelier, 'glass' the wavy one by the front door.
// top: how far above y = 0 the ceiling is. Returns { group, shade }; the shade's glow is what the house turns up at night.
export function hangLamp(THREE, kind, w, h, top) {
  const g = new THREE.Group(), { put, box, cyl, lathe } = kit(THREE, g), iron = mk(THREE, 0x2b2622, .5, .3), rose = mk(THREE, 0xe8e2d4, .6), glass = (o = .8) => mk(THREE, 0xf2f1ec, .25, 0, { emissive: 0xffe2b0, emissiveIntensity: .15, side: THREE.DoubleSide, transparent: true, opacity: o }), bulb = mk(THREE, 0xfff4dc, .4, 0, { emissive: 0xffe2b0, emissiveIntensity: .5 });
  const chain = (y0, y1) => { const n = Math.max(2, Math.round((y1 - y0) / .034)), st = (y1 - y0) / n; for (let i = 0; i < n; i++) { const l = put(new THREE.TorusGeometry(.0115, .0028, 5, 10), iron, 0, y0 + (i + .5) * st, 0); l.scale.y = st / .023 * 1.2; l.rotation.y = i % 2 ? Math.PI / 2 : 0; l.castShadow = false; } cyl(.0022, .0022, y1 - y0, iron, .004, (y0 + y1) / 2, 0, g, 5).castShadow = false; };
  lathe([[.001, 0], [.02, 0], [.055, .012], [.06, .028], [.06, .03]], rose, 0, top - .03, 0);
  let shade;
  if (kind === 'cone') {
    const R = w / 2, H = h * .62, n = 48, pts = []; const cg = new THREE.CylinderGeometry(.032, R, H, n * 2, 1, true), p = cg.attributes.position;   // fine ribs down the glass
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + (Math.round(a / Math.PI * n) % 2 ? .012 : -.012); p.setX(i, x * k); p.setZ(i, z * k); } cg.computeVertexNormals();
    shade = put(cg, glass(.82), 0, H / 2, 0); const rim = put(new THREE.TorusGeometry(R, .004, 6, 48), mk(THREE, 0xf6f5f0, .3), 0, .001, 0); rim.rotation.x = Math.PI / 2;
    lathe([[.036, 0], [.036, .012], [.026, .035], [.02, .055], [.008, .065]], iron, 0, H - .012, 0); put(new THREE.SphereGeometry(.03, 14, 10), bulb, 0, H * .52, 0); cyl(.014, .014, .05, iron, 0, H * .8, 0); chain(H + .05, top - .028);
  } else if (kind === 'arms') {
    const y = .1; cyl(.016, .016, .2, iron, 0, y + .1, 0); put(new THREE.SphereGeometry(.036, 16, 12), iron, 0, y, 0); put(new THREE.SphereGeometry(.013, 10, 8), iron, 0, y - .045, 0); lathe([[.008, 0], [.03, .015], [.034, .03], [.012, .05]], iron, 0, y + .17, 0); chain(y + .21, top - .028);
    const sm = glass(.85); shade = new THREE.Group(); g.add(shade); shade.material = sm;
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .3, r = w / 2 - .055, P = t => new THREE.Vector3(Math.cos(a) * t[0], t[1], Math.sin(a) * t[0]); put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.02, y], [r * .4, y - .05], [r * .85, y - .035], [r, y + .035]].map(P)), 16, .0065, 6), iron);
      const [cx, cz] = [Math.cos(a) * r, Math.sin(a) * r]; lathe([[.004, 0], [.022, .006], [.024, .014]], iron, cx, y + .03, cz); const c = new THREE.Mesh(new THREE.LatheGeometry([[.022, 0], [.036, .025], [.042, .055], [.05, .085]].map(q => new THREE.Vector2(...q)), 18), sm); c.position.set(cx, y + .044, cz); shade.add(c); put(new THREE.SphereGeometry(.014, 10, 8), bulb, cx, y + .075, cz).scale.y = 1.6; }
  } else {
    const r = w / 2; const pts = [[r * .42, .1], [r * .8, .15], [r * .92, .2], [r * .62, .27], [r * .55, .3], [r * .82, .37], [r * .98, .415]]; const lg = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(q => new THREE.Vector2(...q))).getPoints(22), 36), p = lg.attributes.position;   // a ruffled top edge
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = Math.max(0, (y - .33) / .085), a = Math.atan2(z, x), k = 1 + .1 * t * Math.sin(a * 6); p.setXYZ(i, x * k, y + .012 * t * Math.sin(a * 6), z * k); } lg.computeVertexNormals();
    shade = put(lg, glass(.8)); lathe([[.002, .03], [.012, .034], [.02, .05], [.034, .07], [r * .44, .1], [r * .4, .112]], iron); put(new THREE.SphereGeometry(.028, 14, 10), bulb, 0, .2, 0).scale.y = 1.3; cyl(.012, .012, .07, iron, 0, .13, 0);
    cyl(.0055, .0055, top - .03 - .13, iron, 0, (top - .03 + .13) / 2, 0, g, 8); lathe([[.0055, 0], [.014, .006], [.0055, .014]], iron, 0, .44, 0);
  }
  shade.castShadow = false; shade.traverse(m => { m.userData.own = true; }); weld(THREE, g); return { group: g, shade };
}

// plates on edge, stacked bowls and glasses for one shelf, w wide
const dishes = (THREE, K, w, y, z, seed) => { const wh = mk(THREE, 0xefeae0, .35), bl = mk(THREE, 0x8fa6b8, .4), gl = mk(THREE, 0xdfe9ec, .1, 0, { transparent: true, opacity: .45 }); let x = -w / 2 + .1;
  for (let i = 0; x < w / 2 - .06; i++) { const k = (i + seed) % 3; if (k === 0) { const p = K.cyl(.1, .1, .008, i % 2 ? wh : bl, x + .02, y + .1, z - .1, undefined, 24); p.rotation.x = Math.PI / 2 - .18; const q = K.cyl(.062, .062, .003, wh, x + .02, y + .1, z - .094, undefined, 22); q.rotation.x = Math.PI / 2 - .18; x += .24; } else if (k === 1) { for (let j = 0; j < 3; j++) K.lathe([[.02, 0], [.045, .012], [.062, .038], [.059, .038]], j % 2 ? bl : wh, x, y + j * .017, z); x += .17; } else { for (const [a, b] of [[0, 0], [.075, -.03], [.03, .07]]) K.cyl(.026, .021, .095, gl, x + a, y + .0475, z + b - .04).castShadow = false; x += .18; } } };

// the tall dark china cabinet: solid doors and drawers below, glass doors with shelves of dishes above
export function chinaCabinet(THREE, w, h, d) {
  const g = new THREE.Group(), K = kit(THREE, g), { box, cyl } = K, wood = mk(THREE, DARK, .55), pan = mk(THREE, 0x523d32, .55), back = mk(THREE, 0x2e211b, .8), knob = mk(THREE, 0xb08d4a, .35, .3), glass = mk(THREE, 0xcfdde2, .06, 0, { transparent: true, opacity: .13 }), y1 = h * .4, t = .035, du = d * .72, zb = -d / 2 + .008;
  box(w, .07, d - .04, wood, 0, .035, -.012); box(w, y1 - .07, d - .028, wood, 0, .07 + (y1 - .07) / 2, -.006); box(w + .05, .035, d + .008, wood, 0, y1 + .0175, .012);
  const n = 3, cw = (w - .04) / n; for (let i = 0; i < n; i++) { const x = -w / 2 + .02 + (i + .5) * cw; box(cw - .014, .13, .018, pan, x, y1 - .095, d / 2 - .012); cyl(.012, .012, .02, knob, x, y1 - .095, d / 2 + .005).rotation.x = Math.PI / 2; const dh = y1 - .27; box(cw - .014, dh, .018, pan, x, .09 + dh / 2, d / 2 - .012); box(cw - .11, dh - .1, .008, wood, x, .09 + dh / 2, d / 2 - .001); cyl(.011, .011, .02, knob, x + (i === 1 ? 1 : i ? -1 : 1) * (cw / 2 - .035), .09 + dh * .62, d / 2 + .006).rotation.x = Math.PI / 2; }
  const y0 = y1 + .035, H = h - y0 - .06, zc = zb + du / 2; box(w - .06, H - .01, .012, back, 0, y0 + H / 2, zb + .016); for (const s of [-1, 1]) box(t, H, du, wood, s * (w / 2 - t / 2 - .01), y0 + H / 2, zc); box(w - .02, .03, du, wood, 0, y0 + H - .015, zc);
  box(w + .03, .03, du + .035, wood, 0, h - .045, zc + .008); box(w + .07, .03, du + .07, wood, 0, h - .015, zc + .016);
  for (let r = 0; r < 3; r++) { const y = y0 + r * (H - .03) / 3; if (r) box(w - .08, .018, du - .06, wood, 0, y - .009, zc - .01); dishes(THREE, K, w - .1, y + .001, zc + .02, r); }
  const zf = zb + du; for (let i = 0; i < n; i++) { const x = -w / 2 + .02 + (i + .5) * cw, a = cw - .012, y = y0 + (H - .03) / 2, hh = H - .04; for (const s of [-1, 1]) { box(.038, hh, .02, pan, x + s * (a / 2 - .019), y, zf + .002); box(a - .076, .04, .02, pan, x, y + s * (hh / 2 - .02), zf + .002); } const q = box(a - .07, hh - .07, .004, glass, x, y, zf); q.castShadow = false; q.userData.own = true; cyl(.009, .009, .018, knob, x + (i ? -1 : 1) * (a / 2 - .019), y - hh * .12, zf + .02).rotation.x = Math.PI / 2; }
  return weld(THREE, g);
}

// the coffee cart: a light wood top on a black frame, two lower shelves of boxes, tins and jars, slats at the ends
export function coffeeCart(THREE, w, h, d) {
  const g = new THREE.Group(), K = kit(THREE, g), { box, cyl } = K, bl = mk(THREE, 0x2a2624, .6), top = mk(THREE, 0x9a7248, .55), col = [0xa85a48, 0xd9cfb8, 0x5d7a68, 0x6f7f99, 0xc79a4e, 0xe9e4d8, 0x8a6a4a, 0x7b8f5a].map(c => mk(THREE, c, .75)), tin = mk(THREE, 0xb7babd, .35, .3);
  box(w + .03, .03, d + .02, top, 0, h - .015, 0); box(w - .04, .05, .02, bl, 0, h - .055, d / 2 - .025); box(w - .04, .05, .02, bl, 0, h - .055, -d / 2 + .025);
  for (const x of [-1, 1]) { for (const z of [-1, 1]) box(.04, h - .03, .04, bl, x * (w / 2 - .02), (h - .03) / 2, z * (d / 2 - .02)); for (let k = 0; k < 4; k++) box(.012, h - .22, .03, bl, x * (w / 2 - .02), .13 + (h - .22) / 2, -d / 2 + .1 + k * (d - .2) / 3); box(.02, .035, d - .06, bl, x * (w / 2 - .02), h - .05, 0); }
  [.1, .47].forEach((y, r) => { box(w - .05, .02, d - .05, bl, 0, y, 0); let x = -w / 2 + .06; for (let i = r * 3; x < w / 2 - .12; i++) { const k = (i * 5 + r) % 4, bw = Math.min([.13, .075, .16, .07][k], w / 2 - .055 - x), bh = [.16, .11, .1, .15][k] + (i % 3) * .02, m = col[(i * 3 + r) % 8]; if (k % 2) { cyl(bw / 2, bw / 2, bh, k === 3 ? tin : m, x + bw / 2, y + .01 + bh / 2, d * .14); cyl(bw / 2 + .002, bw / 2 + .002, .012, mk(THREE, 0xd8d6d0, .4), x + bw / 2, y + .01 + bh, d * .14); cyl(bw / 2, bw / 2, bh * .9, m, x + bw / 2, y + .01 + bh * .45, -d * .16); } else { const q = box(bw, bh, .16, m, x + bw / 2, y + .01 + bh / 2, d * .1); q.rotation.y = (i % 3 - 1) * .06; box(bw * .9, bh * 1.15, .1, col[(i + 5) % 8], x + bw / 2, y + .01 + bh * .575, -d * .24); } x += bw + .02; } });
  return weld(THREE, g);
}

// open wall shelves: boards on a back rail. fill: 'keepsakes' (a photo, vases, little boxes) or null
export function wallShelf(THREE, w, h, d, { rows = 2, fill = null } = {}) {
  const g = new THREE.Group(), K = kit(THREE, g), { box, cyl, lathe, put } = K, wood = mk(THREE, DARK, .6), t = .022;
  for (const s of [-1, 1]) box(t, h, d, wood, s * (w / 2 - t / 2), h / 2, 0); for (let r = 0; r <= rows; r++) box(w - t * 2, t, d - .004, wood, 0, t / 2 + r * (h - t) / rows, 0); box(w - t * 2, h - t, .008, mk(THREE, 0x35261f, .8), 0, h / 2, -d / 2 + .006);
  if (fill === 'keepsakes') { const fr = mk(THREE, 0x1f1b19, .6), mat = mk(THREE, 0xe9e2d2, .9), pic = [0x9fb0a4, 0xc4a888].map(c => mk(THREE, c, .9)), cl = [0xb9806a, 0xdcd3c0, 0x7f97a5, 0xc9a24f, 0x8c9a74].map(c => mk(THREE, c, .5));
    const frame = (x, y, z, fw, fh, k) => { const f = new THREE.Group(); f.position.set(x, y + .004, z); f.rotation.x = -.14; g.add(f); box(fw, fh, .014, fr, 0, fh / 2, 0, f); box(fw - .03, fh - .03, .004, mat, 0, fh / 2, .008, f); box(fw - .06, fh - .06, .004, pic[k], 0, fh / 2, .0105, f); };
    const row = r => t + r * (h - t) / rows; const vase = (x, y, z, s, m) => lathe([[.018, 0], [.04, .03], [.044, .06], [.022, .1], [.026, .12], [.022, .12]].map(q => [q[0] * s, q[1] * s]), m, x, y, z);
    frame(-w * .27, row(0), -.02, .17, .13, 0); vase(-w * .02, row(0), 0, 1, cl[0]); vase(w * .1, row(0), .03, .7, cl[2]); box(.1, .06, .08, cl[3], w * .3, row(0) + .03, 0); put(new THREE.SphereGeometry(.028, 14, 10), cl[1], w * .3, row(0) + .088, 0);
    vase(-w * .34, row(1), 0, .9, cl[4]); for (const [i, x] of [-.12, -.07, -.03].entries()) box(.026, .15 - i * .012, .12, cl[(i + 2) % 5], w * x, row(1) + .075 - i * .006, -.01); frame(w * .22, row(1), -.02, .13, .16, 1); vase(w * .39, row(1), .02, .75, cl[1]);
    frame(w * .12, h, -.03, .2, .15, 0); lathe([[.02, 0], [.05, .02], [.07, .05], [.066, .05]], cl[1], -w * .25, h, 0); }
  return weld(THREE, g);
}

// folded wooden pieces standing against the wall: slatted panels, one behind the other
export function foldedWood(THREE, w, h, d) {
  const g = new THREE.Group(), { box } = kit(THREE, g);
  for (let k = 0; k < 4; k++) { const p = new THREE.Group(), m = mk(THREE, [0xb07b45, 0xa06c3a, 0xb98650, 0x96643a][k], .6), W = w * (.94 - k * .06), H = h * (.98 - k * .07); p.position.set((k % 2 ? .04 : -.03) * w * .5, 0, -d / 2 + .09 + k * .062); p.rotation.x = -.1 + k * .004; g.add(p);
    for (const s of [-1, 1]) box(.045, H, .026, m, s * (W / 2 - .0225), H / 2, 0, p); for (const y of [.09, H * .52, H - .03]) box(W - .09, .05, .022, m, 0, y, 0, p); for (let i = 1; i < 9; i++) box(.02, H - .16, .012, m, -W / 2 + i * W / 9, H / 2 + .03, 0, p); }
  return weld(THREE, g);
}

// a white step-on trash can: tapered body, a lid with a lip, the pedal at the bottom
export function trashCan(THREE, w, h, d) {
  const g = new THREE.Group(), { put, box } = kit(THREE, g), wh = mk(THREE, 0xeeebe3, .5), sh = mk(THREE, 0xd9d5cb, .55), dk = mk(THREE, 0x3a3834, .7);
  const loft = (a, b, r, y0, y1, m) => { const sh2 = (W, D, R) => { const o = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 5; i++) { const t = (a0 + i / 5) * Math.PI / 2; o.push([sx * (W / 2 - R) + R * Math.cos(t), sz * (D / 2 - R) + R * Math.sin(t)]); } return o; }, A = sh2(...a, r), B = sh2(...b, r), P = [], q = (u, y) => [u[0], y, u[1]], n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; P.push(...q(A[i], y0), ...q(B[i], y1), ...q(B[j], y1), ...q(A[i], y0), ...q(B[j], y1), ...q(A[j], y0), 0, y1, 0, ...q(B[j], y1), ...q(B[i], y1)); } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.computeVertexNormals(); return put(ge, m); };
  loft([w * .8, d * .78], [w * .95, d * .95], .045, 0, h - .1, wh); loft([w, d], [w, d], .05, h - .115, h - .075, sh); loft([w * .99, d * .99], [w * .9, d * .88], .05, h - .072, h - .012, wh); box(w * .34, .07, .012, dk, 0, .05, d * .4 - .012); box(w * .26, .016, .06, sh, 0, .03, d * .4 + .012); return weld(THREE, g);
}

// an office chair: five feet on casters, a gas post, seat, back and arms
export function deskChair(THREE, h = .98) {
  const g = new THREE.Group(), { put, box, cyl } = kit(THREE, g), bl = mk(THREE, 0x2b2c30, .7), fab = mk(THREE, 0x383a40, .95), gray = mk(THREE, 0x6c6f75, .4, .3);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + .3, f = new THREE.Group(); f.rotation.y = -a; g.add(f); const l = box(.24, .024, .042, bl, .125, .085, 0, f); l.rotation.z = -.08; for (const s of [-1, 1]) cyl(.026, .026, .017, bl, .232, .026, s * .014, f).rotation.x = Math.PI / 2; box(.02, .03, .012, bl, .232, .058, 0, f); }
  cyl(.03, .034, .1, bl, 0, .13, 0); cyl(.017, .017, .24, gray, 0, .29, 0); box(.2, .03, .2, bl, 0, .405, 0);
  const pad = (W, H, D) => { const ge = new THREE.BoxGeometry(W, H, D, 8, 4, 8), p = ge.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / W * 2, y = p.getY(i) / H * 2, z = p.getZ(i) / D * 2, c = v => 1 - .12 * v * v * v * v; p.setXYZ(i, p.getX(i) * c(z) * c(y), p.getY(i) * c(x) * c(z), p.getZ(i) * c(x) * c(y)); } ge.computeVertexNormals(); return ge; };
  put(pad(.48, .085, .46), fab, 0, .46, .01); const b = new THREE.Group(); b.position.set(0, .5, -.2); b.rotation.x = -.13; g.add(b); put(pad(.44, h - .56, .075), fab, 0, (h - .56) / 2 + .04, -.02, b); box(.07, .3, .022, bl, 0, .06, -.07, b);
  for (const s of [-1, 1]) { box(.03, .2, .035, bl, s * .262, .53, -.02); box(.05, .026, .24, bl, s * .262, .64, 0); box(.05, .02, .03, bl, s * .245, .44, -.02); } return weld(THREE, g);
}

// little things on the walls. w across, h tall, d thick, the wall is at z = -d / 2
export function wallThing(THREE, id, w, h, d) {
  const g = new THREE.Group(), { put, box, cyl } = kit(THREE, g), wh = mk(THREE, 0xf0eee8, .5), sh = mk(THREE, 0xc9c5ba, .6), dk = mk(THREE, 0x55534e, .8), y = h / 2;
  const plate = (n) => { box(w, h, d * .5, wh, 0, y, -d * .25); for (let i = 0; i < n; i++) { const x = n > 1 ? (i - .5) * w * .46 : 0; box(.012, .026, .002, sh, x, y, d * .02); const s = box(.0085, .014, .013, wh, x, y + .004, d * .02 + .005); s.rotation.x = -.5; for (const k of [-1, 1]) cyl(.0024, .0024, .0016, sh, x, y + k * h * .34, d * .01).rotation.x = Math.PI / 2; } };
  if (id === 'hall_switch') plate(1); else if (id === 'wall_switch') plate(2);
  else if (id === 'thermostat') { box(w, h, d * .75, wh, 0, y, -d * .125); const s = box(w * .56, h * .42, .002, mk(THREE, 0x6fa3c4, .4, 0, { emissive: 0x3f7fae, emissiveIntensity: .35 }), -w * .1, y + h * .1, d * .25 + .001); s.castShadow = false; box(w * .56, .002, .002, sh, -w * .1, y - h * .16, d * .25 + .001); for (const k of [-1, 1]) box(.012, .008, .004, sh, w * .34, y + h * .1 + k * .014, d * .25 + .001); }
  else if (id === 'hall_vent') { const t = .028; for (const s of [-1, 1]) { box(w, t, d, wh, 0, y + s * (h / 2 - t / 2), 0); box(t, h - t * 2, d, wh, s * (w / 2 - t / 2), y, 0); } box(w - t * 2, h - t * 2, .002, dk, 0, y, -d / 2 + .002); const n = Math.round((h - t * 2) / .019); for (let i = 0; i < n; i++) { const s = box(w - t * 2, .013, .0025, wh, 0, t + (i + .5) * (h - t * 2) / n, -.0005); s.rotation.x = .5; s.castShadow = false; } for (const x of [-1 / 6, 1 / 6]) box(.008, h - t * 2, d * .8, wh, x * w, y, 0); }
  else if (id === 'door_chime') { box(w, h, d, wh, 0, y, 0); for (let i = 0; i < 6; i++) box(w * .7, .0035, .002, sh, 0, h * .22 + i * h * .1, d / 2 + .0005); box(w * .985, .003, .002, sh, 0, h * .93, d / 2); }
  else { box(w, h, d, wh, 0, y, 0); box(w * .8, h * .8, .004, mk(THREE, 0xe4e1d8, .5), 0, y, d / 2 + .001); const l = put(new THREE.SphereGeometry(.004, 8, 6), mk(THREE, 0x6fbf73, .4), w * .28, y - h * .28, d / 2 + .004); l.castShadow = false; }
  return weld(THREE, g);
}
export function smokeAlarm(THREE, w, h) { const g = new THREE.Group(), { lathe, put } = kit(THREE, g), wh = mk(THREE, 0xf0eee8, .5), sh = mk(THREE, 0xbdb9ae, .7), r = w / 2; lathe([[.001, 0], [r * .55, 0], [r * .82, h * .22], [r * .96, h * .5], [r, h * .6], [r, h]], wh, 0, 0, 0, g, 32); for (const q of [.3, .42]) { const t = put(new THREE.TorusGeometry(r * q, .0016, 5, 28), sh, 0, -.0002, 0); t.rotation.x = Math.PI / 2; } const l = put(new THREE.SphereGeometry(.0035, 8, 6), mk(THREE, 0x57c26a, .4, 0, { emissive: 0x33ff66, emissiveIntensity: .8 }), r * .62, h * .06, 0); l.castShadow = false; return weld(THREE, g); }

// a mirror's glass: soft light falling across it instead of one flat color
export function mirrorGlass(THREE, w, h) {
  const n = 64, a = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n, v = j / n, s = (u + v * .8), st = Math.exp(-Math.pow((s - .62) / .1, 2)) * .5 + Math.exp(-Math.pow((s - .86) / .035, 2)) * .35, k = .72 + .2 * v + .18 * st - .1 * u * (1 - v); a.set([Math.min(255, 226 * k), Math.min(255, 234 * k), Math.min(255, 238 * k), 255], (j * n + i) * 4); }
  const t = new THREE.DataTexture(a, n, n); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .12, metalness: .1 })); m.userData.own = true; m.receiveShadow = true; return m;
}

// cloth with real folds, hanging from y = h / 2 down. L wide along x, T deep. mat needs side: 2 (both sides) and vertexColors: true.
// room: 1 if the room is on the +z side, -1 if not (the folds are a little darker where they turn away from it). rings: [height, depth] of the rod they ride on
export function curtainCloth(THREE, L, h, T, mat, { rings = null, seed = 0, tied = false, room = 1 } = {}) {
  const g = new THREE.Group(), n = Math.max(3, Math.round(L / .14)), nx = n * 12, ny = 12, ge = new THREE.PlaneGeometry(L, h, nx, ny), p = ge.attributes.position, u = ge.attributes.uv, A = T * .46, C = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i); const v = Math.max(0, Math.min(1, .5 - y / h)), t = (x / L + .5) * n, q = t * Math.PI * 2 + .55 * v * Math.sin(t * 1.7 + seed), s = Math.sin(q), f = Math.sign(s) * Math.pow(Math.abs(s), .72); let z = A * f * (.86 + .14 * v) * (1 - .22 * v * (1 + Math.sin(t * 2.3 + seed * 2)) / 2);
    x -= Math.sin(q * 2) * .055 * L / n;
    if (tied) { const e = v < .9 ? Math.pow(v / .9, 1.5) : 1 - (v - .9) * 2.4; x = x * (1 - .74 * e) + L * .16 * e; z *= 1 + .5 * e; }   // gathered to one side and knotted near the bottom
    p.setXYZ(i, x, y, z); u.setXY(i, x, y); const c = 1 - (tied ? .16 : .34) * (.5 - .5 * f * room) - .05 * v; C[i * 3] = c; C[i * 3 + 1] = c; C[i * 3 + 2] = c * .99; }
  ge.setAttribute('color', new THREE.BufferAttribute(C, 3)); ge.computeVertexNormals(); const c = new THREE.Mesh(ge, mat); c.castShadow = false; c.receiveShadow = true; c.userData.own = true; g.add(c);
  if (!tied) { const l = new THREE.Mesh(new THREE.BoxGeometry(L - .012, h - .02, .004), mk(THREE, mat.color.getHex(), .95)); l.position.set(0, -.006, -room * (A * 1.05 + .006)); l.castShadow = l.receiveShadow = true; g.add(l); }   // the lining takes the sun, so no light runs along the folds
  if (tied) { const k = new THREE.SphereGeometry(.03, 12, 8); k.setAttribute('color', new THREE.BufferAttribute(new Float32Array(k.attributes.position.count * 3).fill(.9), 3)); const t = new THREE.Mesh(k, mat); t.scale.set(1.25, .8, 1.1); t.position.set(L * .16, h * -.4, 0); t.castShadow = false; t.userData.own = true; g.add(t); }
  if (rings) { const r = mk(THREE, 0x55504a, .35, .3); for (let k = 0; k < n * 2; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.023, .0045, 6, 16), r); t.position.set(-L / 2 + (k + .12) / (n * 2) * L, rings[0], rings[1]); t.rotation.y = Math.PI / 2 + (k % 2 ? .35 : -.35); t.castShadow = false; g.add(t); } }
  return g;
}
