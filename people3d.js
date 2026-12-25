import { atEase, lapTop } from './figure3d.js';
// Softly stylized people, lit by the same lights as the house. Not likenesses: simple shapes,
// real heights, hair and eye colors from the cast list. Origin at the feet, facing +z.

const SKIN = 0xe7c2a4;
const HAIR = { blonde: 0xd9b66d, brown: 0x6a4a34, darkbrown: 0x3f2c22 };
const EYES = { brown: 0x4a2e1e, green: 0x4f6b4a, blue: 0x3d5a78 };

// a box with rounded edges (local copy so this file stands alone)
function soft(THREE, w, h, d, r = .02, seg = 3) {
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001); const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(Math.max(-ix, Math.min(ix, v.x)), Math.max(-iy, Math.min(iy, v.y)), Math.max(-iz, Math.min(iz, v.z))); v.sub(c); if (v.lengthSq() > 1e-9) v.normalize().multiplyScalar(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
const shadeOf = (hex, k) => { const r = ((hex >> 16) & 255) * k, g = ((hex >> 8) & 255) * k, b = (hex & 255) * k; return (Math.min(255, r) << 16) | (Math.min(255, g) << 8) | Math.min(255, b); };

// Soft sculpted figures (warm, simple faces, layered hair, clothes with hems and cuffs, mitten hands).
// Same joints as before: hips and knees, shoulders, elbows, hands, head.
export function makePerson(THREE, spec) {
  const h = spec.h, k = h / 1.65, child = h < 1.35;
  const mat = (c, r = .85, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
  const skinHex = spec.skin || SKIN, shirtHex = spec.shirt || 0xb9c4d6, pantsHex = spec.pants || 0x3e4658, hairHex = HAIR[spec.hair] || spec.hair || HAIR.brown;
  const skin = mat(skinHex, .62, { emissive: 0x3a1a10, emissiveIntensity: .12 }), shirt = mat(shirtHex, .92), shirtDk = mat(shadeOf(shirtHex, .82), .92), pants = mat(pantsHex, .9), pantsDk = mat(shadeOf(pantsHex, .8), .9);
  const hair = mat(hairHex, .6), hairDk = mat(shadeOf(hairHex, .78), .7), shoe = mat(spec.socks || 0xe9e5dc, .7), sole = mat(0xbdb6aa, .8);
  const shade = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const cap = (r, len, m, rs = 8) => shade(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 5, rs), m));
  const sph = (r, m, ws = 18, hs = 14) => shade(new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), m));
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.userData.person = true;
  const P = { THREE, root, body };

  // legs: hip pivot, knee pivot; pants with a cuff, soft shoes
  const hipY = .5 * h, thigh = .245 * h, shin = .235 * h, legR = .058 * k * (child ? .9 : 1);
  P.legs = [-1, 1].map(sd => {
    const hip = new THREE.Group(); hip.position.set(sd * .078 * k, hipY, 0); body.add(hip);
    const t = cap(legR, thigh - legR, pants, 12); t.position.y = -thigh / 2; t.scale.set(1, 1, .95); hip.add(t);
    const knee = new THREE.Group(); knee.position.y = -thigh; hip.add(knee);
    const s = cap(legR * .86, shin - legR * .9, pants, 12); s.position.y = -shin / 2 + .005; knee.add(s);
    const cuff = shade(new THREE.Mesh(new THREE.CylinderGeometry(legR * .98, legR * 1.02, .035 * k, 14), pantsDk)); cuff.position.y = -shin + .03 * k; knee.add(cuff);
    const foot = new THREE.Group(); foot.position.y = -shin; knee.add(foot);   // ankle: lets the sole lie flat wherever the leg goes
    const f = shade(new THREE.Mesh(soft(THREE, .085 * k, .06 * k, .19 * k, .028 * k), shoe)); f.position.set(0, -.012 * k, .045 * k); foot.add(f);
    const so = shade(new THREE.Mesh(soft(THREE, .088 * k, .014 * k, .195 * k, .006), sole)); so.position.set(0, -.04 * k, .045 * k); foot.add(so);
    return { hip, knee, foot, sock: f, sole: so };
  });
  // hips: a waistband over the tops of the legs
  const pelvis = shade(new THREE.Mesh(new THREE.SphereGeometry(.14 * k, 20, 12, 0, Math.PI * 2, 0, Math.PI * .55), pants)); pelvis.scale.set(1.0, .9, .66); pelvis.rotation.x = Math.PI; pelvis.position.y = hipY + .03 * h; body.add(pelvis);
  // torso: a soft lathe; the shirt hangs a little past the waist, with a hem and a collar
  const tp = [[.0, -.02], [.158, -.02], [.165, .03], [.158, .09], [.145, .15], [.148, .21], [.165, .265], [.172, .295], [.14, .318], [.08, .333], [.0, .337]];
  if (spec.style !== 'short' && !child) tp.splice(0, tp.length, [.0, -.02], [.16, -.02], [.168, .03], [.152, .09], [.132, .15], [.146, .2], [.168, .24], [.166, .28], [.138, .315], [.08, .332], [.0, .336]);   // a softer waist
  const torso = shade(new THREE.Mesh(new THREE.LatheGeometry(tp.map(([r, y]) => new THREE.Vector2(r * k * (child ? .92 : 1), y * h)), 28), shirt));
  torso.scale.set(1, 1, .64); torso.position.y = hipY - .02 * h; body.add(torso);
  const hem = shade(new THREE.Mesh(new THREE.TorusGeometry(.162 * k, .009 * k, 6, 28), shirtDk)); hem.rotation.x = Math.PI / 2; hem.scale.set(1, .64, 1); hem.position.y = hipY - .035 * h; body.add(hem);
  const shoulderY = hipY + .3 * h;
  const collar = shade(new THREE.Mesh(new THREE.TorusGeometry(.05 * k, .01 * k, 6, 20), shirtDk)); collar.rotation.x = Math.PI / 2 - .25; collar.scale.set(1.15, 1, .6); collar.position.set(0, shoulderY + .012 * h, .012); body.add(collar);
  const neck = shade(new THREE.Mesh(new THREE.CylinderGeometry(.036 * k, .044 * k, .075 * h, 14), skin)); neck.position.y = shoulderY + .035 * h; body.add(neck);
  // head: soft skull, cheeks, ears, simple warm face
  const head = new THREE.Group(); head.position.y = shoulderY + (spec.neck ?? .07) * h; body.add(head); P.head = head;
  const hr = .067 * h * (child ? 1.12 : 1);
  const skull = sph(hr, skin, 28, 22); skull.scale.set(.92, 1.1, .98); skull.position.y = hr * 1.05; head.add(skull);
  for (const sd of [-1, 1]) { const ear = sph(hr * .17, skin, 10, 8); ear.scale.set(.5, 1, .8); ear.position.set(sd * hr * .9, hr * .98, -hr * .05); head.add(ear); }
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f0ea, roughness: .35 }), iris = new THREE.MeshStandardMaterial({ color: EYES[spec.eyes] || EYES.brown, roughness: .25 }), pupil = new THREE.MeshStandardMaterial({ color: 0x15100d, roughness: .2 }), glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const brow = mat(shadeOf(hairHex, .7), .8), lip = mat(shadeOf(skinHex, .82), .6), blush = mat(0xe39a8a, .8, { transparent: true, opacity: .35, depthWrite: false });
  for (const sd of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(sd * hr * .33, hr * 1.02, hr * .86); head.add(eg);
    const w = new THREE.Mesh(new THREE.SphereGeometry(hr * .13, 14, 10), white); w.scale.set(1, .85, .45); eg.add(w);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(hr * .085, 12, 10), iris); ir.scale.set(1, 1.1, .4); ir.position.z = hr * .045; eg.add(ir);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(hr * .045, 8, 6), pupil); pu.scale.set(1, 1.1, .4); pu.position.z = hr * .06; eg.add(pu);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(hr * .018, 6, 4), glint); gl.position.set(sd * -hr * .025, hr * .03, hr * .075); eg.add(gl);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(hr * .14, 14, 8, 0, Math.PI * 2, 0, Math.PI * .36), skin); lid.scale.set(1, .8, .5); lid.position.set(0, hr * .01, .0); eg.add(lid);
    const b = shade(new THREE.Mesh(new THREE.CapsuleGeometry(hr * .025, hr * .2, 3, 6), brow)); b.rotation.z = Math.PI / 2 + sd * .12; b.position.set(sd * hr * .34, hr * 1.24, hr * .87); head.add(b);
    const ch = new THREE.Mesh(new THREE.SphereGeometry(hr * .16, 10, 8), blush); ch.scale.set(1, .7, .3); ch.position.set(sd * hr * .48, hr * .8, hr * .8); head.add(ch);
  }
  const nose = sph(hr * .1, skin, 12, 10); nose.scale.set(.9, 1.1, 1); nose.position.set(0, hr * .9, hr * 1.0); head.add(nose);
  if (spec.smile) { const m = new THREE.Mesh(new THREE.TorusGeometry(hr * .16, hr * .026, 5, 16, Math.PI * .62), lip); m.rotation.z = Math.PI + Math.PI * .19; m.position.set(0, hr * .74, hr * .93); m.scale.set(1, .55, 1); head.add(m); }   // a small closed smile
  else { const mouth = new THREE.Mesh(new THREE.CapsuleGeometry(hr * .03, hr * .2, 3, 6), lip); mouth.rotation.z = Math.PI / 2; mouth.position.set(0, hr * .63, hr * .92); head.add(mouth); }
  // hair: a crown, a fringe and layers, so it reads as hair from every side
  const crown = shade(new THREE.Mesh(new THREE.SphereGeometry(hr * 1.08, 28, 18, 0, Math.PI * 2, 0, Math.PI * .58), hair));
  crown.scale.set(.98, 1.08, 1.06); crown.position.set(0, hr * 1.12, -hr * .07); crown.rotation.x = -.6; head.add(crown);
  // a side-swept fringe that sits on the forehead instead of two lumps
  if (spec.style !== 'pony') { const fr = shade(new THREE.Mesh(new THREE.SphereGeometry(hr * 1.02, 24, 10, -Math.PI * .42, Math.PI * .84, Math.PI * .2, Math.PI * .22), hair)); fr.scale.set(.98, 1.05, 1.05); fr.position.set(0, hr * 1.12, hr * .02); fr.rotation.z = .12; head.add(fr); }
  else for (const sd of [-1, 1]) { const temple = shade(new THREE.Mesh(new THREE.SphereGeometry(hr * .45, 12, 8), hair)); temple.scale.set(.5, 1.0, 1.0); temple.position.set(sd * hr * .8, hr * 1.2, hr * .0); const wisp = shade(new THREE.Mesh(new THREE.CapsuleGeometry(hr * .06, hr * .55, 3, 6), hair)); wisp.position.set(sd * hr * .7, hr * .8, hr * .45); wisp.rotation.z = sd * .15; head.add(wisp); head.add(temple); }
  if (spec.style === 'long') {
    const back = shade(new THREE.Mesh(new THREE.CapsuleGeometry(hr * .8, hr * 1.5, 6, 18), hair)); back.scale.set(1.22, 1, .55); back.position.set(0, hr * .3, -hr * .58); head.add(back);
    for (let i = 0; i < 5; i++) { const st = shade(new THREE.Mesh(new THREE.CapsuleGeometry(hr * .16, hr * 1.3, 4, 8), i % 2 ? hairDk : hair)); st.position.set((i - 2) * hr * .32, hr * .05, -hr * .78); st.rotation.z = (i - 2) * .06; head.add(st); }
    for (const sd of [-1, 1]) { const side = shade(new THREE.Mesh(new THREE.CapsuleGeometry(hr * .3, hr * 1.35, 4, 12), hair)); side.position.set(sd * hr * .8, hr * .45, -hr * .02); side.rotation.z = sd * .06; head.add(side);
      const lock = shade(new THREE.Mesh(new THREE.CapsuleGeometry(hr * .13, hr * .9, 3, 8), hairDk)); lock.position.set(sd * hr * .72, hr * .35, hr * .28); lock.rotation.set(-.15, 0, sd * .1); head.add(lock); }
  } else if (spec.style === 'pony') {
    const band = shade(new THREE.Mesh(new THREE.TorusGeometry(hr * .16, hr * .05, 6, 14), mat(0x2b2b2e, .5))); band.position.set(0, hr * 1.3, -hr * 1.05); band.rotation.x = .3; head.add(band);
    const tail = shade(new THREE.Mesh(new THREE.CapsuleGeometry(hr * .27, hr * 1.25, 4, 12), hair)); tail.position.set(0, hr * .72, -hr * 1.2); tail.rotation.x = .32; head.add(tail);
    const tip = shade(new THREE.Mesh(new THREE.CapsuleGeometry(hr * .15, hr * .5, 3, 8), hairDk)); tip.position.set(0, hr * .1, -hr * 1.38); tip.rotation.x = .5; head.add(tip);
  } else {   // short: a tousled cap of hair
    for (let i = 0; i < 6; i++) { const tuft = shade(new THREE.Mesh(new THREE.SphereGeometry(hr * .3, 10, 8), hair)); const a = i / 6 * Math.PI * 2; tuft.scale.set(1, .6, 1); tuft.position.set(Math.sin(a) * hr * .6, hr * 1.85, Math.cos(a) * hr * .5 - hr * .1); head.add(tuft); }
  }
  // arms: shoulder pivot, elbow pivot; a sleeve with a cuff, skin below, a soft mitten hand
  const upper = .19 * h, fore = .17 * h, armR = .043 * k * (child ? .9 : 1);
  P.arms = [-1, 1].map(sd => {
    const sh = new THREE.Group(); sh.position.set(sd * (spec.style === 'short' ? .19 : .178) * k, shoulderY - .02 * h, 0); body.add(sh);
    const shoulder = sph(armR * 1.12, shirt, 14, 10); shoulder.position.set(-sd * armR * .3, -armR * .2, 0); sh.add(shoulder);
    const u = cap(armR * 1.05, upper - armR, shirt, 12); u.position.y = -upper / 2; sh.add(u);
    const sl = shade(new THREE.Mesh(new THREE.CylinderGeometry(armR * 1.12, armR * 1.2, .03 * k, 14), shirtDk)); sl.position.y = -upper * .78; sh.add(sl);
    const el = new THREE.Group(); el.position.y = -upper; sh.add(el);
    const f = cap(armR * .82, fore - armR, skin, 12); f.position.y = -fore / 2; el.add(f);
    const hand = new THREE.Group(); hand.position.y = -fore; el.add(hand);
    const palm = shade(new THREE.Mesh(soft(THREE, armR * 1.5, armR * 2.1, armR * .9, armR * .4), skin)); palm.position.y = -armR * .9; hand.add(palm);
    const th = cap(armR * .28, armR * .7, skin, 6); th.position.set(-sd * armR * .75, -armR * .55, armR * .25); th.rotation.z = -sd * .5; hand.add(th);
    sh.rotation.z = sd * .08;
    return { sh, el, hand, thumb: th };
  });
  if (spec.jewelry) {   // small gold necklace and earrings
    const gold = new THREE.MeshStandardMaterial({ color: 0xd9b36a, roughness: .25, metalness: .9 });
    const n = new THREE.Mesh(new THREE.TorusGeometry(.055 * k, .0035 * k, 6, 28), gold); n.rotation.x = Math.PI / 2 + .45; n.position.set(0, shoulderY + .0 * h, .028 * k); body.add(n);
    const pend = new THREE.Mesh(new THREE.SphereGeometry(.007 * k, 8, 6), gold); pend.position.set(0, shoulderY - .028 * h, .06 * k); body.add(pend);
    for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.TorusGeometry(hr * .08, hr * .018, 6, 12), gold); e.position.set(sd * hr * .93, hr * .72, hr * .02); e.rotation.y = Math.PI / 2; head.add(e); }
  }
  if (spec.glasses) {   // dark rounded frames, thin temples back to the ears
    const fr = new THREE.MeshStandardMaterial({ color: 0x1c1614, roughness: .3, metalness: .1 }), lens = new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: .05, metalness: .2, transparent: true, opacity: .14, depthWrite: false });
    for (const sd of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(hr * .2, hr * .017, 6, 28), fr); rim.scale.set(1.2, .86, 1); rim.position.set(sd * hr * .34, hr * 1.0, hr * 1.0); head.add(rim);
      const ln = new THREE.Mesh(new THREE.CircleGeometry(hr * .2, 20), lens); ln.scale.set(1.2, .86, 1); ln.position.set(sd * hr * .34, hr * 1.0, hr * 1.0); head.add(ln);
      const tm = new THREE.Mesh(new THREE.BoxGeometry(hr * .03, hr * .04, hr * .95), fr); tm.position.set(sd * hr * .58, hr * 1.04, hr * .52); tm.rotation.y = sd * .14; head.add(tm);
    }
    const br = new THREE.Mesh(new THREE.CapsuleGeometry(hr * .022, hr * .16, 3, 6), fr); br.rotation.z = Math.PI / 2; br.position.set(0, hr * 1.05, hr * 1.04); head.add(br);
  }
  if (spec.print) {   // a soft faded graphic on the front of the tee: a sun, a star and two bars, low contrast
    const fade = c => new THREE.MeshStandardMaterial({ color: c, roughness: .95, transparent: true, opacity: .38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const zf = .114 * k, y0 = shoulderY - .13 * h, grp = new THREE.Group(); grp.position.set(0, y0, zf); body.add(grp);
    const sun = new THREE.Mesh(new THREE.RingGeometry(.022 * k, .034 * k, 20), fade(0xc9a86c)); sun.position.set(-.035 * k, .03 * k, 0); grp.add(sun);
    const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = (i % 2 ? .012 : .028) * k, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const star = new THREE.Mesh(new THREE.ShapeGeometry(st), fade(0xd2b07a)); star.position.set(.045 * k, -.025 * k, 0); grp.add(star);
    for (const [y, c, wd] of [[-.01, 0x8e9aa6, .09], [-.05, 0x9aa7a0, .07]]) { const bar = new THREE.Mesh(new THREE.PlaneGeometry(wd * k, .012 * k), fade(c)); bar.position.set(-.01 * k, y * k, 0); grp.add(bar); }
  }
  P.h = h; P.hipY = hipY; P.k = k; P.child = child; P.len = { thigh, shin, upper, fore, legR, armR };
  return P;
}

// two-bone reach: turn a hip/knee or shoulder/elbow so the end of the limb lands exactly on `target`
// (in body space), with the knee or elbow pointing toward `pole`. bend: 1 = knee (folds back), -1 = elbow (folds forward)
const V = (THREE, x, y, z) => new THREE.Vector3(x, y, z);
function reach(THREE, top, mid, A, B, target, pole, bend) {
  const v = target.clone().sub(top.position), d = Math.max(Math.abs(A - B) + .01, Math.min(A + B - .001, v.length())), dir = v.normalize();
  const c = (A * A + d * d - B * B) / (2 * A * d), perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  const up = dir.clone().multiplyScalar(c).addScaledVector(perp, Math.sqrt(Math.max(0, 1 - c * c)));
  const low = dir.clone().multiplyScalar(d).addScaledVector(up, -A).normalize();
  const Y = up.clone().negate(), Z = low.clone().addScaledVector(up, -low.dot(up)); if (Z.lengthSq() < 1e-8) Z.copy(perp).negate(); Z.normalize().multiplyScalar(-bend);
  const X = Y.clone().cross(Z);
  top.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  mid.rotation.set(bend * Math.acos(Math.max(-1, Math.min(1, up.dot(low)))), 0, 0);
}
// turn a hand or foot to a given orientation in body space
function orient(top, mid, end, q) { end.quaternion.copy(top.quaternion.clone().multiply(mid.quaternion).invert().multiply(q)); }

// put a hand (its palm center) at a point in body space. fingers = where the fingers point, face = where the thumb side (inside of the hand) looks
export function handTo(THREE, P, i, palm, fingers, face, pole) {
  const a = P.arms[i], sd = i ? 1 : -1, Y = fingers.clone().normalize().negate(), Z = face.clone().addScaledVector(Y, -face.dot(Y)).normalize(), X = Y.clone().cross(Z);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  const wrist = palm.clone().add(V(THREE, 0, P.len.armR * .9, 0).applyQuaternion(q));
  reach(THREE, a.sh, a.el, P.len.upper, P.len.fore, wrist, pole || V(THREE, sd * .55, -1, -.35), -1);
  orient(a.sh, a.el, a.hand, q);
}

// poses. The root sits ON the surface: seat = height of the cushion, mattress or floor (not the hips).
//   legs_out: on a bed or the floor, one leg straight, the other knee up with its foot flat
//   sit: on an edge, feet flat on the floor `drop` below the seat
export function pose(P, name, opt = {}) {
  P.rest = () => { const f = P.phone; if (!f || P.figure) pose(P, name, opt); if (f) holdPhone(P.THREE, P); };
  const { THREE, k } = P, { thigh, shin, legR } = P.len;
  P.body.position.set(0, 0, 0); P.body.rotation.set(0, 0, 0);
  for (const l of P.legs) { l.hip.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); l.foot.rotation.set(0, 0, 0); }
  P.arms.forEach((a, i) => { a.sh.rotation.set(0, 0, (i ? 1 : -1) * .08); a.el.rotation.set(0, 0, 0); a.hand.rotation.set(0, 0, 0); });
  for (const l of P.legs) { l.sole.visible = name !== 'legs_out'; l.sock.scale.set(name === 'legs_out' ? .86 : 1, 1, 1); }   // socks on a bed or the floor, no shoe soles
  if (name === 'kneel') {   // sitting back on the heels, on a mattress or the floor
    const up = legR * 2.7, a = Math.asin((up - legR * .9) / thigh); P.body.position.y = up - P.hipY;
    for (const l of P.legs) { l.sole.visible = false; l.hip.rotation.x = -(Math.PI / 2 - a); l.knee.rotation.x = Math.PI - a; l.foot.rotation.x = Math.PI / 2 * .92; }
    P.arms.forEach((a2, i) => { const sd = i ? 1 : -1; handTo(THREE, P, i, V(THREE, sd * .09 * k, P.hipY + legR * .6, thigh * .62), V(THREE, -sd * .25, -.2, 1), V(THREE, 0, 1, 0), V(THREE, sd * .9, -.6, -.5)); });
    return P;
  }
  if (P.figure && name !== 'legs_out' && name !== 'sit') { P.setGrip?.(0, false); P.setGrip?.(1, false); P.arms.forEach((a, i) => { const sd = i ? 1 : -1; a.sh.rotation.set(.05, 0, sd * .09); a.el.rotation.x = -.24 - (i ? .05 : 0); a.hand.rotation.set(-.04, sd * 1.15, 0); }); P.legs.forEach((l, i) => { l.hip.rotation.set(-.02, 0, (i ? 1 : -1) * .015); l.foot.rotation.y = (i ? 1 : -1) * .12; }); if (name === 'stand' && !opt.plain) atEase(THREE, P, opt.side ?? 0); return P; }
  if (P.figure) { P.setGrip(0, false); P.setGrip(1, false); }
  if (name !== 'legs_out' && name !== 'sit') return P;
  const lean = name === 'legs_out' ? -(opt.lean ?? .24) : opt.tilt || 0, hipUp = legR * .85, Q = new THREE.Quaternion();
  P.body.rotation.x = lean; P.body.rotation.z = opt.side || 0; P.body.position.set(0, hipUp - P.hipY * Math.cos(lean), -P.hipY * Math.sin(lean)); P.body.updateMatrix();   // hips stay over the root while the back leans
  const inv = P.body.matrix.clone().invert(), invQ = P.body.quaternion.clone().invert(), sole = .047 * k;
  P.legs.forEach((l, i) => {
    const sd = i ? 1 : -1, x = sd * .078 * k; let ank, foot;
    if (name === 'sit') {
      const y = -(opt.drop ?? .45) + sole, reachDown = hipUp - y, fwd = thigh * .98 + Math.sqrt(Math.max(0, shin * shin - reachDown * reachDown));   // long legs slide the feet forward instead of through the floor
      ank = V(THREE, x + sd * .02, y, Math.max(thigh * .98, fwd * .995) + (opt.feet?.[i] || 0) * k); foot = new THREE.Euler(0, sd * .12, 0);
      if (-y > thigh + shin) { ank.y = hipUp - shin * .985; foot.x = .25; }   // a kid on a high chair: feet hang
    } else if (opt.mid) { ank = V(THREE, x + sd * .03, sole, (thigh + shin) * .86); foot = new THREE.Euler(-.35, sd * .1, 0); }   // changing legs
    else if (i === (opt.swap ? 1 : 0)) { ank = V(THREE, x + sd * .02, .06 * k, (thigh + shin) * .992); foot = new THREE.Euler(-Math.PI / 2 + .3 + (opt.foot || 0), 0, -sd * .15); }
    else { ank = V(THREE, x + sd * .03, sole, (thigh + shin) * .74); foot = new THREE.Euler(0, sd * .1, 0); }
    reach(THREE, l.hip, l.knee, thigh, shin, ank.applyMatrix4(inv), V(THREE, sd * .06, 1, .25), 1);
    orient(l.hip, l.knee, l.foot, invQ.clone().multiply(Q.setFromEuler(foot)));
  });
  // resting hands: on the thighs when sitting, on the mattress or floor beside the hips when the legs are out
  const r = P.len.armR, dir = (x, y, z) => V(THREE, x, y, z).applyQuaternion(invQ);
  P.arms.forEach((a, i) => { const sd = i ? 1 : -1;
    if (name === 'sit' && P.figure) { const z = thigh * (i ? .53 : .47), t = lapTop(THREE, P, z, i) || [hipUp + legR, 0]; handTo(THREE, P, i, V(THREE, sd * (.094 + (i ? .006 : 0)) * k, t[0] + .019 * k, z).applyMatrix4(inv), dir(-sd * .18, -t[1], 1), dir(0, 1, t[1]), dir(sd * .42, -1, -.55)); }   // hands on the thighs, elbows by the ribs, not quite the same on both sides
    else if (name === 'sit') handTo(THREE, P, i, V(THREE, sd * .082 * k, hipUp + legR + r * .5, thigh * .66).applyMatrix4(inv), dir(-sd * .25, -.08, 1), dir(0, 1, 0), dir(sd * .9, -.6, -.5));
    else handTo(THREE, P, i, V(THREE, sd * .25 * k, r * .5, -.1 * k).applyMatrix4(inv), dir(sd * .25, 0, 1), dir(0, 1, 0), dir(sd * .6, 0, -1)); });
  return P;
}

