// What people and Jack do when nobody needs them: sit, fold laundry, scroll, play, sip, walk a few steps, lie back down.
// Everything is held poses, like the rest of the game. Whoever a step needs first goes back to where the story put them (settle), then the step runs.
// makeLife(C) once; start() after a scene is built, frame(now) every frame, settle(ids, next) before a step uses someone.
import { pose, handTo, holdPhone, holdUnder } from './people3d.js';
import { stride, plant, palmOn, gripBar, phoneIn, padHold, lapTop } from './figure3d.js';
import { towelPile } from './soft3d.js';
import { present } from './props3d.js';

const SETTLE = new Set(['look', 'hug', 'towels', 'walkto', 'leave', 'runto', 'hop', 'eat', 'pov', 'hide']), LOCK = new Set(['hug', 'towels', 'walkto', 'leave', 'runto', 'hop']);

export function makeLife(C) {
  const { THREE, P3, cam } = C, V = (x, y, z) => new THREE.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a), std = (color, roughness = .8, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
  let actors = {}, dog = null, runLock = [], hitT = 0;
  const ground = (x, y) => { const [a, , b] = P3(x, y); return V(a, 0, b); };

  /* ---- one person ---- */
  class Actor {
    constructor(P) {
      const s = P.spec; this.P = P; this.k = P.h / 1.65; this.id = s.id; this.seat = s.seat || 0; this.scale = s.scale || 1; this.home = { pos: P.root.position.clone(), yaw: P.root.rotation.y }; this.home0 = this.home; this.standing = s.pose === 'stand';
      this.props = {}; this.until = 0; this.gen = null; this.held = false; this.locked = 0; this.off = false; this.moved = false; this.calm = false; this.away = false; this.down0 = P.headDown;
    }
    /* poses. All points are measured from the root: x to her left hand's side (+), y up from what she sits or stands on, z forward; metres at an adult's size */
    base() { const P = this.P, s = P.spec; if (this.home !== this.home0) { P.gaze = null; P.grin = false; this.away = false; return; } P.root.position.copy(this.home.pos); P.root.rotation.y = this.home.yaw; pose(P, s.pose, { drop: this.seat / this.scale }); if (this.plan === 'minding') { this.ease(0); this.hipHand(1); } if (s.phone) holdPhone(THREE, P); P.headDown = this.down0; P.gaze = null; P.grin = false; this.away = false; }
    sit(o = {}) { pose(this.P, 'sit', { drop: this.seat / this.scale, ...o }); }
    toBody(v) { const b = this.P.body; b.updateMatrix(); return v.applyMatrix4(b.matrix.clone().invert()); }
    dir(x, y, z) { return V(x, y, z).applyQuaternion(this.P.body.quaternion.clone().invert()); }
    // a flat hand's palm against a surface: at, the way the surface faces, the way the fingers point
    palm(i, at, n, f, pole) { const sd = i ? 1 : -1, k = this.k; palmOn(THREE, this.P, i, this.toBody(V(...at).multiplyScalar(k)), this.dir(...n), this.dir(...f), handTo, this.dir(...(pole || [sd * .45, -1, -.5]))); }
    // a closed hand around a bar: its middle, the way it runs (little finger to thumb), the way the fingers reach
    grip(i, at, axis, f, pole) { const sd = i ? 1 : -1; gripBar(THREE, this.P, i, this.toBody(V(...at).multiplyScalar(this.k)), this.dir(...axis), this.dir(...f), handTo, this.dir(...(pole || [sd * .4, -1, -.45]))); }
    lap(z = .25) { const t = lapTop(THREE, this.P, z * this.k); return (t ? t[0] : this.P.len.legR * 1.85 + .012 * this.k) / this.k; }   // the top of her thighs above the seat, z in front of her
    clasp() { const y = this.lap(.19) + .002; this.palm(0, [-.020, y, .180], [0, 1, 0], [.80, 0, .60], [-.5, -1, -.45]); this.palm(1, [.022, y + .024, .188], [0, 1, 0], [-.80, 0, .60], [.5, -1, -.45]); }
    // one forearm up and open, the way people talk with their hands; n picks between two held positions
    talkHand(i, n) { const sd = i ? 1 : -1, L = this.lap(); this.palm(i, n ? [sd * .185, L + .255, .235] : [sd * .155, L + .215, .235], n ? [-sd * .70, .45, .45] : [-sd * .62, .72, .20], n ? [sd * .22, .80, .55] : [sd * .04, .66, .75], [sd * .35, -1, -.35]); }
    rest(i, o = 0) { const sd = i ? 1 : -1, z = .195 + o + (i ? .015 : 0), t = lapTop(THREE, this.P, z * this.k, i), f = t ? t[1] : 0; this.palm(i, [sd * .092, t ? t[0] / this.k + .001 : this.lap(), z], [0, 1, f], [-sd * .20, -f, 1]); }
    wave(i, n) { const sd = i ? 1 : -1, s = this.P.arms[i].sh.position, k = this.k; handTo(THREE, this.P, i, V(s.x + sd * (.10 + n * .055) * k, s.y + .10 * k, .27 * k), V(sd * (n ? .42 : -.12), 1, .06), V(0, .05, -1), V(sd * .55, -1, -.1)); this.P.setGrip?.(i, false); }
    hipHand(i) { const sd = i ? 1 : -1, k = this.k, y = this.P.hipY + .075 * k; palmOn(THREE, this.P, i, V(sd * .158 * k, y, .035 * k), V(sd, .15, .25), V(-sd * .30, -.75, .75), handTo, V(sd * 1, -.1, -.75)); }
    ease(side) { pose(this.P, 'stand', { side }); }   // weight on one leg
    // bent over at the hips, feet where they were
    bend(a) { const P = this.P; pose(P, 'stand', { plain: true }); P.body.rotation.x = a; P.body.position.set(0, P.hipY * (1 - Math.cos(a)), -P.hipY * Math.sin(a) - .05 * this.k); for (const l of P.legs) { l.hip.rotation.x = -a - .06; l.knee.rotation.x = .10; l.foot.rotation.x = -.04; } }
    phoneAt(dy, dz) { holdPhone(THREE, this.P, { y: dy * this.k, z: dz * this.k }); this.P.headDown = .55; }
    phoneOff() { const P = this.P; if (P.phone) { P.phone.removeFromParent(); P.phone = null; } }
    show(name, make, parent) { let g = this.props[name]; if (!g) { g = this.props[name] = make(); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); } if (parent && g.parent !== parent) parent.add(g); g.visible = true; return g; }
    hideProps() { for (const n in this.props) if (!this.props[n].userData.stays) this.props[n].visible = false; }
    prop(name) { return this.props[name]; }
    look(at) { this.P.gaze = at; }
    yaw(to) { this.P.root.rotation.y = to; }
    near(d) { return Math.hypot(cam.position.x - this.P.root.position.x, cam.position.z - this.P.root.position.z) < d; }
    here() { return (this.P.spec.room || []).includes(C.S.at) || C.S.sitting; }
    // the step on screen is asking him to come and tap this person
    wanted() { const st = C.SC?.steps?.[C.S.step]; return !C.S.cut && st?.goal?.tap === 'person:' + this.id && this.here(); }
    /* a walk in held steps along points of the house map. It stops and waits when he is standing right there */
    *walk(pts, { pace = 250, len = .42, carry = null, hurry = false } = {}) {
      const P = this.P; let n = 0; this.moved = this.away = true; P.gaze = null; P.headDown = 0; P.root.position.y = 0;
      for (const [x, y] of pts) {
        const b = ground(x, y), a = P.root.position.clone(), d = a.distanceTo(b); if (d < .04) continue; const to = Math.atan2(b.x - a.x, b.z - a.z), dy = wrap(to - P.root.rotation.y);
        if (Math.abs(dy) > .9) { pose(P, 'stand'); carry?.(); P.root.rotation.y += dy / 2; yield 150; } P.root.rotation.y = to;
        const m = Math.max(1, Math.round(d / (len * this.k)));
        for (let j = 1; j <= m; j++) { const q = a.clone().lerp(b, j / m); let w = 0;
          while (!hurry && w++ < 40 && Math.hypot(cam.position.x - q.x, cam.position.z - q.z) < .8 && Math.hypot(cam.position.x - q.x, cam.position.z - q.z) < Math.hypot(cam.position.x - P.root.position.x, cam.position.z - P.root.position.z)) { pose(P, 'stand'); carry?.(); yield 400; }
          const f = n++ % 2 ? 1 : -1, L = d / m, T = hurry ? 170 : pace; P.root.position.lerp(q, .5); stride(THREE, P, -f, L, true); carry?.(); yield T * .42; P.root.position.copy(q); stride(THREE, P, f, L); carry?.(); yield T * .58; }
      }
      P.body.position.set(0, 0, 0); pose(P, 'stand'); carry?.(); yield 180;
    }
    *turn(yaw) { const d = wrap(yaw - this.P.root.rotation.y); if (Math.abs(d) > .9) { this.P.root.rotation.y += d / 2; yield 150; } this.P.root.rotation.y = yaw; yield 60; }
    // down onto a seat, or up from it, through one held half-way pose. at: the root on the seat (house map), seat: its height, yaw: which way she faces
    *seatDown(at, seat, yaw, arms) { const P = this.P, g = ground(...at), f = V(Math.sin(yaw), 0, Math.cos(yaw)); yield* this.turn(yaw);
      P.root.position.copy(g).addScaledVector(f, .10); P.root.position.y = seat + .13; pose(P, 'sit', { drop: seat + .13, tilt: .42 }); arms?.(); yield 210; P.root.position.copy(g); P.root.position.y = seat; pose(P, 'sit', { drop: seat }); arms?.(); yield 260; }
    *seatUp(at, seat, stand, arms) { const P = this.P, f = V(Math.sin(P.root.rotation.y), 0, Math.cos(P.root.rotation.y)), g = ground(...at); P.gaze = null;
      P.root.position.copy(g).addScaledVector(f, .10); P.root.position.y = seat + .13; pose(P, 'sit', { drop: seat + .13, tilt: .45 }); arms?.(); yield 230; P.root.position.copy(ground(...stand)); pose(P, 'stand'); arms?.(); yield 260; }
  }

  /* ---- things they hold ---- */
  const cloth = (w, h, color) => { const g = new THREE.PlaneGeometry(w, h, 10, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w, y = .5 - p.getY(i) / h; p.setZ(i, Math.sin(x * 11) * .012 * y + Math.sin(x * 23 + y * 4) * .005 * y); p.setY(i, p.getY(i) - h / 2 - Math.cos(x * Math.PI) * -.0 - .02 * (1 - 4 * x * x)); } g.computeVertexNormals(); return new THREE.Mesh(g, std(color, .95, { side: THREE.DoubleSide })); };
  const folded = color => { const g = new THREE.Group(); g.add(towelPile(THREE, [[.26, .040, .20, color]])); return g; };
  const heap = (r, cols) => { const g = new THREE.Group(); cols.forEach((c, i) => { const s = new THREE.IcosahedronGeometry(r * (.62 - i * .05), 2), p = s.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), m = 1 + .13 * Math.sin(x * 47 + i) * Math.sin(z * 53 + i * 2) + .08 * Math.sin(y * 71); p.setXYZ(j, x * m, y * m * .55, z * m); } s.computeVertexNormals(); const m = new THREE.Mesh(s, std(c, .95)); m.position.set(Math.cos(i * 2.2) * r * .42, i * .02, Math.sin(i * 2.2) * r * .42); g.add(m); }); return g; };
  const hamper = () => { const g = new THREE.Group(), m = std(0xe9e6df, .7), h = .50, r0 = .175, r1 = .215; const body = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 28, 1, true), std(0xe9e6df, .7, { side: THREE.DoubleSide })); body.position.y = h / 2; g.add(body); const base = new THREE.Mesh(new THREE.CylinderGeometry(r0, r0, .012, 28), m); base.position.y = .006; g.add(base);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r1, .012, 8, 36), m); rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim); const dk = std(0xb9b4a8, .8);   // rows of slots
    for (let j = 0; j < 4; j++) for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, y = .11 + j * .095, r = r0 + (r1 - r0) * y / h + .0012, s = new THREE.Mesh(new THREE.PlaneGeometry(.022, .06), dk); s.position.set(Math.sin(a) * r, y, Math.cos(a) * r); s.rotation.y = a; g.add(s); }
    const c = heap(.21, [0xf2eee5, 0xc9d6dc, 0xe3cfcf, 0xdde6dc]); c.position.y = h - .02; g.add(c); g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); return g; };
  const mug = color => { const g = new THREE.Group(), m = std(color, .4); const b = new THREE.Mesh(new THREE.CylinderGeometry(.037, .034, .092, 22), m); g.add(b); const t = new THREE.Mesh(new THREE.CircleGeometry(.033, 20), std(0x5a3622, .35)); t.rotation.x = -Math.PI / 2; t.position.y = .0465; g.add(t); return g; };
  const glass = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(.033, .028, .115, 20, 1, true), std(0xdfeaf0, .08, { transparent: true, opacity: .32, side: THREE.DoubleSide }))); const w = new THREE.Mesh(new THREE.CylinderGeometry(.030, .027, .075, 20), std(0xcfe2ec, .1, { transparent: true, opacity: .45 })); w.position.y = -.018; g.add(w); return g; };
  const toyCar = color => { const g = new THREE.Group(), m = std(color, .45), d = std(0x1d1e22, .7), w = std(0xbcd3df, .3); const b = new THREE.Mesh(new THREE.BoxGeometry(.060, .026, .125), m); b.position.y = .028; g.add(b); const c = new THREE.Mesh(new THREE.BoxGeometry(.050, .024, .062), w); c.position.set(0, .051, -.006); g.add(c); const t = new THREE.Mesh(new THREE.BoxGeometry(.050, .006, .056), m); t.position.set(0, .065, -.006); g.add(t);
    for (const x of [-.030, .030]) for (const z of [-.040, .040]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .012, 14), d); q.rotation.z = Math.PI / 2; q.position.set(x, .016, z); g.add(q); } return g; };
  const blocks = () => { const g = new THREE.Group(); [[0xc2493d, 0, 0, .1], [0x3f73a8, .065, .01, .5], [0xe0b13e, .03, .055, -.3]].forEach(([c, x, y, r], i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, .05), std(c, .6)); b.position.set(x, .025 + (i === 2 ? .05 : 0), i === 2 ? .004 : i * .012); b.rotation.y = r; g.add(b); }); return g; };

  /* ---- what each of them does. Every yield is a pose held for that many milliseconds ---- */
  const FACE = C.FACE, S = () => C.S, COL = [0xf2eee5, 0xc9d6dc, 0xe3cfcf, 0xdde6dc, 0xefe3c6];
  const ACT = {
    // age 10, Dad's old room then hers: folding laundry on the edge of the bed, up for more from the hamper, over to the dresser with the pile
    *laundry(A) {
      const P = A.P, BED = { at: [-7.92, .855], seat: .575, yaw: Math.PI * 2 + FACE.S + Math.PI, stand: [-7.92, .30] }, HAM = [-8.66, -.86], T = P.towels || null; let n = A.n ?? 2;
      const ham = A.show('hamper', hamper, C.H.scene); ham.userData.stays = true; ham.position.copy(ground(...HAM));
      const pile = A.show('pile', () => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const f = folded(COL[i]); f.position.set((i % 2) * .008, i * .041, (i % 3) * .006); f.rotation.y = (i % 3 - 1) * .05; g.add(f); } return g; }, C.H.scene); pile.userData.stays = true;
      const bedPile = () => { pile.position.copy(ground(-8.35, .93)); pile.position.y = BED.seat + .004; pile.rotation.set(0, 0, 0); }, count = m => { A.n = n = m; pile.children.forEach((c, i) => c.visible = i < m); };
      if (T) { T.userData.home ||= T.position.clone(); C.H.scene.add(T); T.position.copy(ground(-7.48, .93)); T.position.y = BED.seat + .004; T.rotation.set(0, 0, 0); }   // the stack he comes for waits on the bed beside her
      if (pile.parent !== C.H.scene) C.H.scene.add(pile); bedPile(); count(n);
      const seated = P.root.position.distanceTo(V(...ground(...BED.at).toArray()).setY(BED.seat)) < .05;
      if (!seated) { if (A.fresh) { P.root.position.copy(ground(...BED.at)); P.root.position.y = BED.seat; P.root.rotation.y = BED.yaw; } else { yield* A.walk([[-7.92, .10], BED.stand]); yield* A.seatDown(BED.at, BED.seat, BED.yaw); } } A.away = true; A.seat = BED.seat;
      const sheet = c => { const m = A.show('sheet', () => cloth(.36, .27, 0xffffff), P.body); m.material.color.setHex(c); return m; }, half = c => { const m = A.show('half', () => cloth(.18, .26, 0xffffff), P.body); m.material.color.setHex(c); return m; };
      const put = (m, x, y, z, rx = 0) => { m.position.copy(A.toBody(V(x, y, z).multiplyScalar(A.k))); m.quaternion.copy(P.body.quaternion).invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0))); };
      const fold = function* (c) { const L = A.lap(); P.headDown = .38;
        A.sit({ tilt: .06 }); const s = sheet(c); put(s, 0, L + .30, .30, -.12); A.grip(0, [-.165, L + .295, .30], [1, 0, 0], [0, .35, 1]); A.grip(1, [.165, L + .295, .30], [-1, 0, 0], [0, .35, 1]); yield rnd(700, 1000);
        s.visible = false; const h = half(c); put(h, 0, L + .27, .28, -.12); A.grip(0, [-.075, L + .265, .28], [1, 0, 0], [0, .35, 1]); A.grip(1, [.075, L + .265, .28], [-1, 0, 0], [0, .35, 1]); yield 620;
        h.visible = false; const f = A.show('flat', () => folded(0xffffff), P.body); f.traverse(m => { if (m.isMesh && m.material.color) { m.material = m.material.clone(); m.material.color.setHex(c); } }); A.sit({ tilt: .14 }); put(f, 0, L + .002, .27); A.palm(0, [-.075, L + .044, .27], [0, 1, 0], [.35, 0, 1]); A.palm(1, [.085, L + .044, .25], [0, 1, 0], [-.35, 0, 1]); yield 560;
        A.palm(0, [-.075, L + .044, .23], [0, 1, 0], [.35, 0, 1]); A.palm(1, [.03, L + .044, .31], [0, 1, 0], [-.35, 0, 1]); yield 560;
        // onto the pile beside her
        put(f, -.24, L + .13, .16); A.grip(0, [-.345, L + .15, .17], [0, 0, 1], [.9, .1, .3]); A.palm(1, [-.13, L + .15, .17], [1, .2, 0], [-.3, 0, 1]); P.headDown = .3; yield 330;
        f.visible = false; count(Math.min(5, n + 1)); A.sit(); A.palm(0, [-.36, .045 * n + .012, .10], [0, 1, 0], [-.2, 0, 1], [-.9, -.6, -.6]); A.rest(1); yield 700; };
      for (;;) {
        while (n < 5) { yield* fold(COL[n % 5]); if (Math.random() < .3) { A.sit(); P.headDown = 0; yield rnd(900, 1500); } if (n === 3 && !A.calm) break; }
        if (A.calm) { A.sit(); A.clasp(); yield 2500; continue; }
        if (n < 5) {   // up for another one from the hamper
          yield* A.seatUp(BED.at, BED.seat, BED.stand); yield* A.walk([[-7.98, -.12], [-8.34, -.62]]); yield* A.turn(Math.atan2(ground(...HAM).x - P.root.position.x, ground(...HAM).z - P.root.position.z));
          const w = A.show('grab', () => { const g = heap(.12, [0xffffff]); return g; }, P.body); w.traverse(m => m.isMesh && m.material.color.setHex(COL[n % 5])); w.visible = false;
          A.bend(.62); P.headDown = .25; A.reachDown(.60, .33); yield 520; w.visible = true; A.bend(.50); A.reachDown(.70, .33); w.position.copy(A.toBody(V(0, .70, .35).multiplyScalar(A.k))); yield 380;
          const carry = () => { P.headDown = .1; w.position.set(0, P.hipY + .17 * A.k, .20 * A.k); A.hug2(.10, .17, .21); }; pose(P, 'stand'); carry(); yield 260;
          yield* A.walk([[-7.98, -.12], BED.stand], { carry }); w.visible = false; yield* A.seatDown(BED.at, BED.seat, BED.yaw);
        } else {      // five folded: over to the dresser with them, then back
          let t = 0; while ((C.S.at === 'dad_room' || C.S.at === 'dad_bedside') && t++ < 12 && !A.gone) { A.sit(); P.headDown = 0; t % 2 ? A.clasp() : (A.rest(0), A.rest(1)); yield 2200; if (A.calm) break; } if (C.S.at === 'dad_room' || C.S.at === 'dad_bedside' || A.calm) { continue; }
          yield* A.seatUp(BED.at, BED.seat, BED.stand); P.body.add(pile); const carry = () => { pile.position.set(0, P.hipY + .10 * A.k, .20 * A.k); pile.rotation.set(0, 0, 0); holdUnder(THREE, P, pile.position, .27, .20); }; carry(); yield 300;
          yield* A.walk([[-7.30, .12], [-6.35, .12], [-6.02, .95]], { carry }); yield* A.turn(Math.atan2(1, 0)); C.H.scene.add(pile); pile.position.copy(ground(-5.52, 1.05)); pile.position.y = .886; pile.rotation.y = Math.PI / 2; A.palm(0, [-.08, 1.10, .36], [0, 1, 0], [.2, 0, 1]); A.palm(1, [.08, 1.10, .36], [0, 1, 0], [-.2, 0, 1]); yield 900;
          yield* A.walk([[-6.35, .12], [-7.30, .12], BED.stand]); bedPile(); count(0); yield* A.seatDown(BED.at, BED.seat, BED.yaw);
        }
      }
    },
    // waiting for him where the step needs her: weight from one leg to the other, a hand on her hip
    *stand(A) { const P = A.P; for (;;) { A.ease(0); if (P.towels) A.holdStack(); yield rnd(2200, 3200); A.ease(1); if (P.towels) A.holdStack(); else A.hipHand(1); yield rnd(2600, 3800); } },
    // on a bed with her phone: reading, a flick of the screen, legs the other way round, phone down for a moment
    *phoneBed(A) { const P = A.P; let swap = false; const lie = (o = {}) => { pose(P, 'legs_out', { swap, ...o }); };
      for (;;) { for (let j = 0; j < 2; j++) { lie(); A.phoneAt(0, 0); yield rnd(1300, 2000); A.phoneAt(.012, -.006); yield 320; A.phoneAt(0, 0); yield 900; lie({ foot: .34 }); A.phoneAt(0, 0); yield 420; lie({ foot: -.1 }); A.phoneAt(0, 0); yield 420; }
        lie({ lean: .17 }); A.phoneAt(.03, -.02); yield 1500; swap = !swap; lie({ mid: true }); A.phoneAt(.01, 0); yield 230; lie(); A.phoneAt(0, 0); yield 2200;
        lie(); A.phoneAt(-.10, .03); P.headDown = 0; yield rnd(1100, 1700); lie(); A.phoneAt(.02, -.01); yield 900; } },
    // on the edge of a seat with a phone (Mom at night, on her bed)
    *phoneSit(A) { const P = A.P;
      for (;;) { for (let j = 0; j < 3; j++) { A.sit({ tilt: .10 }); A.phoneAt(-.03, .03); yield rnd(1800, 2800); A.phoneAt(-.018, .024); yield 320; }
        A.sit({ tilt: .03 }); A.phoneAt(0, 0); yield 1700; A.sit({ tilt: .10, feet: [.05, -.05] }); A.phoneAt(-.03, .03); yield 2400;
        A.sit({ tilt: .02 }); A.phoneOne(1); A.rest(0); P.headDown = 0; yield 1500; A.rubNeck(); A.phoneOne(1); P.headDown = .16; yield 1300; } },
    // a controller in both hands: buttons, leaning into a jump
    *pad(A) { const P = A.P, kid = A.scale < 1; P.headDown = .02; const dir = A.id === 'kayla' ? 1 : -1;
      for (;;) { for (let j = 0; j < 4; j++) { A.sit({ tilt: .10 }); A.pad(0, 0); yield rnd(420, 900); A.pad(.10, .008); yield 260; A.sit({ tilt: .10, side: dir * .03 }); A.pad(-.06, 0); yield rnd(380, 800); }
        A.sit({ tilt: .20, side: dir * -.10 }); A.pad(.22, .05); yield 460; A.sit({ tilt: .08, side: dir * .07 }); A.pad(0, 0); P.grin = true; yield 900; P.grin = false;
        if (!kid && Math.random() < .5) { A.sit({ tilt: 0 }); A.pad(-.1, -.05); P.headDown = .25; yield 1200; P.headDown = .02; } } },
    // on a couch talking: hands, a laugh, a look at whoever is next to her
    *chat(A, to) { const P = A.P, other = () => C.people[to]?.head.getWorldPosition(V()); P.headDown = 0; const i = to && C.people[to] ? (A.toBodyX(C.people[to].root.position) > 0 ? 0 : 1) : 1;   // the far hand talks, so it stays out of her neighbour's lap
      yield rnd(200, 1600); for (;;) { A.sit(); A.clasp(); A.look(other); P.grin = false; yield rnd(1500, 2400); P.chat = true; A.sit({ tilt: .06 }); A.rest(1 - i); A.talkHand(i, 0); yield 700; A.talkHand(i, 1); yield 520; A.talkHand(i, 0); yield 640; P.chat = false;
        A.sit({ tilt: .10 }); A.rest(0); A.rest(1); P.grin = true; yield 1100; A.sit({ tilt: -.03 }); A.clasp(); yield rnd(1400, 2200); A.look(null); P.grin = false; yield rnd(1200, 2400); A.sit({ feet: [.06, -.04] }); A.rest(0); A.rest(1, -.03); yield rnd(1400, 2400); if (i === 0) A.hair(0); else A.hair(1); yield 760; } },
    // the armchair by the tree, something warm in both hands
    *mug(A, color = 0xb5483f) { const P = A.P, m = A.show('mug', () => mug(color), P.body), L = A.lap(), hold = (x, y, z, r = 0) => { const c = V(x, y, z).multiplyScalar(A.k); m.position.copy(A.toBody(c.clone())); m.quaternion.copy(P.body.quaternion).invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(r, 0, 0))); };
      const low = () => { hold(.02, L + .055, .25); A.grip(1, [.02, L + .055, .25], [0, 1, 0], [-.62, .02, .78]); A.palm(0, [-.022, L + .05, .245], [-1, 0, -.1], [.25, .1, 1]); };
      const sip = () => { const q = P.mouthAt(); P.body.updateMatrix(); const w = q.clone().applyMatrix4(P.body.matrix).multiplyScalar(1 / A.k); const at = [w.x + .004, w.y - .030, w.z + .050]; hold(...at, -.42); A.grip(1, at, [0, 1, -.42], [-.66, .15, .74], [.55, -1, -.1]); A.rest(0); };
      for (;;) { A.sit(); low(); P.headDown = 0; A.look(() => C.people.daxton?.head.getWorldPosition(V())); P.grin = true; yield rnd(2200, 3400); P.grin = false; A.look(null); yield 900; hold(.03, L + .19, .24); A.grip(1, [.03, L + .19, .24], [0, 1, 0], [-.62, .05, .78]); A.rest(0); yield 240; sip(); yield 1000; A.sit(); hold(.03, L + .16, .25); A.grip(1, [.03, L + .16, .25], [0, 1, 0], [-.62, .05, .78]); A.rest(0); yield 240; low(); yield rnd(1600, 2600); A.sit({ tilt: .07, feet: [-.04, .05] }); low(); A.look(() => C.people[A.near(2.4) ? '_' : 'stephanie']?.head.getWorldPosition(V())); yield rnd(1800, 2600); } },
    // a present from under the tree, on her lap: which one is it, a small shake, back down
    *gift(A) { const P = A.P, g = A.show('gift', () => { const q = present(THREE, [0, 0], A.id === 'madison' ? 0x3c6a58 : 0x35527e); const w = new THREE.Group(); q.position.set(0, 0, 0); w.add(q); return w; }, P.body), L = A.lap();
      const at = (x, y, z, r = 0, t = 0) => { g.position.copy(A.toBody(V(x, y, z).multiplyScalar(A.k))); g.quaternion.copy(P.body.quaternion).invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(t, 0, r))); A.palm(0, [x - .082, y + .05, z], [-1, 0, 0], [.05, .1, 1]); A.palm(1, [x + .082, y + .05, z], [1, 0, 0], [-.05, .1, 1]); };
      for (;;) { A.sit(); at(0, L, .24); P.headDown = .3; yield rnd(1600, 2400); P.headDown = 0; A.look(() => C.people.daxton?.head.getWorldPosition(V())); P.grin = true; yield rnd(1500, 2400); A.look(null); P.grin = false; P.headDown = .1; at(0, L + .19, .26, .10); yield 380; at(0, L + .20, .26, -.12); yield 300; at(0, L + .19, .26, .12); yield 300; at(0, L + .19, .26, 0); A.look(() => C.people.mom?.head.getWorldPosition(V())); yield 1100; at(0, L, .24); A.look(null); P.headDown = 0; yield rnd(1800, 3000); A.sit({ feet: [.05, -.05] }); at(0, L, .24); A.palm(1, [.03, L + .115, .24], [0, 1, 0], [-.5, 0, 1]); yield rnd(1500, 2500); } },
    // a kid on the floor with a car and some blocks
    *floorToys(A, color = 0x3f73a8) { const P = A.P, car = A.show('car', () => toyCar(color), C.H.scene), bl = A.show('blocks', blocks, C.H.scene), fwd = V(Math.sin(A.home.yaw), 0, Math.cos(A.home.yaw)), rt = V(fwd.z, 0, -fwd.x), spot = (x, z) => A.home.pos.clone().addScaledVector(rt, x * A.k).addScaledVector(fwd, z * A.k).setY(.002);
      bl.position.copy(spot(.34, .50)); bl.rotation.y = A.home.yaw + .4;
      const kneel = (z, x = -.05) => { pose(P, 'kneel'); P.root.position.copy(A.home.pos); P.body.rotation.x = .30; P.headDown = .32; car.position.copy(spot(x, z)); car.rotation.y = A.home.yaw; const p = P.body.worldToLocal(car.position.clone().setY(car.position.y + .073)); P.root.updateMatrixWorld(true); const q = P.body.worldToLocal(car.position.clone().setY(car.position.y + .073)); palmOn(THREE, P, 0, q, A.dir(0, 1, 0), A.dir(.1, -.1, 1), handTo, A.dir(-.6, -1, -.3)); A.palm(1, [.17, P.len.legR * 2.9 / A.k, .20], [0, 1, 0], [-.1, 0, 1]); };
      for (;;) { for (let j = 0; j < 3; j++) { kneel(.62); yield 340; kneel(.72); yield 300; kneel(.80, -.02); yield 420; kneel(.70, -.03); yield 300; } kneel(.62); P.headDown = 0; yield rnd(900, 1500);
        pose(P, 'legs_out', { lean: .02 }); P.root.position.copy(A.home.pos); car.position.copy(spot(-.42, .42)); car.rotation.y = A.home.yaw + .5; A.look(null); P.headDown = 0; P.grin = true; yield rnd(900, 1400); A.clap(0); yield 210; A.clap(1); yield 210; A.clap(0); yield 210; A.clap(1); yield 260; P.grin = false; pose(P, 'legs_out', { lean: .02, swap: true }); P.headDown = .2; yield rnd(1200, 2000); } },
    // on the top bunk, meant to be asleep
    *bunk(A) { const P = A.P; for (;;) { if (A.moved) { pose(P, 'kneel'); yield 1500; P.body.position.y += .03; yield 180; P.body.position.y -= .03; yield 2200; A.wave(1, 0); yield 260; A.wave(1, 1); yield 260; continue; }
        A.base(); yield rnd(1200, 1900); pose(P, 'legs_out', { swap: true }); yield rnd(900, 1500); pose(P, 'kneel'); yield 700; P.body.position.y += .05; yield 190; P.body.position.y -= .05; yield 230; P.body.position.y += .05; yield 190; P.body.position.y -= .05; yield 600; if (A.here()) { P.lookAt = 1.6; P.grin = true; A.wave(0, 0); yield 240; A.wave(0, 1); yield 240; A.wave(0, 0); yield 240; A.wave(0, 1); yield 500; P.grin = false; } } },
    // at the table: hands on the cloth, a drink of water, then bites once the food is there
    *table(A) { const P = A.P, kid = P.h < 1.2, ty = () => { const s = P.root.scale.y; return ((C.SC?.tableY ?? .95) - P.root.position.y) / s / A.k; }, g = kid ? null : A.show('glass', glass, C.H.scene), rt = () => { const f = P.root.rotation.y; return [V(Math.sin(f), 0, Math.cos(f)), V(Math.cos(f), 0, -Math.sin(f))]; };
      const stay = () => { const [f, r] = rt(); C.H.scene.add(g); g.position.copy(P.root.position).addScaledVector(f, .42).addScaledVector(r, .285); g.position.y = (C.SC?.tableY ?? .95) + .0585 - .022; g.rotation.set(0, 0, 0); };
      const hands = n => { const y = ty() - .018; if (n) { A.palm(0, [-.05, y, .30], [0, 1, 0], [.75, 0, .66]); A.palm(1, [.055, y + .024, .31], [0, 1, 0], [-.75, 0, .66]); } else { A.palm(0, [-.15, y, .30], [0, 1, 0], [.4, 0, 1]); A.palm(1, [.15, y, .30], [0, 1, 0], [-.4, 0, 1]); } };
      if (g) { A.glassBack = stay; stay(); } yield rnd(300, 1500);
      for (;;) {
        const food = (C.S.step > 2) && C.H?.foodOut !== false && !P.noEat;   // not before the food is on the table
        if (food && !A.calm) { A.selfEat = true; C.eat(A.id, () => { A.selfEat = false; }); while (A.selfEat) yield 200; yield rnd(2200, 4200); if (P.fork) continue; }
        if (P.fork) { yield 1500; continue; }
        A.sit(); hands(0); yield rnd(1500, 2400);
        if (kid) { for (let j = 0; j < 3; j++) { A.sit({ feet: [.10, -.02] }); hands(0); yield 300; A.sit({ feet: [-.02, .10] }); hands(0); yield 300; } A.sit({ tilt: .10 }); hands(0); yield 700; A.sit({ side: .08 }); hands(0); yield 500; continue; }
        hands(1); A.look(() => C.people[A.id === 'mom' ? 'kayla' : 'daxton']?.head.getWorldPosition(V())); yield rnd(1500, 2600); A.look(null);
        if (A.calm) continue;
        A.sit({ tilt: .08 }); A.palm(0, [-.15, ty() - .018, .30], [0, 1, 0], [.4, 0, 1]); const q = [.285 / A.k, ty() + .036, .42 / A.k]; A.grip(1, q, [0, 1, 0], [-.5, .02, .87]); yield 420;
        A.sit(); A.palm(0, [-.15, ty() - .018, .30], [0, 1, 0], [.4, 0, 1]); P.body.add(g); const m = P.mouthAt(); P.body.updateMatrix(); const w = m.clone().applyMatrix4(P.body.matrix).multiplyScalar(1 / A.k), at = [w.x + .004, w.y - .038, w.z + .046]; g.position.copy(A.toBody(V(...at).multiplyScalar(A.k))); g.quaternion.setFromEuler(new THREE.Euler(-.5, 0, 0)); A.grip(1, at, [0, 1, -.5], [-.66, .15, .74], [.55, -1, -.1]); yield 1050;
        A.sit({ tilt: .08 }); A.palm(0, [-.15, ty() - .018, .30], [0, 1, 0], [.4, 0, 1]); stay(); A.grip(1, q, [0, 1, 0], [-.5, .02, .87]); yield 380;
      } },
    // by the car, waiting to go: phone, hair, a few steps, a wave when he comes out
    *leaving(A) { const P = A.P; let waved = false;
      for (;;) { const seen = C.S.at === 'walk_bend' || C.S.at === 'driveway' || C.S.at === 'front_walk';
        if (seen && !waved) { waved = true; A.ease(0); yield* A.turn(Math.atan2(cam.position.x - P.root.position.x, cam.position.z - P.root.position.z)); P.lookAt = 3; P.grin = true; A.ease(0); A.wave(1, 0); yield 260; A.wave(1, 1); yield 260; A.wave(1, 0); yield 260; A.wave(1, 1); yield 420; P.grin = false; A.ease(0); yield 900; }
        A.ease(1); A.phoneAt(0, 0); yield rnd(1600, 2400); A.phoneAt(.012, -.006); yield 320; A.phoneAt(0, 0); yield 1500; A.phoneOff(); P.headDown = 0; A.ease(1); A.hair(0); yield 900; A.ease(0); A.hipHand(1); yield rnd(1200, 2000);
        if (A.calm || C.S.at === 'driveway') { A.ease(1); yield 1500; continue; }
        yield* A.walk([[10.5, -4.35], [9.7, -4.45]]); yield* A.turn(FACE.N + Math.PI); A.ease(1); A.hipHand(0); yield rnd(1400, 2200); yield* A.walk([[10.5, -4.35], [11.2, -3.55]]); yield* A.turn(A.home.yaw); } },
    // in the front room while Madison leaves: Kayla keeps an eye on Dax, and Dax can't keep still
    *minding(A) { const P = A.P, dax = () => C.people.daxton?.head.getWorldPosition(V());
      for (;;) { A.ease(0); A.hipHand(1); A.look(dax); P.headDown = 0; yield rnd(1800, 2600); A.ease(1); yield rnd(1800, 2800); A.look(null); A.ease(0); A.hair(1); yield 800; A.ease(0); yield 1200; if (C.S.at === 'entry' || C.S.at === 'front_walk') { P.lookAt = 2; A.wave(1, 0); yield 260; A.wave(1, 1); yield 260; A.wave(1, 0); yield 400; }
        if (!A.calm && !A.near(1.4)) { yield* A.walk([[1.35, 4.72]]); yield* A.turn(Math.atan2(1, 0)); A.ease(1); A.look(dax); yield rnd(2000, 3000); yield* A.walk([[2.05, 4.75]]); yield* A.turn(A.home.yaw); } } },
    *restless(A) { const P = A.P, W = [[2.75, 4.95], [2.95, 5.35], [1.05, 5.0], [.75, 4.8]]; let i = 0;
      for (;;) { A.ease(i % 2); yield rnd(600, 1200); for (let j = 0; j < 3; j++) { A.jump(1); yield 170; A.jump(0); yield 230; } P.lookAt = 1.5; A.ease(0); A.wave(0, 0); yield 240; A.wave(0, 1); yield 240; A.wave(0, 0); yield 420;
        const run = i++ % 2 ? [[2.75, 5.35], [2.6, 4.9]] : [[2.75, 5.35], [1.25, 5.42]]; yield* A.walk(run, { pace: 160, len: .62 }); A.ease(1); yield rnd(700, 1300); } },
    // Christmas at 7: after he has run over to say hi, back to the tree once the way is clear
    *tree(A) { const P = A.P; if (A.home !== A.home0) { let t = 0; while (!C.S.sitting) { A.ease(t++ % 2); if (t % 3 === 0) { A.jump(1); yield 170; A.jump(0); } yield 900; } yield* A.walk([[1.02, 6.2], [1.05, 7.9], [2.45, 8.4], [3.1, 8.45]], { pace: 190, len: .5 }); A.home = A.home0; yield* A.turn(A.home.yaw); P.root.position.copy(A.home.pos); A.away = false; } yield* ACT.floorToys(A, 0xc2493d); },
  };
  Object.assign(Actor.prototype, {
    holdStack() { const P = this.P, T = P.towels; if (!T) return; if (T.parent !== P.body) P.body.add(T); T.rotation.set(0, 0, 0); T.position.copy(T.userData.home || V(0, P.hipY + .085 * P.h, .14 * P.h)); holdUnder(THREE, P, T.position, .34, .26); },
    toBodyX(w) { const P = this.P; P.root.updateMatrixWorld(true); return P.root.worldToLocal(w.clone()).x; },
    reachDown(y, z) { this.palm(0, [-.09, y, z], [-1, .25, 0], [.15, -.8, .55], [-.35, -.2, -1]); this.palm(1, [.09, y, z], [1, .25, 0], [-.15, -.8, .55], [.35, -.2, -1]); },
    hug2(w, y, z) { const P = this.P, k = this.k, hy = P.hipY / k + y; for (const i of [0, 1]) { const sd = i ? 1 : -1; palmOn(THREE, P, i, V(sd * w * k, (hy - .03) * k, z * k), V(sd * .9, -.5, .1), V(-sd * .35, .15, 1), handTo, V(sd * .5, -1, -.5)); } },
    hair(i) { const P = this.P, sd = i ? 1 : -1, k = this.k, y = P.head.position.y + .030 * k; palmOn(THREE, P, i, V(sd * .098 * k, y, .030 * k), V(sd, .10, .28), V(-sd * .10, .62, -.78), handTo, V(sd * .55, -1, .30)); },
    rubNeck() { const P = this.P, k = this.k, y = P.head.position.y - .115 * k; this.sit({ tilt: .05 }); palmOn(THREE, P, 0, V(-.082 * k, y, -.012 * k), V(-1, .35, -.1), V(.45, .3, -1), handTo, V(-.5, -1, .45)); },
    // the phone lowered in one hand, screen still toward her
    phoneOne(i) { const L = this.lap(), sd = i ? 1 : -1; phoneIn(THREE, this.P, i, this.toBody(V(sd * .100, L + .085, .25).multiplyScalar(this.k)), this.dir(-sd * .1, .86, -.51), this.dir(-sd * .20, .5, .83), handTo, this.dir(sd * .5, -1, -.4)); },
    clap(n) { const y = .30, z = .27, w = n ? .012 : .10; this.palm(0, [-w, y, z], [-1, 0, 0], [.1, .55, .85]); this.palm(1, [w, y, z], [1, 0, 0], [-.1, .55, .85]); },
    jump(up) { const P = this.P; pose(P, 'stand', { plain: true }); if (up) { P.body.position.y = .075 * this.k; P.legs.forEach(l => { l.hip.rotation.x = -.30; l.knee.rotation.x = .62; l.foot.rotation.x = .1; }); P.arms.forEach((a, i) => { a.sh.rotation.set(-.35, 0, (i ? 1 : -1) * .30); a.el.rotation.x = -1.0; }); } else { P.legs.forEach(l => { l.hip.rotation.x = -.30; l.knee.rotation.x = .55; l.foot.rotation.x = -.25; }); plant(P); } },
    pad(tip, up) { const P = this.P, k = this.k, c = this.show('pad', C.gamepad, P.body), L = this.lap(), inv = P.body.quaternion.clone().invert(); c.position.copy(this.toBody(V(0, (L + .115 + up) * k, .285 * k))); c.quaternion.copy(inv).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-.55 - tip, Math.PI, 0, 'YXZ'))); c.updateMatrix();
      padHold(THREE, P, c, handTo, sd => this.dir(sd * .5, -1, -.4)); },
  });
  // who does what, by scene
  const PLAN = {
    her_room: { madison: 'phoneBed' }, mom: { mom: 'laundry' }, backdoor10: { mom: 'laundry' }, backdoor17: { mom: 'phoneSit' }, flashback: { madison: 'pad', kayla: 'pad' }, lbp: { kayla: 'pad' }, lbp_back: { kayla: 'pad' },
    goodbye: { madison: 'leaving', kayla: 'minding', daxton: 'restless' }, back: { kayla: 'phoneBed', daxton: 'floorToys' }, dinner: { mom: 'table', kayla: 'table', daxton: 'table' }, goodnight: { kayla: 'phoneBed', daxton: 'bunk' },
    christmas: { mom: 'mug', madison: ['chat', 'stephanie'], kayla: ['chat', 'stephanie'], stephanie: ['chat', null], daxton: 'tree' },
  };
  const script = A => { const p = A.plan; return Array.isArray(p) ? ACT[p[0]](A, p[1]) : ACT[p](A); };

  /* ---- Jack: lies down, gets up, wanders between a few spots away from the paths, sits, sniffs, lies down again ---- */
  function dogLife(D) {
    const sec = C.SC.sec ?? 2, slow = sec === 2, custom = !!C.SC.jackAt, home = D.root.position.clone(), yaw0 = D.root.rotation.y, spots = [null, [-3.0, 4.98], [-1.25, 4.98], [1.55, 5.02]].slice(0, C.SC.id === 'goodbye' || C.SC.id === 'christmas' ? 3 : 4); let at = 0;
    const A = { D, home, gen: null, until: 0, out: false, held: false, where: () => at };
    const dist = p => Math.hypot(cam.position.x - p.x, cam.position.z - p.z);
    const wantOut = () => { const st = C.SC?.steps?.[C.S.step]; return JSON.stringify(st?.end || []).includes('"jackout"'); };
    A.wantOut = wantOut;
    A.walk = function* (to, hurry) { const a = D.root.position.clone(), d = a.distanceTo(to); if (d < .06) return; const face = Math.atan2(to.x - a.x, to.z - a.z), len = hurry ? .34 : slow ? .19 : .27, m = Math.max(1, Math.round(d / len));
      if (D.pose === 'down') { D.set('up'); yield hurry ? 120 : slow ? 700 : 350; } if (D.pose !== 'stand' && D.pose !== 'walk') { D.set('stand'); yield hurry ? 120 : slow ? 900 : 350; }
      let dy = wrap(face - D.root.rotation.y); const t = Math.ceil(Math.abs(dy) / .8); for (let i = 1; i <= t; i++) { D.root.rotation.y += dy / t; D.set('walk'); yield hurry ? 100 : slow ? 330 : 200; }
      for (let i = 1; i <= m; i++) { const q = a.clone().lerp(to, i / m); let w = 0; while (!hurry && dist(q) < 1.05 && dist(q) < dist(D.root.position) && w++ < 60) { D.set('stand'); yield 500; } D.root.position.copy(q); D.set('walk'); yield hurry ? 120 : slow ? 400 : 230; } D.set('stand'); yield hurry ? 80 : 350; };
    A.goHome = function* (hurry) { yield* A.walk(home, hurry); let dy = wrap(yaw0 - D.root.rotation.y), t = Math.ceil(Math.abs(dy) / .8); for (let i = 1; i <= t; i++) { D.root.rotation.y += dy / t; D.set('walk'); yield hurry ? 90 : 220; } D.root.rotation.y = yaw0; D.set('stand'); at = 0; yield 200; };
    A.script = function* () {
      if (!wantOut()) { D.set('down'); yield rnd(2500, 6000); }
      for (;;) {
        if (wantOut()) { if (at || D.root.position.distanceTo(home) > .06) yield* A.goHome(); // by the back door, asking to go out
          D.set('stand'); const door = ground(-5.55, 4.12), to = Math.atan2(door.x - D.root.position.x, door.z - D.root.position.z), dy = wrap(to - D.root.rotation.y); if (Math.abs(dy) > .3) { D.root.rotation.y += dy / 2; yield 260; D.root.rotation.y = to; yield 300; } D.set('sit'); D.wag = 6; D.wagAt = performance.now(); yield rnd(2500, 4500); D.set('stand'); D.wag = 4; D.wagAt = performance.now(); yield rnd(1200, 2000); continue; }
        D.set('down'); yield rnd(slow ? 9000 : 4000, slow ? 15000 : 8000); D.set('up'); yield rnd(1800, 3200); if (Math.random() < (slow ? .35 : .1)) continue;
        if (custom) { D.set('sit'); D.wag = 6; D.wagAt = performance.now(); yield rnd(3500, 6000); D.set('stand'); yield 900; D.set('sniff'); yield 700; D.set('stand'); yield 500; D.set('sit'); yield rnd(3000, 5000); continue; }   // at dinner he stays near the table and hopes
        // the way to the next spot crosses the kitchen path: only when he isn't standing on it
        const next = at === 0 ? 1 : at === spots.length - 1 ? at - 1 : Math.random() < .5 ? at + 1 : at - 1, to = next ? ground(...spots[next]) : home; if (at + next < 2 && ['back_nook', 'kitchen_table'].includes(C.S.at)) { D.set('sit'); yield 2500; continue; }
        if (next) yield* A.walk(to); else yield* A.goHome(); at = next;
        D.set('sniff'); yield 420; D.set('stand'); yield 260; D.set('sniff'); yield 520; D.set('stand'); yield rnd(500, 1100); D.set('sit'); if (Math.random() < .6) { D.wag = 4; D.wagAt = performance.now(); } yield rnd(3000, 6000);
      } };
    A.gen = A.script(); return A;
  }

  /* ---- running it ---- */
  function start() {
    actors = {}; runLock = []; dog = null; const SC = C.SC; if (!SC) return;
    for (const [id, P] of Object.entries(C.people)) { const plan = PLAN[SC.id]?.[id]; if (!plan || !P.figure) continue; const A = actors[id] = new Actor(P); A.plan = plan;
      if (plan === 'minding' || plan === 'restless') { const s = ground(...(plan === 'minding' ? [2.05, 4.75] : [2.6, 4.9])); P.root.position.copy(s); A.home.pos.copy(s); }   // a step back from the front door's path
      A.fresh = true; A.gen = script(A); step(A, performance.now()); A.fresh = false; }
    if (C.H.jack && !SC.stage) dog = dogLife(C.H.jack);
  }
  function step(A, now) { const r = A.gen?.next(); if (!r || r.done) { A.gen = null; A.until = now + 500; return !r?.done; } A.until = now + r.value; return true; }
  const homeGen = function* (A, hurry) {   // back to where the story put them
    const P = A.P; while (A.selfEat) yield 150; for (const n of ['sheet', 'half', 'flat', 'grab', 'mug', 'gift', 'pad']) if (A.props[n] && !(A.keepPad && n === 'pad')) A.props[n].visible = false; const pl = A.props.pile; if (pl && pl.parent === P.body) { C.H.scene.add(pl); pl.position.copy(ground(-8.35, .93)); pl.position.y = .579; pl.rotation.set(0, 0, 0); } if (A.glassBack && P.body === A.props.glass?.parent) A.glassBack();
    P.gaze = null; P.chat = P.grin = false; P.headDown = 0; if (!P.spec.phone) A.phoneOff();
    if (A.standing) { const d = P.root.position.distanceTo(A.home.pos); if (P.root.position.y > .2) yield* A.seatUp([-7.92, .855], .575, [-7.92, .30]); if (P.towels) { A.holdStack(); yield 200; } if (d > .06) { const far = P.root.position.x > -6.9 && P.spec.who === 'mom'; yield* A.walk(far ? [[-6.35, .12], [-7.3, .12], hm(A)] : [hm(A)], { hurry, carry: P.towels ? () => A.holdStack() : null }); } P.root.position.copy(A.home.pos); yield* A.turn(A.home.yaw); }
    if (A.P.fork) return; A.base(); if (P.towels) A.holdStack(); A.moved = false; yield 60; };
  const hm = A => { const p = A.home.pos, [x0, , z0] = P3(0, 0); return [p.x - x0, -(p.z - z0)]; };
  function frame(now) {
    const SC = C.SC; if (!SC) return; const idle = !C.S.cut && !C.S.talking;
    for (const A of Object.values(actors)) { if (A.off || C.people[A.id] !== A.P || !A.P.root.visible) continue; if (A.locked) continue;
      if (A.held) { if (idle ? now > (A.rel ||= now + 2200) : now > A.soft) { A.held = false; A.rel = 0; A.calm = !idle; A.gen = A.standing && A.calm ? ACT.stand(A) : script(A); A.until = now; } else { if (!idle) A.rel = 0; continue; } }
      if (A.calm && idle) A.calm = false;
      // the step wants him to tap her: she comes to her place and waits there
      const w = A.standing && A.wanted(); if (w && !A.waiting) { A.waiting = true; A.gen = (function* () { yield* homeGen(A); A.P.lookAt = 3; yield* ACT.stand(A); })(); } else if (!w && A.waiting && idle) { A.waiting = false; A.gen = script(A); A.until = now + 1500; }
      let n = 0; while (now >= A.until && A.gen && n++ < 3) step(A, now); if (!A.gen && !A.held) A.gen = script(A);
    }
    if (dog && C.H.jack && !dog.out && !dog.held) { let n = 0; const o = idle && dog.wantOut(); if (o && !dog.asked) { dog.asked = true; dog.gen = dog.script(); } while (now >= dog.until && n++ < 3) { const r = dog.gen.next(); if (r.done) { dog.gen = dog.script(); dog.until = now + 500; } else dog.until = now + r.value; } }
    if (now > hitT) { hitT = now + 180; C.follow(id => { const A = actors[id]; if (!A) return false; if (A.moved || A.away) A.trail = now + 1200; return now < (A.trail || 0); }); }
  }
  // which people an action needs back in place
  const need = a => { const [k, x] = a, r = []; if (SETTLE.has(k) && typeof x === 'string') r.push(x); if ((k === 'seatAt' || k === 'faceDir') && String(k === 'seatAt' ? a[3] : a[2]).startsWith('person:')) r.push((k === 'seatAt' ? a[3] : a[2]).slice(7)); if (k === 'pov') r.push('daxton'); if (k === 'jackout') r.push('jack'); return r.filter(id => id === 'jack' ? dog : actors[id] && !actors[id].off); };
  let done = null;
  function before(a, again) {   // true: someone is on the way, run the action again when they are there
    for (const A of runLock) { A.locked--; A.held = true; A.soft = performance.now() + 900; if (A.moved2) { A.moved = true; A.moved2 = false; A.home = { pos: A.P.root.position.clone(), yaw: A.P.root.rotation.y }; } } runLock = [];
    if (done === a) { done = null; hold(a); return false; } const ids = need(a); if (!ids.length) return false; let left = 0; const T0 = performance.now(), fin = () => { if (--left) return; done = a; again(); };
    for (const id of ids) { left++; const A = id === 'jack' ? dog : actors[id]; if (id !== 'jack' && A.locked) { fin(); continue; }
      A.held = true; A.waiting = false; const g = id === 'jack' ? (dog.where() || dog.D.root.position.distanceTo(dog.home) > .06 ? dog.goHome(true) : (function* () {})()) : a[0] === 'seatAt' || a[0] === 'faceDir' || (a[0] === 'look' && !A.away) ? (function* () { if (A.standing) yield* homeGen(A, true); })() : homeGen(A, true);
      const go = () => { const r = g.next(); if (r.done || performance.now() - T0 > 6000) { A.soft = performance.now() + 1400; fin(); } else setTimeout(go, r.value); }; setTimeout(go, 0); }
    return true;
  }
  function hold(a) { const k = a[0]; for (const id of need(a)) { if (id === 'jack') { dog.out = true; continue; } const A = actors[id]; if (k === 'pov') { A.off = true; A.hideProps(); A.P.gaze = null; continue; } if (LOCK.has(k)) { A.locked++; runLock.push(A); if (k !== 'hug' && k !== 'towels') A.moved2 = true; if (k === 'leave' || k === 'hide') A.off = true; } } }
  return { start, frame, before, eatStart(id) { const A = actors[id]; if (A && !A.selfEat) { A.locked++; A.eating = (A.eating || 0) + 1; } }, eatEnd(id) { const A = actors[id]; if (A?.eating) { A.eating--; A.locked = Math.max(0, A.locked - 1); A.held = true; A.soft = performance.now() + 2500; } }, get actors() { return actors; }, get dog() { return dog; } };
}
