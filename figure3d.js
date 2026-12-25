// Painted low-poly people: one continuous clothed body bent on the game's own joints (people3d.js), flat cupped hands
// with a gripping version, and painted heads for Mom and Eric. Nothing here is a photo.
// loadFigures(THREE) once, then dress(THREE, P, who, cast) right after makePerson and before pose().
const REF = 1.65, UP = .172, FO = .148, SX = { woman: .150, man: .158, kid: .141 }, HAND = { woman: .85, man: .90, kid: .88 };   // the same numbers the bodies were modelled with
let DATA = null;
const WHO = {   // which body and clothes; heads only where one has been painted
  mom: { body: 'woman', shirt: 'woman-shirt-mom', head: 'mom', hb: .8530, hs: 1.0, tint: 0xffffff, pants: 0x4a5166 },
  eric: { body: 'man', shirt: 'man-shirt-knit', head: 'eric', hb: .8465, hz: .004, hs: 1.06, tint: 0xffffff, pants: 0x39404f },
  // heads by section of the story: 14, then 18 to 23; 18, then 22 to 27; about 2, then 5 to 7. skin = the color their arms are tinted to
  madison: { body: 'woman', head: ['madison-a', 'madison', 'madison'], hb: .8515, hs: h => .99 + (h - 1.60) * .38, skin: [232, 186, 163], slim: [1, 0, 0] },
  kayla: { body: 'woman', head: ['kayla-a', 'kayla', 'kayla'], hb: .8450, hs: 1.055, skin: [231, 187, 166] },
  stephanie: { body: 'woman', head: 'stephanie', hb: .8485, hs: 1.02, skin: [222, 173, 147] },
  daxton: { body: 'kid', head: h => h < 1 ? 'dax-a' : 'dax-b', hb: .834, hs: h => .86 + (h - .86) * .2, skin: [240, 202, 186] },
};
const ARM = { woman: [228, 183, 167], man: [229, 191, 176], kid: [228, 183, 167] };   // the skin each body's arms were painted in
const HEADS = ['mom', 'eric', 'madison-a', 'madison', 'kayla-a', 'kayla', 'stephanie', 'dax-a', 'dax-b'];
// what a person needs is chosen once per scene: their age decides the head, their height its size
const who3 = (who, h, sec) => { const W = WHO[who]; if (!W) return null; const at = v => typeof v === 'function' ? v(h) : Array.isArray(v) ? v[sec ?? 2] : v; return { ...W, head: at(W.head), hs: at(W.hs), slim: at(W.slim) }; };
const TEX = ['woman-shirt-plain', 'woman-shirt-mom', 'woman-shirt-floral', 'woman-pants', 'man-shirt-knit', 'man-pants', 'kid-shirt-plain', 'kid-pants',
  ...['woman', 'man', 'kid'].flatMap(b => ['arm0', 'arm1', 'grip0', 'grip1'].map(a => b + '-' + a)), 'woman-hold0', 'woman-hold1', 'woman-pad0', 'woman-pad1', 'man-cup1', 'mom-neutral', 'mom-talk', 'mom-smile', 'mom-hair', 'mom-frame', 'mom-ear', 'eric-neutral', 'eric-smile', 'eric-hair', 'eric-ear',
  ...HEADS.slice(2).flatMap(k => ['neutral', 'talk', 'smile'].map(v => k + '-' + v)), ...['madison', 'kayla', 'stephanie', 'dax'].flatMap(k => [k + '-hair', k + '-ear'])];