// both hands under a thing carried against the body. p: its bottom center in body space, w: its width, d: its depth
export function holdUnder(THREE, P, p, w, d) {
  P.arms.forEach((a, i) => { const sd = i ? 1 : -1, r = P.len.armR; handTo(THREE, P, i, V(THREE, p.x + sd * (w / 2 - r * .5), p.y - (P.figure ? .017 * P.k : r * .4), p.z + d * .12), V(THREE, -sd * .35, .05, 1), V(THREE, 0, P.figure ? -1 : 1, 0), V(THREE, sd * .5, -1, -.5)); });
}
// k 0 = arms down (or on the lap if seated), .5 = open toward whoever is in front, 1 = around them. up: how high to reach, body space y
export function hugArms(THREE, P, k, up) {
  const h = P.h, y = up ?? P.hipY + .24 * h;
  if (!k) { P.rest?.(); return; }
  P.arms.forEach((a, i) => { const sd = i ? 1 : -1; if (k < 1) handTo(THREE, P, i, V(THREE, sd * (P.figure ? .145 : .24) * h, y, .2 * h), V(THREE, sd * (P.figure ? .06 : .25), .15, 1), V(THREE, P.figure ? sd : -sd, .3, 0), V(THREE, sd * .6, -1, -.2));
    else handTo(THREE, P, i, V(THREE, sd * .085 * h, y, (P.figure ? .295 : .335) * h), V(THREE, -sd * .45, .05, 1), V(THREE, P.figure ? sd : -sd, .2, 0), V(THREE, sd * .7, -1, 0)); });   // out past him on both sides, the way a hug looks from inside it
}