export const FIGURE_FILES = { json: ['woman', 'man', 'kid', ...HEADS.map(k => 'head-' + k)], tex: TEX };
const un = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
function parse(J) { for (const q of J.parts) if (q.like) { const o = J.parts.find(p => p.name === q.like); q.uv = o.uv; q.uvk = o.uvk; q.idx = o.idx; } return { ...J, parts: J.parts.map(q => ({ ...q, pos: Float32Array.from(un(q.pos, Int16Array), v => v / J.scale), nor: Float32Array.from(un(q.nor, Int8Array), v => v / 127), uv: Float32Array.from(un(q.uv, Uint16Array), v => v / 65535 * (q.uvk || 1)), idx: un(q.idx, Uint16Array), si: q.si && un(q.si, Uint8Array), sw: q.sw && Float32Array.from(un(q.sw, Uint8Array), v => v / 255) })) }; }
export function setFigures(json, tex) { DATA = { json: Object.fromEntries(Object.entries(json).map(([k, v]) => [k, parse(v)])), tex }; }
export async function loadFigures(THREE, dir = 'people/') {
  const L = new THREE.TextureLoader(), json = {}, tex = {};
  await Promise.all([...FIGURE_FILES.json.map(async n => { json[n] = await (await fetch(dir + n + '.json')).json(); }), ...TEX.map(async n => { const t = await L.loadAsync(dir + n + (n.endsWith('hair') ? '.png' : '.jpg')); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; tex[n] = t; })]);
  setFigures(json, tex);
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

// lamplight and firelight turned everyone's skin red: this pulls faces, ears and arms back toward their daylight color, scene by scene
const COOL = { christmas: [.96, 1.16, 1.14] };
export function dress(THREE, P, who, c = {}) {
  let W = who3(who, P.h, c.sec); if (!DATA || !W || !DATA.json[W.body]) return null; if (who === 'mom' && c.scene === 'christmas') W = { ...W, shirt: 'woman-shirt-floral' };
  const J = DATA.json[W.body], T = DATA.tex, k = P.h / REF, { root, body } = P, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const keepHead = !W.head, own = new Set();
  // take the old shapes off, keep the joints (and the old head and neck where there is no painted head)
  const oldNeck = body.children.find(m => m.isMesh && m.geometry.type === 'CylinderGeometry');
  body.traverse(m => { if (!m.isMesh) return; let q = m, inHead = false; while (q && q !== body) { if (q === P.head) inHead = true; q = q.parent; } if (keepHead && (inHead || m === oldNeck)) return; m.visible = false; m.userData.off = true; });
  // real shoulders are narrower and real arms shorter than the old ones: fingertips reach the middle of the thigh
  P.len.upper = UP * P.h; P.len.fore = FO * P.h;
  P.arms.forEach((a, i) => { a.sh.position.x = (i ? 1 : -1) * k * SX[W.body]; a.el.position.y = -P.len.upper; a.hand.position.y = -P.len.fore; });
  const mats = [], M = (map, color, rough, x = {}) => { const m = new THREE.MeshStandardMaterial({ map: T[map] || null, emissiveMap: T[map] || null, color, roughness: rough, ...x }); mats.push(m); return m; };
  // extra bones that share out a twist, so shoulders and wrists never wring like a cloth
  const bone = par => { const o = new THREE.Object3D(); par.add(o); return o; };
  const B = { body, head: P.head }; P.arms.forEach((a, i) => { B['s' + i] = bone(body); B['s' + i].position.copy(a.sh.position); B['sh' + i] = a.sh; B['el' + i] = a.el; B['t' + i] = bone(a.el); B['ha' + i] = a.hand; }); P.legs.forEach((l, i) => { B['hip' + i] = l.hip; B['kn' + i] = l.knee; B['fo' + i] = l.foot; });
  const bones = J.bones.map(n => B[n]); const chest = bones.length; bones.push(bone(body)); const chestB = bones[chest], neckI = bones.length, neckB = bone(body); bones.push(neckB);   // the neck shares out a turn or a nod between the head and the chest
  if (W.head) { P.head.position.set(0, W.hb * P.h, (W.hz || 0) * k); P.head.rotation.order = 'YXZ'; }   // turn first, then look up or down: the other way round her head falls to one side
  const head0 = P.head.position.clone(), c7 = V(0, NECKBASE[W.body] * P.h, -.018 * k); neckB.position.copy(c7);
  // half of every turn or nod happens in the neck, so the head swings over the shoulders instead of spinning on a post
  P.setNeck = () => { if (!W.head) return; neckB.quaternion.identity().slerp(P.head.quaternion, .45); P.head.position.copy(head0).sub(c7).applyQuaternion(neckB.quaternion).add(c7); };
  // the pose the body was modelled in: arms held out, legs a little apart
  const save = [body, P.head, ...P.arms.flatMap(a => [a.sh, a.el, a.hand]), ...P.legs.flatMap(l => [l.hip, l.knee, l.foot])].map(o => [o, o.position.clone(), o.quaternion.clone()]);
  const rp = root.position.clone(), rq = root.quaternion.clone(), rs = root.scale.clone(); root.position.set(0, 0, 0); root.quaternion.identity(); root.scale.setScalar(1); body.position.set(0, 0, 0);
  for (const [o] of save) o.quaternion.identity(); P.arms.forEach((a, i) => { a.sh.rotation.z = (i ? 1 : -1) * J.AB; B['s' + i].rotation.z = a.sh.rotation.z; }); P.legs.forEach((l, i) => { l.hip.rotation.z = (i ? 1 : -1) * J.LG; });
  const inv0 = []; root.updateMatrixWorld(true); for (const b of bones) inv0.push(b.matrixWorld.clone().invert());
  for (const [o, p, q] of save) { o.position.copy(p); o.quaternion.copy(q); } root.position.copy(rp); root.quaternion.copy(rq); root.scale.copy(rs);
  const skins = []; let hg = null;
  const add = (q, mat, map = null, extra = {}) => {
    const n = q.pos.length / 3, src = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const p = map ? map(q.pos[i * 3], q.pos[i * 3 + 1], q.pos[i * 3 + 2]) : [q.pos[i * 3] * k, q.pos[i * 3 + 1] * k, q.pos[i * 3 + 2] * k]; src.set(p, i * 3); }
    const nor = q.nor.slice(), tone = extra.shape && extra.shape(q, src, nor);
    let si = q.si, sw = q.sw; if (extra.w) { si = new Uint8Array(n * 4); sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const w = extra.shape ? extra.shape.hold(src[i * 3 + 1], src[i * 3 + 2]) : extra.w(q.pos[i * 3], q.pos[i * 3 + 1], q.pos[i * 3 + 2]); si[i * 4] = 1; sw[i * 4] = w; si[i * 4 + 1] = 0; sw[i * 4 + 1] = 1 - w; if (w < 1) { const a = clamp(2 * w - 1, 0, 1), c = clamp(1 - 2 * w, 0, 1); sw[i * 4] = a; si[i * 4 + 1] = chest; sw[i * 4 + 1] = c; si[i * 4 + 2] = neckI; sw[i * 4 + 2] = 1 - a - c; } } }
    else { si = si.slice(); sw = sw.slice(); for (let i = 0; i < n; i++) { const w = ss(P.hipY + .07 * P.h, P.hipY + .24 * P.h, src[i * 3 + 1]); for (let j = 0; j < 4; j++) if (si[i * 4 + j] === 0 && w > 0) { let f = -1; for (let m = 0; m < 4; m++) if (sw[i * 4 + m] === 0 && m !== j) f = m; if (f >= 0) { si[i * 4 + f] = chest; sw[i * 4 + f] = sw[i * 4 + j] * w; sw[i * 4 + j] *= 1 - w; } break; } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(src.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor.slice(), 3)); g.setAttribute('uv', new THREE.BufferAttribute(q.uv, 2)); g.setIndex(new THREE.BufferAttribute(q.idx, 1));
    if (tone) g.setAttribute('color', new THREE.BufferAttribute(tone, 3));
    const m = new THREE.Mesh(g, mat); m.name = q.name; m.castShadow = !extra.noshadow; m.receiveShadow = !extra.noshadow; m.frustumCulled = false; root.add(m); skins.push({ m, src, nor, si, sw, n }); return m; };
  const part = n => J.parts.find(q => q.name === n), b = W.body, shirt = W.shirt || b + '-shirt-plain';
  // at fourteen: the same clothes on a slighter build, narrower at the waist and hips and flat in front. The collar, the sleeves and the shoes stay where they are
  const teen = W.slim ? (x, y, z) => { const Y = y / REF, w = ss(.80, .74, Y) * ss(.05, .40, Y), g = w * (1 - ss(.10, .19, Math.abs(x)) * ss(.60, .66, Y)), f = w * ss(.60, .66, Y) * ss(.02, .07, z) * ss(.19, .10, Math.abs(x)); return [x * (1 - .085 * g) * k, y * k, (z * (1 - .09 * g) - .009 * f) * k]; } : null;
  add(part('shirt'), M(shirt, W.tint ?? c.shirt ?? 0xffffff, .95), teen); add(part('pants'), M(b + '-pants', W.pants ?? c.pants ?? 0x4a5166, .92), teen);
  const lin = v => (v / 255) ** 2.2, cool = (c.scene === 'christmas' && who === 'stephanie' ? [1.14, 1.50, 1.46] : COOL[c.scene]) || [1, 1, 1], skinTint = new THREE.Color(...(W.skin || ARM[W.body]).map((v, i) => cool[i] * lin(v) / lin(ARM[W.body][i]))); P.handMesh = [0, 1].map(i => ({ flat: add(part('arm' + i), M(b + '-arm' + i, skinTint, .66)), grip: add(part('grip' + i), M(b + '-grip' + i, skinTint, .66)), ...Object.fromEntries(['hold', 'pad', 'cup'].filter(h => part(h + i)).map(h => [h, add(part(h + i), M(b + '-' + h + i, skinTint, .66))])) }));
  P.setGrip = (i, on) => { const m = P.handMesh[i], w = m[on] ? on : on ? 'grip' : 'flat'; for (const n in m) if (m[n]) m[n].visible = n === w; }; P.setGrip(0, false); P.setGrip(1, false);
  // shoes: a rounded upper over a sole, fixed to the ankle joint
  const shoeM = M(null, c.socks ?? (W.body === 'man' ? 0xd9d6cf : 0xe4e0d8), .8), soleM = M(null, W.body === 'man' ? 0xb7b1a5 : 0xcdc7bb, .85);
  P.legs.forEach((l, i) => { const [u, s] = shoe(THREE, k, i ? 1 : -1); const a = new THREE.Mesh(u, shoeM), d = new THREE.Mesh(s, soleM); for (const m of [a, d]) { m.castShadow = m.receiveShadow = true; l.foot.add(m); } l.sock = new THREE.Object3D(); l.sole = new THREE.Object3D(); });
  { const S0 = skins[0], h = P.h; S0.puff = new Float32Array(S0.n); for (let i = 0; i < S0.n; i++) S0.puff[i] = ss(P.hipY + .10 * h, P.hipY + .01 * h, S0.src[i * 3 + 1]); }
  // the mouth, in body space, wherever the head is turned
  P.mouthAt = () => { const hr = .067 * P.h, v = W.head ? V(0, (DATA.json['head-' + W.head].mouth || 4.5) / 100 * W.hs, .092 * W.hs) : V(0, hr * .68, hr * 1.0); P.setNeck(); P.head.updateMatrix(); return v.applyMatrix4(P.head.matrix); };
  if (W.head) {
    const H = DATA.json['head-' + W.head], s = W.hs, hb = W.hb * P.h, hz = head0.z, map = (x, y, z) => [x * s, hb + y * s, (z + .088) * s + hz], faces = {}, shape = neckShape(J, H.parts.find(q => q.name === 'face-neutral'), map, k * REF, k); hg = new THREE.Group(); root.add(hg);
    for (const q of H.parts) { const w = q.name.startsWith('hair') ? (x, y) => ss(-.17, -.01, y) : q.name.startsWith('face') ? () => 1 : () => 1;
      const mat = q.lens ? new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: .05, metalness: .2, transparent: true, opacity: .06, depthWrite: false, side: THREE.DoubleSide }) : M(q.tex, /^(face|ear)/.test(q.name) ? new THREE.Color(...cool) : q.color ?? 0xffffff, q.rough ?? .7, { side: q.double ? THREE.DoubleSide : THREE.FrontSide, alphaTest: q.cut || 0, vertexColors: q.name.startsWith('face') });
      const m = add(q, mat, map, { w, noshadow: q.lens || q.noshadow, shape: q.name.startsWith('face') && shape }); hg.add(m); if (q.name.startsWith('face-')) { faces[q.name.slice(5)] = m; m.visible = q.name === 'face-neutral'; } }
    if (c.scene === 'food') for (const n in faces) faces[n].receiveShadow = false;   // one hard lamp straight overhead: her chin's shadow read as a beard
    P.faces = faces; P.face = 'neutral'; P.setFace = f => { const g = faces[f] ? f : 'neutral'; for (const n in faces) faces[n].visible = n === g; P.face = g; };
  }
  // bend the skin whenever a joint has moved (people hold still between poses, so this is rarely)
  const mw = new THREE.Matrix4(), rinv = new THREE.Matrix4(), mats4 = bones.map(() => new Float32Array(16)), last = new Float32Array(16 * bones.length), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v1 = V(), v2 = V();
  const twistOf = (q, axis) => { v1.set(q.x, q.y, q.z); const d = v1.dot(axis); return q2.set(axis.x * d, axis.y * d, axis.z * d, q.w).normalize(); }, Y = V(0, 1, 0);
  const up0 = root.updateMatrixWorld; let busy = false;
  root.updateMatrixWorld = function (force) {
    const hy = P.head.rotation.y; if (Math.abs(hy) > 1.22) P.head.rotation.y = clamp(hy, -1.22, 1.22);   // nobody looks straight back over a still chest
    P.setNeck();
    P.arms.forEach((a, i) => { const S = B['s' + i], base = q1.setFromAxisAngle(v2.set(0, 0, 1), (i ? 1 : -1) * J.AB);
      // shoulder: the swing of the upper arm without its roll, measured from the pose it was modelled in
      const rel = a.sh.quaternion.clone().multiply(base.clone().invert()), ax = V(0, -1, 0).applyQuaternion(base), tw = twistOf(rel, ax).clone(); S.quaternion.copy(rel.multiply(tw.invert())).multiply(base);
      const ht = twistOf(a.hand.quaternion, Y).clone(); B['t' + i].quaternion.identity().slerp(ht, .62); });
    chestB.quaternion.setFromAxisAngle(Y, P.head.rotation.y * .16);
    if (hg) hg.visible = P.head.visible;   // from her own eyes she doesn't see her hair
    up0.call(this, force); if (busy) return; busy = true; const fold = Math.max(...P.legs.map(l => 2 * Math.acos(Math.min(1, Math.abs(l.hip.quaternion.w))))); skins[0].puffK = .005 * k * ss(.35, 1.2, fold); rinv.copy(root.matrixWorld).invert(); let moved = false;
    bones.forEach((bn, i) => { mw.multiplyMatrices(rinv, bn.matrixWorld).multiply(inv0[i]); const e = mw.elements; for (let j = 0; j < 16; j++) { if (Math.abs(last[i * 16 + j] - e[j]) > 1e-5) moved = true; mats4[i][j] = e[j]; } });
    if (moved) { bones.forEach((_, i) => last.set(mats4[i], i * 16)); for (const s of skins) s.dirty = true; }
    for (const s of skins) if (s.dirty && s.m.visible) { s.dirty = false; bend(s, mats4); }
    busy = false; };
  // small face changes, held like everything else: her mouth moves while her line is being typed, a smile when they look at you at Christmas
  P.mood = (looking, speaking, t) => { if (!P.setFace) return; const warm = c.scene === 'christmas' && looking; let f = warm || P.grin ? 'smile' : 'neutral'; if ((speaking || (P.chat && !speaking)) && P.faces.talk) f = Math.floor(t * 4.5) % 2 || Math.sin(Math.floor(t * 4.5) * 12.9) > .55 ? 'talk' : 'neutral'; if (f !== P.face) P.setFace(f); };
  P.holdPhone = (o, handTo) => phoneIn(THREE, P, 1, V(.050 * k + (o.x || 0), P.hipY + .208 * P.h + (o.y || 0), .185 * P.h + (o.z || 0)), V(-.16, .55, -.82), V(-.05, .835, .55), handTo);
  P.skins = skins; P.figure = who; return P;
}
// The heads are modelled with a plain round neck. This gives everyone a real one: slim under the jaw, leaning forward, running out into the shoulders under the
// collar, with the two long muscles and the notch between the collarbones. J.neck is the same table the shirt collar was cut around (body.py).
const NECKBASE = { woman: .838, man: .838, kid: .826 };
function neckShape(J, face, map, h, k) {
  const T = J.neck, P0 = face.pos, n0 = P0.length / 3, yT = -.026, y0 = -.090, rows = {};
  for (let i = 0; i < n0; i++) { const y = P0[i * 3 + 1]; if (y > yT + .008) continue; const r = rows[Math.round(y * 2000)] ||= { y, x: 0, f: -9, b: 9 }; r.x = Math.max(r.x, Math.abs(P0[i * 3])); r.f = Math.max(r.f, P0[i * 3 + 2]); r.b = Math.min(r.b, P0[i * 3 + 2]); }
  const R = Object.values(rows).filter(r => r.x > .02).sort((a, b) => a.y - b.y), lerp = (a, b, t) => a + (b - a) * t;
  const at = (L, key, v, f) => { let i = 0; while (i < L.length - 2 && key(L[i + 1]) < v) i++; const t = clamp((v - key(L[i])) / (key(L[i + 1]) - key(L[i]) || 1), 0, 1); return f(L[i], L[i + 1], t); };
  const old = y => at(R, r => r.y, y, (a, b, t) => ({ x: lerp(a.x, b.x, t), f: lerp(a.f, b.f, t), b: lerp(a.b, b.b, t) }));
  const ring = Y => at(T, r => r[0], Y / h, (a, b, t) => { const e = t; return [1, 2, 3].map(j => lerp(a[j], b[j], e) * k); });
  const yb = R[0].y, Yb = T[0][0] * h + .002 * k, Yt = map(0, yT, 0)[1], g = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  const spot = (x, y, z) => {   // where a point of the old neck goes
    const yy = clamp(y, yb, yT), o = old(yy), zc = (o.f + o.b) / 2, zd = (o.f - o.b) / 2, a = Math.atan2(x / o.x, (z - zc) / zd), u = (yy - yb) / (yT - yb), Y = lerp(Yb, Yt, u), [X0, D0, C] = ring(Y), slim = lerp(1, k > 1 ? 1 / Math.sqrt(k) : 1, ss(.25, .8, (Y / h - .80) / .06)), X = X0 * slim, D = D0 * slim;   // a tall person's neck is longer, not as much thicker
    const sn = Math.sin(a), cs = Math.cos(a), q = (Math.abs(sn) ** 2.2 + Math.abs(cs) ** 2.2) ** (-1 / 2.2), s = Math.abs(a), t = (Y / h - .80) / .06;   // t: 0 at the collarbones, 1 under the jaw
    const m = .55 + clamp(t, 0, 1.2) * 1.15, w = clamp(t * 1.4 + .3, 0, 1); let r = .0030 * g(s, m, .24) * w - .0022 * g(s, m - .42, .22) * w;   // the muscle from behind the ear down to the notch, a soft hollow in front of it
    r += .0024 * g(s, 0, .22) * g(t, .62, .28) * (J.AB && T[3][1] > .062 ? 1.7 : .7) - .0050 * g(s, 0, .20) * g(t, .12, .16);   // the throat, the notch
    r += .0012 + .0010 * ss(.75, .40, t); return [sn * q * (X + r * k), Y, C + cs * q * (D + r * k), s, t]; };
  const shape = (q, src, nn) => {
    const n = src.length / 3, col = new Float32Array(n * 3).fill(1), hit = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const x = q.pos[i * 3], y = q.pos[i * 3 + 1], z = q.pos[i * 3 + 2]; if (y > .075) continue;
      { const f = old(yT).f, u = (z - f) / (-.012 - f); if (u > 0 && u < 1 && y > yT && y < .016) src[i * 3 + 1] -= (T[3][1] > .054 && k > 1.1 ? .006 : .005) * k * 4 * u * (1 - u) ** 1.3 * g(x, 0, .040) * ss(.016, .002, y); }   // the line from the chin down to the throat is a slope, not a shelf
      const o = old(Math.min(y, yT)), zc = (o.f + o.b) / 2, zd = (o.f - o.b) / 2, back = clamp((zc - z) / zd, -1, 1), top = back > 0 ? lerp(.022, .072, back) : lerp(.022, -.004, -back), out = Math.hypot(x / o.x, (z - zc) / zd);
      const w = y <= yT ? 1 : (1 - ss(yT, top, y)) * (1 - ss(1.12, 1.5, out)); if (w <= 0) continue; hit[i] = 1;
      const [X, Y, Z, s, t] = spot(x, y, z); if (y <= yT) { src[i * 3] = X; src[i * 3 + 1] = Y; src[i * 3 + 2] = Z; }
      else { const e = map(Math.sin(Math.atan2(x / o.x, (z - zc) / zd)) * o.x, yT, zc + Math.cos(Math.atan2(x / o.x, (z - zc) / zd)) * zd); src[i * 3] += (X - e[0]) * w; src[i * 3 + 1] += (Y - e[1]) * w; src[i * 3 + 2] += (Z - e[2]) * w; }
      const dark = y <= yT ? 1 - .16 * ss(.35, -.05, t) - .06 * g(s, .55 + clamp(t, 0, 1.2) * 1.15 - .42, .2) : 1; col[i * 3] = dark; col[i * 3 + 1] = dark * lerp(.985, 1, dark); col[i * 3 + 2] = dark * lerp(.96, 1, dark); }
    // new normals where the shape changed, shared across the seam at the back
    const N = new Float32Array(n * 3), id = q.idx, key = {}, A = [0, 0, 0], B = [0, 0, 0]; const same = new Int32Array(n); for (let i = 0; i < n; i++) { const s = [0, 1, 2].map(j => Math.round(src[i * 3 + j] * 20000)).join(); same[i] = key[s] ??= i; }
    for (let i = 0; i < id.length; i += 3) { const [a, b, c] = [id[i], id[i + 1], id[i + 2]]; for (let j = 0; j < 3; j++) { A[j] = src[b * 3 + j] - src[a * 3 + j]; B[j] = src[c * 3 + j] - src[a * 3 + j]; } const c0 = A[1] * B[2] - A[2] * B[1], c1 = A[2] * B[0] - A[0] * B[2], c2 = A[0] * B[1] - A[1] * B[0]; for (const v of [a, b, c]) { const s = same[v] * 3; N[s] += c0; N[s + 1] += c1; N[s + 2] += c2; } }
    for (let i = 0; i < n; i++) if (hit[i]) { const s = same[i] * 3, l = Math.hypot(N[s], N[s + 1], N[s + 2]) || 1; nn[i * 3] = N[s] / l; nn[i * 3 + 1] = N[s + 1] / l; nn[i * 3 + 2] = N[s + 2] / l; }
    return col; };
  // how much the head has hold of the skin here: not at all at the collar, fully one finger's length above it
  const edge = z => at(J.neckline, r => r[0], z / k, (a, b, t) => lerp(a[1], b[1], t)) * h; shape.hold = (y, z) => ss(0, .046 * k, y - edge(z)); return shape;
}
function bend(s, mats) {
  const p = s.m.geometry.attributes.position, nn = s.m.geometry.attributes.normal, P = p.array, N = nn.array, { src, nor, si, sw, n } = s;
  for (let i = 0; i < n; i++) { const x = src[i * 3], y = src[i * 3 + 1], z = src[i * 3 + 2], a = nor[i * 3], b = nor[i * 3 + 1], c = nor[i * 3 + 2]; let X = 0, Y = 0, Z = 0, A = 0, B = 0, C = 0, t = 0;
    for (let j = 0; j < 4; j++) { const w = sw[i * 4 + j]; if (!w) continue; const e = mats[si[i * 4 + j]]; t += w; X += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); Y += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); Z += w * (e[2] * x + e[6] * y + e[10] * z + e[14]); A += w * (e[0] * a + e[4] * b + e[8] * c); B += w * (e[1] * a + e[5] * b + e[9] * c); C += w * (e[2] * a + e[6] * b + e[10] * c); }
    const q = 1 / (t || 1), l = 1 / (Math.hypot(A, B, C) || 1), u = s.puffK ? s.puff[i] * s.puffK * l / q : 0; if (u) { X += A * u; Y += B * u; Z += C * u; } P[i * 3] = X * q; P[i * 3 + 1] = Y * q; P[i * 3 + 2] = Z * q; N[i * 3] = A * l; N[i * 3 + 1] = B * l; N[i * 3 + 2] = C * l; }
  p.needsUpdate = nn.needsUpdate = true; s.m.geometry.boundingSphere = s.m.geometry.boundingBox = null;
  const o = s.m.geometry.userData.outlineGeo; if (o) { o.attributes.position.array.set(P); o.attributes.onormal.array.set(N); o.attributes.position.needsUpdate = o.attributes.onormal.needsUpdate = true; }   // the glow line moves with them
}
function shoe(THREE, k, sd) {   // from the heel to the toe: half width, height; the ankle joint is .047 above the ground
  const R = [[-.068, .018, .040], [-.060, .030, .062], [-.035, .036, .092], [0, .037, .098], [.035, .038, .080], [.075, .042, .060], [.115, .045, .050], [.150, .041, .042], [.174, .030, .034], [.184, .014, .024]], A = 10;
  const mk = (lo, hi, w) => { const p = [], id = []; R.forEach(([z, hw, h], i) => { for (let j = 0; j <= A; j++) { const a = j / A * Math.PI, cx = Math.cos(a), sy = Math.sin(a), bend = sd * -.010 * Math.max(0, z / .18) ** 2; const y = hi === null ? lo + (h - lo) * sy ** .55 : lo + (hi - lo) * (sy > .3 ? 1 : 0); p.push((Math.sign(cx) * Math.abs(cx) ** .55 * hw * w + bend) * k, (y - .047) * k, z * k); } }); const n = A + 1; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < A; j++) { const q = i * n + j; id.push(q, q + 1, q + n, q + 1, q + n + 1, q + n); } for (const [e, f] of [[0, 1], [R.length - 1, 0]]) for (let j = 1; j < A; j++) f ? id.push(e * n, e * n + j + 1, e * n + j) : id.push(e * n, e * n + j, e * n + j + 1);
    for (let i = 0; i < R.length - 1; i++) { const q = i * n, r = q + A; id.push(q, q + n, r, r, q + n, r + n); }   // the underside
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(id); g.computeVertexNormals(); return g; };
  return [mk(.014, null, 1), mk(0, .017, 1.05)];
}

// ---- holding things ----
// The gripping hand closes around a bar that crosses the palm. center: where the bar's middle is, axis: from the little finger to the thumb, both in body space.
export function gripBar(THREE, P, i, center, axis, fingers, handTo, pole, kind = true) {
  const sd = i ? 1 : -1, X = axis.clone().normalize().multiplyScalar(-sd), Y = fingers.clone().negate(); Y.addScaledVector(X, -Y.dot(X)).normalize(); const Z = X.clone().cross(Y), s = handScale(P);
  const o = center.clone().addScaledVector(Y, .088 * s).addScaledVector(Z, .030 * s);
  handTo(THREE, P, i, o.addScaledVector(Y, -P.len.armR * .9), Y.clone().negate(), Z, pole); P.setGrip?.(i, kind);
}
const handScale = P => HAND[WHO[P.figure]?.body] * P.h / REF;
// where a held bar sits in the hand's own space, and a turn that lays an object's -z along the thumb side
export const inGrip = (THREE, P) => new THREE.Vector3(0, -.088, -.030).multiplyScalar(handScale(P));
export function alongThumb(THREE, i) { const sd = i ? 1 : -1; return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, sd, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(sd, 0, 0))); }
// a phone in one hand, the way people really scroll: fingers behind it, thumb over the glass, the other hand free.
// at: the middle of the phone, n: out of the screen, u: toward its top, all in body space
export function phoneIn(THREE, P, i, at, n, u, handTo, pole) {
  const sd = i ? 1 : -1, s = handScale(P), V = (x, y, z) => new THREE.Vector3(x, y, z); let f = P.phone;
  if (!f) { f = P.phone = new THREE.Mesh(new THREE.BoxGeometry(.072, .148, .0085), new THREE.MeshStandardMaterial({ color: 0x1d1f26, roughness: .35 })); const g = new THREE.Mesh(new THREE.PlaneGeometry(.065, .139), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xbfd3ff, emissiveIntensity: .7 })); g.position.z = .0048; f.add(g); f.castShadow = true; }
  if (f.parent !== P.body) P.body.add(f); n = n.clone().normalize(); u = u.clone().addScaledVector(n, -u.dot(n)).normalize(); const X = u.clone().cross(n); f.position.copy(at); f.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, u, n)); f.updateMatrix();
  const px = Math.sign(X.x) * sd || sd, way = (x, y, z) => X.clone().multiplyScalar(x).addScaledVector(u, y).addScaledVector(n, z), fi = way(-px * .88, .47, 0).normalize(), edge = V(px * .036, -.030, -.0043).applyMatrix4(f.matrix);   // where the near edge of the phone lies in the palm
  const wrist = edge.addScaledVector(fi, -.055 * s).addScaledVector(n, -.0172 * s); handTo(THREE, P, i, wrist.addScaledVector(fi, P.len.armR * .9), fi, way(0, 0, -1), pole || V(sd * .5, -1, -.3)); P.setGrip(i, 'hold'); return f;
}
// a game controller: one rounded shell with two handles, sticks, plain colored buttons
export function padModel(THREE) {
  const g = new THREE.Group(), M = (color, roughness) => new THREE.MeshStandardMaterial({ color, roughness }), m = M(0x2a2c33, .5), d = M(0x15161a, .6), add = (geo, mat, x, y, z) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.castShadow = true; q.userData.noOutline = mat !== m; g.add(q); return q; };   // only the shell takes the glow line
  const half = [[0, -.026], [.030, -.027], [.050, -.027], [.064, -.018], [.071, .004], [.075, .030], [.072, .050], [.060, .055], [.050, .042], [.040, .026], [.024, .019], [0, .019]], pts = [...half, ...half.slice(1, -1).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => new THREE.Vector2(x, -z));
  const shell = new THREE.ExtrudeGeometry(new THREE.Shape(new THREE.SplineCurve([...pts, pts[0]]).getPoints(64).slice(0, -1)), { depth: .012, bevelEnabled: true, bevelThickness: .008, bevelSize: .006, bevelOffset: -.004, bevelSegments: 3 }); shell.rotateX(-Math.PI / 2); add(shell, m, 0, -.010, 0);
  for (const sd of [-1, 1]) { add(new THREE.CylinderGeometry(.0085, .0065, .010, 12), d, sd * .024, .015, .010); add(new THREE.CylinderGeometry(.0105, .0105, .002, 14), d, sd * .024, .0108, .010); const b = add(new THREE.BoxGeometry(.030, .010, .012), d, sd * .044, -.001, -.027); b.rotation.y = sd * -.25; }
  for (const [x, z, c] of [[.048, -.018, 0x6f8fb0], [.057, -.009, 0xb07070], [.039, -.009, 0x70a080], [.048, 0, 0xb0a070]]) add(new THREE.CylinderGeometry(.0042, .0042, .005, 10), M(c, .5), x, .0115, z);
  add(new THREE.BoxGeometry(.021, .005, .0065), d, -.048, .0115, -.009); add(new THREE.BoxGeometry(.0065, .005, .021), d, -.048, .0115, -.009); add(new THREE.BoxGeometry(.030, .001, .014), d, 0, .0102, -.012);
  return g; }