// a phone in both hands in front of the chest: the screen faces her, fingers behind it, thumbs over the lower half
export function holdPhone(THREE, P, o = {}) {
  if (P.holdPhone) return P.holdPhone(o, handTo);   // real hands: one hand holds it, the other is free
  const k = P.k, w = .075, hh = .15;
  if (P.phone) P.phone.removeFromParent();
  const phone = new THREE.Mesh(new THREE.BoxGeometry(w, hh, .009), new THREE.MeshStandardMaterial({ color: 0x1d1f26, roughness: .35 }));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.066, .138), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xbfd3ff, emissiveIntensity: .7 }));
  screen.position.z = .0051; phone.add(screen);
  const n = V(THREE, 0, .55, -.835).normalize(), u = V(THREE, 0, .835, .55).normalize(), X = u.clone().cross(n);   // n: out of the screen, toward her eyes; u: the phone's top
  phone.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, u, n));
  phone.position.set(0, P.hipY + .215 * P.h + (o.y || 0), .2 * P.h + (o.z || 0)); P.body.add(phone); phone.updateMatrix();
  const at = (x, y, z) => V(THREE, x, y, z).applyMatrix4(phone.matrix), way = (x, y, z) => V(THREE, x, y, z).applyQuaternion(phone.quaternion);
  P.arms.forEach((a, i) => {
    const sd = i ? 1 : -1, px = Math.sign(way(1, 0, 0).x) * sd, r = P.len.armR;      // px: which side of the phone this hand is on, in the phone's own x
    if (P.figure) handTo(THREE, P, i, at(px * .040, -.078, -.0045 - .016 * k), way(-px * .75, 1, 0), way(0, 0, -1)); else handTo(THREE, P, i, at(px * .036, -.045, -.0045 - r * .45), way(-px * .38, 1, 0), way(0, 0, 1));
    // the thumb comes around the edge and rests on the glass
    P.body.updateMatrix(); a.sh.updateMatrix(); a.el.updateMatrix(); a.hand.updateMatrix();
    const M = a.sh.matrix.clone().multiply(a.el.matrix).multiply(a.hand.matrix).invert();
    const t0 = at(px * .044, -.055, .006).applyMatrix4(M), t1 = at(px * .014, -.022, .013).applyMatrix4(M);
    a.thumb.position.copy(t0).add(t1).multiplyScalar(.5); a.thumb.quaternion.setFromUnitVectors(V(THREE, 0, 1, 0), t1.sub(t0).normalize()); a.thumb.scale.set(.8, 1.15, .8);
  });
  P.phone = phone; return phone;
}