// both hands on a controller c that hangs on P.body, its buttons facing her (the model is turned half round, so its own right side is her left)
export function padHold(THREE, P, c, handTo, pole) { c.updateMatrix(); for (const i of [0, 1]) { const lx = i ? -1 : 1, sd = i ? 1 : -1, q = c.quaternion, v = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q); gripBar(THREE, P, i, new THREE.Vector3(lx * .064, -.013, .030).applyMatrix4(c.matrix), v(-lx * .30, .90, -.35), v(-lx * .40, -.40, -.85), handTo, pole?.(sd) || new THREE.Vector3(sd * .5, -1, -.4), 'pad'); } }
// the last shot: Dax settled against Eric on the couch, on his knees, near hand on Eric's leg, the other on his own; Eric's arm around his back, hand curled over his far arm
export function settle(THREE, E, D, handTo) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), at = E.root.position, side = V(1, 0, 0).applyQuaternion(E.root.quaternion), front = V(0, 0, 1).applyQuaternion(E.root.quaternion), wq = P => P.body.getWorldQuaternion(new THREE.Quaternion()), turn = (A, B, v) => v.applyQuaternion(wq(A)).applyQuaternion(wq(B).invert()), into = (P, v) => P.body.worldToLocal(v), w = o => o.getWorldPosition(V());
  E.root.updateMatrixWorld(true); const sx = E.body.worldToLocal(D.root.position.clone()).x > 0 ? 1 : -1, a = sx > 0 ? 0 : 1, f = 1 - a, ei = sx > 0 ? 1 : 0, hs = handScale(E);
  D.root.position.copy(at).addScaledVector(side, sx * .385).addScaledVector(front, .045); D.root.position.y = .472; D.root.rotation.y = E.root.rotation.y - sx * .30; D.body.rotation.x = .04; D.body.rotation.z = sx * .10; D.root.updateMatrixWorld(true);
  const lg = E.legs[ei], lap = w(lg.hip).lerp(w(lg.knee), .60); lap.y += E.len.legR * 1.012; palmOn(THREE, D, a, into(D, lap), turn(E, D, V(0, 1, .02)), turn(E, D, V(-sx * .35, 0, 1)), handTo, V((a ? 1 : -1) * .35, -.6, .5)); D.root.updateMatrixWorld(true);
  const s0 = w(D.arms[f].sh), u = w(D.arms[f].el).sub(s0).normalize(), mid = s0.addScaledVector(u, D.len.upper * .50), out = turn(D, D, V(sx, 0, -.10)).applyQuaternion(wq(D)); out.addScaledVector(u, -out.dot(u)).normalize();
  const fw = out.clone().cross(u).multiplyScalar(sx > 0 ? -1 : 1).applyAxisAngle(out, 0); const F = fw.addScaledVector(u, .30).normalize(), loc = v => v.applyQuaternion(wq(E).invert());
  const spot = mid.addScaledVector(out, .040 * D.k + .0145 * hs).addScaledVector(F, -.078 * hs + E.len.armR * .9); handTo(THREE, E, ei, into(E, spot), loc(F.clone()), loc(out.clone()), V(sx * .30, -1, -.75)); E.setGrip?.(ei, 'cup');
}
// put a flat hand's palm against a point. n: the way the surface faces (out of the surface, toward the hand)
export function palmOn(THREE, P, i, at, n, fingers, handTo, pole) { const s = handScale(P), f = fingers.clone().addScaledVector(n, -fingers.dot(n) / n.lengthSq()).normalize(); handTo(THREE, P, i, at.clone().addScaledVector(n.clone().normalize(), .017 * s).addScaledVector(f, -(.075 * s - P.len.armR * .9)), f, n, pole); P.setGrip?.(i, false); }
// his own hand, seen from his eyes, closed around food that lies across the view
export function firstPersonGrip(THREE, r = .034) {
  if (!DATA?.json.man) return null; const J = DATA.json.man, q = J.parts.find(p => p.name === 'grip0'), sd = -1, a = sd * J.AB, L = REF * (UP + FO), hs = HAND.man, O = [sd * SX.man + Math.sin(a) * L, REF * .78 - Math.cos(a) * L, 0], g = new THREE.BufferGeometry(), n = q.pos.length / 3, p = new Float32Array(n * 3), m = new Float32Array(n * 3), c = Math.cos(a), s = Math.sin(a), k = r / .030 / hs;
  for (let i = 0; i < n; i++) { const x = q.pos[i * 3] - O[0], y = q.pos[i * 3 + 1] - O[1], z = q.pos[i * 3 + 2], u = x * c + y * s, v = -x * s + y * c; p.set([u * k, (-z - .030 * hs) * k, (v + .088 * hs) * k], i * 3); const X = q.nor[i * 3], Y = q.nor[i * 3 + 1]; m.set([X * c + Y * s, -q.nor[i * 3 + 2], -X * s + Y * c], i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3)); g.setAttribute('uv', new THREE.BufferAttribute(q.uv, 2)); g.setIndex(new THREE.BufferAttribute(q.idx, 1));
  const G = new THREE.Group(), h = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: DATA.tex['man-grip0'], roughness: .66 })); G.add(h);
  const sl = new THREE.Mesh(new THREE.CylinderGeometry(.041 * k, .052 * k, .30 * k, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0x33363e, roughness: .95, side: THREE.DoubleSide })); sl.rotation.x = -Math.PI / 2 + .12; sl.scale.z = .8; sl.position.set(0, -.045 * k, .222 * k); G.add(sl);
  G.userData.arm = true; G.traverse(o => { if (o.isMesh) o.userData.noRecv = true; }); return G;
}
// a walk in held poses. f = 1 or -1: a foot has just landed, the other is about to leave the floor; pass: half-way, one foot flat, the other swinging by.
// len = how far one step goes (metres). The feet are placed, and the legs bent to reach them, so nobody skates.
export function stride(THREE, P, f, len, pass = false) {
  const { thigh: T, shin: S } = P.len, k = P.k, L = clamp(len ?? .46 * k, .1, .78 * k) / (P.root.scale.y || 1), an = .047 * k, ball = .105 * k, reachMax = (T + S) * .996, feet = [];
  P.legs.forEach((l, i) => { const lead = (i ? 1 : -1) * f > 0; let z, y, p;   // ankle ahead (+), its height, toes down (+)
    if (pass) { if (lead) { z = .01 * k; y = an; p = 0; } else { z = -.10 * k; y = an + .085 * k; p = .55; } }
    else if (lead) { p = -.16; z = L / 2; y = an + .008 * k; } else { p = clamp(L / k * .85, .15, .55); z = -L / 2 + ball * (1 - Math.cos(p)) + an * Math.sin(p); y = an * Math.cos(p) + ball * Math.sin(p); }
    feet.push([z, y, p]); });
  let H = P.hipY; for (const [z, y] of feet) H = Math.min(H, y + Math.sqrt(Math.max(.01, reachMax * reachMax - z * z)));
  P.body.rotation.z = 0; P.body.position.set(pass ? (f > 0 ? 1 : -1) * .010 * k : 0, H - P.hipY, 0);
  P.legs.forEach((l, i) => { const [z, y, p] = feet[i], dn = H - y, d = Math.min(reachMax, Math.hypot(z, dn)), b = Math.PI - Math.acos(clamp((T * T + S * S - d * d) / (2 * T * S), -1, 1)), a = Math.atan2(-z, dn) - Math.acos(clamp((T * T + d * d - S * S) / (2 * T * d), -1, 1)); l.hip.rotation.set(a, 0, 0); l.knee.rotation.set(b, 0, 0); l.foot.rotation.set(p - a - b, 0, 0); });
  const sw = pass ? .12 : clamp(L / k * .72, .12, .5);
  P.arms.forEach((a, i) => { const g = (i ? 1 : -1) * f, sd = i ? 1 : -1; a.sh.rotation.set(g > 0 ? sw : -sw * .85, 0, sd * .075); a.el.rotation.set(g > 0 ? -.16 : -.24 - sw * .55, 0, 0); a.hand.rotation.set(-.04, sd * 1.15, 0); });
}
// standing around: weight on one leg, the other knee loose with its foot a little out, arms hanging with soft elbows, not the same on both sides
export function atEase(THREE, P, side = 0) {
  const sd = side ? 1 : -1, t = sd * .042, free = P.legs[side], hold = P.legs[1 - side]; P.body.rotation.z = t; P.body.position.x = -sd * .030 * P.k;   // over the leg that carries her
  hold.hip.rotation.set(0, 0, -t - sd * .030); hold.foot.rotation.set(0, -sd * .10, sd * .030); free.hip.rotation.set(-.24, 0, sd * .115 - t); free.knee.rotation.x = .42; free.foot.rotation.set(-.18, sd * .38, -sd * .08);
  P.arms.forEach((a, i) => { const q = i ? 1 : -1, near = i === side; a.sh.rotation.set(near ? -.02 : .08, -q * (near ? .40 : .28), q * (near ? .17 : .12) - t); a.el.rotation.x = near ? -.50 : -.30; a.hand.rotation.set(near ? .10 : .02, q * 1.25, 0); }); plant(P); }
// the top of a seated thigh at z in front of the root: its height there and how fast it falls away, in the root's own space; null when nobody is sitting
export function lapTop(THREE, P, z, i = 0) {
  const l = P.legs[i], V = (x, y, z) => new THREE.Vector3(x, y, z); P.body.updateMatrix(); const h = l.hip.position.clone(), n = V(0, -P.len.thigh, 0).applyQuaternion(l.hip.quaternion).add(h); h.applyMatrix4(P.body.matrix); n.applyMatrix4(P.body.matrix); const dz = n.z - h.z; if (dz < P.len.thigh * .5) return null;
  const t = clamp((z - h.z) / dz, 0, 1), g = THIGH[WHO[P.figure]?.body] || THIGH.woman, s = (h.y - n.y) / dz, rad = (t < .45 ? g[0] + (g[1] - g[0]) * t / .45 : g[1] + (g[2] - g[1]) * (t - .45) / .55) * P.k; return [h.y - s * (z - h.z) + rad * Math.hypot(1, s), s]; }
const THIGH = { woman: [.084, .072, .060], man: [.082, .073, .061], kid: [.076, .066, .058] };   // the same as leg= in body.py
export function plant(P) { const c = l => { const { thigh, shin } = P.len, a = l.hip.rotation.x, b = a + l.knee.rotation.x, t = b + l.foot.rotation.x; return P.hipY - thigh * Math.cos(a) - shin * Math.cos(b) - .047 * P.k * Math.cos(t) - Math.max(0, .17 * P.k * Math.sin(t), -.06 * P.k * Math.sin(t)); }; P.body.position.y = -Math.min(...P.legs.map(c)); }