// Jack, the family dog: a retriever lying down, head near his front paws. stage 0 = younger (richer orange,
// little white), 2 = now (from Eric's photos: white face, forehead and chest with soft edges into the gold,
// gold back going gray-white along the spine, wide floppy cream ears, a long white muzzle with freckles),
// 1 = in between. The coat is painted per vertex (soft edges, fur streaks), not separate shapes.
// Origin on the floor under his chest, facing +z.
export function makeDog(THREE, stage = 2) {
  const t = stage / 2, C = c => new THREE.Color(c);
  const lerpC = (a, b, k) => C(a).lerp(C(b), k);
  const GOLD = lerpC(0xd07a34, 0xcf9c5e, t), GOLD_DK = lerpC(0xa95a22, 0xa97a46, t), WHITE = C(0xf3efe6), SPINE = C(0xe0d8c8), CREAM = lerpC(0xcd7a36, 0xe6cda6, t), TAN = lerpC(0xcf8a48, 0xdcbb92, t);
  const ss = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
  const fur = (c, p) => { const n = (hash(p.x, p.y, p.z) - .5) * .09 + Math.sin(p.x * 90 + p.z * 25) * .025; return c.clone().multiplyScalar(1 + n); };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, metalness: 0 });
  const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
  const root = new THREE.Group(); root.userData.dog = true;
  const parts = [];   // [mesh, colorFn, space] painted once everything is placed
  const add = (geo, parent, fn, space = 'root') => { const m = sh(new THREE.Mesh(geo, mat)); parent.add(m); parts.push([m, fn, space]); return m; };
  // body coat, in root space: gold, a white chest and neck in front, a pale streak down the spine as he ages
  const bodyC = p => {
    let c = GOLD.clone().lerp(GOLD_DK, ss(.12, 0, p.y) * .35);                    // a little darker low on the sides
    const chest = ss(.14 + .1 * (1 - t), .3, p.z) * ss(.34, .22, p.y);   // white bib in front
    c.lerp(WHITE, Math.min(1, chest * (.55 + .45 * t)));
    c.lerp(SPINE, ss(.27, .34, p.y) * ss(.11, .02, Math.abs(p.x)) * t * .85);      // graying along the spine, blended into the coat
    return fur(c, p);
  };
  const legC = p => fur(TAN.clone().lerp(WHITE, Math.min(1, ss(.06, .03, p.y) * .8 + ss(.43, .52, p.z) * .9)), p);
  // head coat, in head space: white face; when older the white covers the forehead, young he has a thin blaze
  const headC = p => {
    const blaze = .012 + .123 * t, edge = .035;
    const white = Math.max(ss(blaze + edge, blaze, Math.abs(p.x)) * ss(.13, .05, p.y), ss(-.02 + .06 * (1 - t), -.06, p.y) * ss(-.02, .06, p.z));
    return fur(GOLD.clone().lerp(WHITE, Math.min(1, white * (.2 + .8 * t))), p);
  };
  const muzC = p => fur(lerpC(0xd88f4e, 0xf4f0e8, t * t).lerp(WHITE, ss(-.04, -.08, p.y) * .4 * t), p);   // young: orange muzzle
  const earC = p => fur(CREAM.clone().lerp(GOLD_DK, ss(-.02, -.16, p.y) * .25), p);
  const cap = (r, l, seg = 18) => new THREE.CapsuleGeometry(r, l, 8, seg);
  const sph = (r) => new THREE.SphereGeometry(r, 22, 16);

  const lying = [], upLegs = [];
  const body = add(cap(.17, .44), root, bodyC); body.rotation.x = Math.PI / 2; body.scale.set(1, 1, .82); body.position.set(0, .19, -.06);
  const chest = add(sph(.16), root, bodyC); chest.scale.set(1, 1.05, .9); chest.position.set(0, .2, .2);
  for (const s of [-1, 1]) {
    const hn = add(sph(.14), root, bodyC); hn.scale.set(.75, .95, 1.1); hn.position.set(s * .12, .15, -.25);
    const hp = add(cap(.045, .14), root, legC); hp.rotation.x = Math.PI / 2; hp.position.set(s * .16, .045, -.14);
    const hpw = add(sph(.05), root, legC); hpw.scale.set(1, .6, 1.3); hpw.position.set(s * .16, .03, -.03);
    const fl = add(cap(.042, .2), root, legC); fl.rotation.x = Math.PI / 2; fl.position.set(s * .08, .045, .36);
    const fp = add(sph(.045), root, legC); fp.scale.set(1, .6, 1.3); fp.position.set(s * .08, .028, .5);
    lying.push(hp, hpw, fl, fp);
    for (const [z, r] of [[-.24, .05], [.2, .045]]) {   // standing legs, hidden until he gets up: a pivot at the hip or shoulder, a leg and a paw
      const pv = new THREE.Group(); pv.position.set(s * .1, .4, z); root.add(pv); upLegs.push(pv);
      const lg = add(cap(r, .3), pv, legC); lg.position.y = -.17; const pw = add(sph(r * 1.12), pv, legC); pw.scale.set(1, .6, 1.3); pw.position.set(0, -.37, .02);
    }
  }
  const tail = new THREE.Group(); tail.position.set(0, .14, -.42); root.add(tail);
  const tl = add(cap(.05, .3), tail, p => fur(GOLD.clone().lerp(CREAM, .3), p)); tl.rotation.set(Math.PI / 2 - .25, 0, .3); tl.position.set(.06, -.06, -.17);
  const tf = add(new THREE.ConeGeometry(.06, .26, 8), tail, p => fur(CREAM.clone().lerp(WHITE, .3 * t), p)); tf.rotation.set(-Math.PI / 2 + .25, 0, .3); tf.position.set(.1, -.09, -.33);   // feathered tail tip
  const neck = new THREE.Group(); neck.position.set(0, .27, .26); root.add(neck);
  const nk = add(cap(.1, .12), neck, bodyC); nk.rotation.x = .9; nk.position.set(0, -.02, .06);
  const head = new THREE.Group(); head.position.set(0, .03, .16); neck.add(head);
  const skull = add(sph(.112), head, headC, 'head'); skull.scale.set(1, .9, 1.05);
  const muz = add(sph(.07), head, muzC, 'head'); muz.scale.set(.95, .72, 1.45); muz.position.set(0, -.045, .125);   // a longer, blunt muzzle
  const dark = new THREE.MeshStandardMaterial({ color: 0x2e2422, roughness: .5 });
  const nose = sh(new THREE.Mesh(new THREE.SphereGeometry(.024, 14, 10), dark)); nose.scale.set(1.25, .85, 1); nose.position.set(0, -.02, .222); head.add(nose);
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.0045, 5, 4), dark); const a = (i / 8 - .5) * 2.2, side = i % 2 ? 1 : -1; f.position.set(side * (.025 + (i % 3) * .008), -.04 - (i % 4) * .006, .19 - (i % 3) * .012); head.add(f); }   // freckles near the nose
  for (const s of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3a2a22, roughness: .6 })); rim.scale.set(1.15, .85, .5); rim.position.set(s * .05, .015, .092); head.add(rim);
    const e = new THREE.Mesh(new THREE.SphereGeometry(.017, 10, 8), new THREE.MeshStandardMaterial({ color: 0x24170f, roughness: .2 })); e.scale.set(1, 1, .6); e.position.set(s * .05, .016, .098); head.add(e);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(.004, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff })); gl.position.set(s * .05 - .005, .022, .107); head.add(gl);
  }
  // ears: wide, floppy, rounded triangles set at the sides of the head, with a little feathering along the edge
  const earShape = new THREE.Shape(); earShape.moveTo(-.055, 0); earShape.quadraticCurveTo(-.085, -.11, -.02, -.17); earShape.quadraticCurveTo(.03, -.18, .06, -.12); earShape.quadraticCurveTo(.07, -.05, .045, 0); earShape.lineTo(-.055, 0);
  const earGeo = new THREE.ExtrudeGeometry(earShape, { depth: .012, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2, curveSegments: 10 }); earGeo.translate(0, 0, -.006);
  const ears = [-1, 1].map(s => {
    const ep = new THREE.Group(); ep.position.set(s * .1, .055, -.015); head.add(ep);
    const ear = add(earGeo, ep, earC, 'head'); ear.rotation.set(0, s * (Math.PI / 2 - .75), s * .32); ear.position.set(s * .012, 0, .005);
    return ep;
  });
  // paint the coat now that everything has its place
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(head.matrixWorld).invert(), v = new THREE.Vector3(), M = new THREE.Matrix4();
  for (const [m, fn, space] of parts) {
    const g = m.geometry = m.geometry.clone(), pos = g.attributes.position, col = new Float32Array(pos.count * 3);
    M.copy(m.matrixWorld); if (space === 'head') M.premultiply(inv);
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(M); const c = fn(v); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const LIFT = .25, lifted = root.children.filter(c => !lying.includes(c) && !upLegs.includes(c) && c !== neck).map(c => [c, c.position.y]); let stepN = 0;
  const D = { root, neck, head, ears, tail, pose: 'down' };
  D.set = (p) => {   // held poses: down (chin on the paws), up (head lifted)
    D.pose = p; const st = p === 'stand' || p === 'walk';   // stand; walk swaps between two held strides each time it is set
    for (const [c, y] of lifted) c.position.y = y + (st ? LIFT : 0);
    for (const m of lying) m.visible = !st; if (p === 'walk') stepN++;
    upLegs.forEach((g, i) => { g.visible = st; g.rotation.x = p === 'walk' ? ((i === 0 || i === 3) === (stepN % 2 === 0) ? .4 : -.35) : 0; });
    if (st) { neck.rotation.x = -.1; neck.position.y = .29 + LIFT; head.rotation.x = .1; return; }
    if (p === 'up') { neck.rotation.x = -.15; neck.position.y = .29; head.rotation.x = -.05; }
    else { neck.rotation.x = .55; neck.position.y = .25; head.rotation.x = .25; }
  };
  D.set('down');
  return D;
}
