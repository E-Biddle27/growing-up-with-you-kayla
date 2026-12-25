// The neighborhood around the house, from house/geometry.json -> surroundings: the street, sidewalks,
// the houses next door and across (stucco or siding, low tile roofs), palms, cypress and street trees,
// street lights, fences, parked cars, a mailbox. Low detail on purpose. Behind it all, the mountains:
// a flat painted band (sky/skyline-*.png) on a big ring that follows the camera, so it never comes closer.

const P = (x, y, z = 0) => [x, z, -y];
const tex = {};
function skyTex(THREE, night) {
  const k = night ? 'n' : 'd';
  const L = new THREE.TextureLoader();
  if (!tex[k]) { tex[k] = L.load(night ? 'sky/skyline-night.png' : 'sky/skyline-day.jpg'); tex[k].colorSpace = THREE.SRGBColorSpace; tex[k].anisotropy = 4; }
  if (!night && !tex.da) { tex.da = L.load('sky/skyline-day-alpha.png'); }   // day: color in a JPEG, the shape in a small gray PNG
  return { map: tex[k], alphaMap: night ? null : tex.da };
}

import { ground, leafyTree } from './finish3d.js';
// The neighborhood is drawn from lists in geometry.json (surroundings): each house is a few wings, windows, doors and trim in
// its own frame (u along its front, left to right from the street; v back from the front; z up). Everything lands in one mesh per material.
function buildStreet(THREE, root, S, night) {
  const B = {}, dim = night ? .62 : 1, C = {}, col = h => C[h] || (C[h] = new THREE.Color(h));
  const buf = k => B[k] || (B[k] = { p: [], n: [], c: [], u: [] });
  const V = THREE.Vector3, e1 = new V(), e2 = new V();
  let h1 = 7; const rnd = () => (h1 = (h1 * 16807) % 2147483647) / 2147483647;
  const tri = (k, a, b, c, hex, uv, f = 1) => { const q = buf(k), K = typeof hex === 'string' ? col(hex) : hex; e1.set(b[0] - a[0], b[2] - a[2], a[1] - b[1]); e2.set(c[0] - a[0], c[2] - a[2], a[1] - c[1]); e1.cross(e2).normalize();
    [a, b, c].forEach((P, i) => { q.p.push(P[0], P[2], -P[1]); q.n.push(e1.x, e1.y, e1.z); q.c.push(K.r * f * dim, K.g * f * dim, K.b * f * dim); q.u.push(uv ? uv[i][0] : P[0], uv ? uv[i][1] : P[1]); }); };
  const quad = (k, a, b, c, d, hex, uv, f) => { tri(k, a, b, c, hex, uv && [uv[0], uv[1], uv[2]], f); tri(k, a, c, d, hex, uv && [uv[0], uv[2], uv[3]], f); };
  // take a ready-made object (a tree, a cone) into the merged meshes
  const absorb = (o, k, hex) => { o.updateMatrixWorld(true); o.traverse(m => { if (!m.isMesh) return; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(m.matrixWorld); const q = buf(typeof k === 'function' ? k(m) : k), P = g.attributes.position, N = g.attributes.normal, L = g.attributes.color, K = m.userData.hex || hex, kc = K && col(K);
    for (let i = 0; i < P.count; i++) { q.p.push(P.getX(i), P.getY(i), P.getZ(i)); q.n.push(N.getX(i), N.getY(i), N.getZ(i)); if (L) q.c.push(L.getX(i), L.getY(i), L.getZ(i)); else q.c.push(kc.r * dim, kc.g * dim, kc.b * dim); q.u.push(0, 0); } }); };
  const box = (k, L, u0, v0, u1, v1, z0, z1, hex, f = 1) => { const p = (u, v, z) => L(u, v, z), s = (a, b, w) => k === 'siding' || k === 'brick' || k === 'stone' ? [[0, a], [w, a], [w, b], [0, b]] : null, du = Math.abs(u1 - u0), dv = Math.abs(v1 - v0);
    quad(k, p(u0, v0, z0), p(u1, v0, z0), p(u1, v0, z1), p(u0, v0, z1), hex, s(z0, z1, du), f); quad(k, p(u1, v0, z0), p(u1, v1, z0), p(u1, v1, z1), p(u1, v0, z1), hex, s(z0, z1, dv), f); quad(k, p(u1, v1, z0), p(u0, v1, z0), p(u0, v1, z1), p(u1, v1, z1), hex, s(z0, z1, du), f); quad(k, p(u0, v1, z0), p(u0, v0, z0), p(u0, v0, z1), p(u0, v1, z1), hex, s(z0, z1, dv), f);
    quad('plain', p(u0, v0, z1), p(u1, v0, z1), p(u1, v1, z1), p(u0, v1, z1), hex, null, f); };
  const TURN = { E: [0, -1, 1, 0], W: [0, 1, -1, 0], S: [1, 0, 0, 1], N: [-1, 0, 0, -1] };   // which way the house faces -> how (u, v) lies on the ground
  const frame = (o, front, rot = 0) => { let [a, b, c, d] = TURN[front]; if (rot) { const s = Math.sin(rot), k = Math.cos(rot); [a, c, b, d] = [a * k - c * s, a * s + c * k, b * k - d * s, b * s + d * k]; } return (u, v, z) => [o[0] + a * u + b * v, o[1] + c * u + d * v, z]; };
  const W0 = new THREE.Color('#e8f0ff');

  for (const h of S.houses || []) {
    const L = frame(h.o, h.front, h.rot), R = h.shingle ? 'shingle' : 'tile', skin0 = h.skin || 'siding', trim = h.trim, clr = c => c === 't' ? trim : c === 'w' || !c ? h.wall : c;
    const roofQ = (a, b, c, d, len, up) => quad(R, a, b, c, d, h.roof, [[0, 0], [len, 0], [len, up], [0, up]]);
    const wallQ = (k, pts, hex) => { for (let i = 1; i < pts.length - 1; i++) { const T = [pts[0], pts[i], pts[i + 1]]; tri(k, ...T.map(t => t.w), hex, T.map(t => [t.s, t.z])); } };
    // a wing: walls with a gable at each end and a roof, ridge going back ('V') or along the front ('U'); eaves zl and zr may differ
    const wing = (kind, u0, v0, u1, v1, zl, zr, pk, zp, o = {}) => {
      const M = kind === 'V' ? (a, b, z) => L(a, b, z) : (a, b, z) => L(b, a, z), [a0, a1, b0, b1] = kind === 'V' ? [u0, u1, v0, v1] : [v0, v1, u0, u1], z0 = o.z0 || 0, sk = o.skin || skin0, wc = clr(o.wall), ov = o.over ?? .42, oe = o.eave ?? .42;
      for (const b of [b0, b1]) wallQ(sk, [[a0, z0], [a1, z0], [a1, zr], [pk, zp], [a0, zl]].map(([a, z]) => ({ w: M(a, b, z), s: a, z })), wc);
      wallQ(sk, [[b0, z0], [b1, z0], [b1, zl], [b0, zl]].map(([b, z]) => ({ w: M(a0, b, z), s: b, z })), wc); wallQ(sk, [[b0, z0], [b1, z0], [b1, zr], [b0, zr]].map(([b, z]) => ({ w: M(a1, b, z), s: b, z })), wc);
      if (sk === 'siding' && o.corners !== 0) for (const [a, sa] of [[a0, 1], [a1, -1]]) for (const [b, sb] of [[b0, -1], [b1, 1]]) { const z = a === a0 ? zl : zr; quad('plain', M(a - sa * .02, b + sb * .02, z0), M(a + sa * .12, b + sb * .02, z0), M(a + sa * .12, b + sb * .02, z), M(a - sa * .02, b + sb * .02, z), trim); quad('plain', M(a - sa * .02, b + sb * .02, z0), M(a - sa * .02, b - sb * .12, z0), M(a - sa * .02, b - sb * .12, z), M(a - sa * .02, b + sb * .02, z), trim); }
      const c0 = b0 - ov, c1 = b1 + ov, T = .13;
      for (const [ae, ze, s] of [[a0, zl, -1], [a1, zr, 1]]) {   // each slope: tiles, the board under the eave, the boards up the gable
        const run = Math.abs(pk - ae), k = (zp - ze) / run, a = ae + s * oe, z = ze - k * oe, len = Math.hypot(run + oe, zp - z);
        roofQ(M(a, c0, z + T), M(a, c1, z + T), M(pk, c1, zp + T), M(pk, c0, zp + T), c1 - c0, len);
        quad('plain', M(a, c0, z), M(a, c1, z), M(pk, c1, zp), M(pk, c0, zp), trim, null, .8);
        quad('plain', M(a, c0, z - .14), M(a, c1, z - .14), M(a, c1, z + .02), M(a, c0, z + .02), trim); quad(R, M(a, c0, z + .02), M(a, c1, z + .02), M(a, c1, z + T), M(a, c0, z + T), h.roof, null, .7);
        for (const c of [c0, c1]) { quad('plain', M(a, c, z - .16), M(pk, c, zp - .16), M(pk, c, zp + .02), M(a, c, z + .02), trim); quad('plain', M(a, c, z + .02), M(pk, c, zp + .02), M(pk, c, zp + T + .05), M(a, c, z + T + .05), h.roof, null, h.shingle ? .8 : 1.12); }
      }
      if (!h.shingle) { const r = .15; quad('plain', M(pk - r, c0, zp + T), M(pk - r, c1, zp + T), M(pk, c1, zp + T + .1), M(pk, c0, zp + T + .1), h.roof, null, 1.1); quad('plain', M(pk + r, c0, zp + T), M(pk + r, c1, zp + T), M(pk, c1, zp + T + .1), M(pk, c0, zp + T + .1), h.roof, null, 1.1); }
    };
    const hip = (u0, v0, u1, v1, z, rise, o = {}) => { const sk = o.skin || skin0, z0 = o.z0 || 0, e = .45, T = .13; box(sk, L, u0, v0, u1, v1, z0, z, clr(o.wall)); const A = u0 - e, D = u1 + e, F = v0 - e, G = v1 + e, w = D - A, d = G - F, in_ = Math.min(w, d) / 2, za = z - .1, zt = z + rise;
      const r0 = w > d ? [A + in_, (F + G) / 2] : [(A + D) / 2, F + in_], r1 = w > d ? [D - in_, (F + G) / 2] : [(A + D) / 2, G - in_], len = Math.hypot(in_, rise), P = (u, v) => L(u, v, za + T), Q = r => L(r[0], r[1], zt);
      const side = (a, b, c, d_, l, i0, i1) => quad(R, a, b, c, d_, h.roof, [[0, 0], [l, 0], [l - i1, len], [i0, len]]);
      if (w > d) { side(P(A, F), P(D, F), Q(r1), Q(r0), w, in_, in_); side(P(D, G), P(A, G), Q(r0), Q(r1), w, in_, in_); tri(R, P(D, F), P(D, G), Q(r1), h.roof, [[0, 0], [d, 0], [d / 2, len]]); tri(R, P(A, G), P(A, F), Q(r0), h.roof, [[0, 0], [d, 0], [d / 2, len]]); }
      else { side(P(A, G), P(A, F), Q(r0), Q(r1), d, in_, in_); side(P(D, F), P(D, G), Q(r1), Q(r0), d, in_, in_); tri(R, P(A, F), P(D, F), Q(r0), h.roof, [[0, 0], [w, 0], [w / 2, len]]); tri(R, P(D, G), P(A, G), Q(r1), h.roof, [[0, 0], [w, 0], [w / 2, len]]); }
      box('plain', L, A, F, D, G, za - .1, za + .04, trim); for (const [p, q] of [[[A, F], r0], [[D, F], w > d ? r1 : r0], [[A, G], w > d ? r0 : r1], [[D, G], r1], [r0, r1]]) { const du = q[0] - p[0], dv = q[1] - p[1], l = Math.hypot(du, dv) || 1, nx = -dv / l * .13, ny = du / l * .13, z1 = p === r0 ? zt : za + T; if (l > .1) quad('plain', L(p[0] - nx, p[1] - ny, z1 + .06), L(p[0] + nx, p[1] + ny, z1 + .06), L(q[0] + nx, q[1] + ny, zt + .07), L(q[0] - nx, q[1] - ny, zt + .07), h.roof, null, 1.1); } };
    // things on a wall. F turns (along the wall, out from it, height) into the house frame: f front, b back, l and r the sides
    const onWall = (f, at) => f === 'f' ? (s, o, z) => L(s, at - o, z) : f === 'b' ? (s, o, z) => L(s, at + o, z) : f === 'l' ? (s, o, z) => L(at - o, s, z) : (s, o, z) => L(at + o, s, z);
    const panel = (F, s0, z0, s1, z1, o, k, hex, f) => quad(k, F(s0, o, z0), F(s1, o, z0), F(s1, o, z1), F(s0, o, z1), hex, null, f);
    const rim = (F, s0, z0, s1, z1, w, o, hex) => { panel(F, s0 - w, z0 - w, s0, z1 + w, o, 'plain', hex); panel(F, s1, z0 - w, s1 + w, z1 + w, o, 'plain', hex); panel(F, s0, z1, s1, z1 + w, o, 'plain', hex); panel(F, s0, z0 - w, s1, z0, o, 'plain', hex);
      for (const [a, b, c, d] of [[s0 - w, z0 - w, s1 + w, z0 - w], [s1 + w, z0 - w, s1 + w, z1 + w], [s1 + w, z1 + w, s0 - w, z1 + w], [s0 - w, z1 + w, s0 - w, z0 - w]]) quad('plain', F(a, 0, b), F(c, 0, d), F(c, o, d), F(a, o, b), hex, null, .75); };
    const half = (F, c, z, r, o, k, hex, f, n = 12) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI, b = (i + 1) / n * Math.PI; tri(k, F(c, o, z), F(c + Math.cos(a) * r, o, z + Math.sin(a) * r), F(c + Math.cos(b) * r, o, z + Math.sin(b) * r), hex, null, f); } };
    const glass = () => night ? (rnd() < .48 ? ['lit', rnd() < .7 ? '#ffcf96' : '#ffe2b8'] : ['glass', '#10151f']) : ['glass', rnd() < .4 ? '#8b9096' : '#4a5866'];
    const D = {
      V: (u0, v0, u1, v1, zl, zr, pk, zp, o) => wing('V', u0, v0, u1, v1, zl, zr, pk, zp, o), U: (u0, v0, u1, v1, zf, zb, pk, zp, o) => wing('U', u0, v0, u1, v1, zf, zb, pk, zp, o), H: hip,
      // a lean-to slope: from the front edge up to where it meets the wall behind
      A: (u0, v0, u1, v1, z0, z1, o = {}) => { const e = .3; roofQ(L(u0 - e, v0, z0 + .13), L(u1 + e, v0, z0 + .13), L(u1 + e, v1, z1 + .13), L(u0 - e, v1, z1 + .13), u1 - u0 + 2 * e, Math.hypot(v1 - v0, z1 - z0)); quad('plain', L(u0 - e, v0, z0), L(u1 + e, v0, z0), L(u1 + e, v1, z1), L(u0 - e, v1, z1), trim, null, .8); quad('plain', L(u0 - e, v0, z0 - .12), L(u1 + e, v0, z0 - .12), L(u1 + e, v0, z0 + .13), L(u0 - e, v0, z0 + .13), trim); for (const u of [u0 - e, u1 + e]) quad('plain', L(u, v0, z0 - .12), L(u, v1, z1 - .12), L(u, v1, z1 + .17), L(u, v0, z0 + .17), h.roof); },
      // window: face, wall position, start, sill, width, height, panes across, 'a' for a round top
      win: (f, at, s, z, w, hh, n = 2, arch = '', c = 't', tw = .1) => { const F = onWall(f, at), g = glass(), fc = clr(c); rim(F, s, z, s + w, z + hh, tw, .05, fc); panel(F, s, z, s + w, z + hh, .012, ...g); const bar = night ? '#3a3f48' : '#d9d6cc';
        for (let i = 1; i < n; i++) panel(F, s + w * i / n - .025, z, s + w * i / n + .025, z + hh, .03, 'plain', bar); if (n > 1 && hh > 1.1) panel(F, s, z + hh / 2 - .02, s + w, z + hh / 2 + .02, .028, 'plain', bar);
        if (arch) { half(F, s + w / 2, z + hh, w / 2 + tw, .035, 'plain', fc); half(F, s + w / 2, z + hh + .04, w / 2 - .02, .045, ...g); for (const a of [.33, .66]) { const x = Math.cos(a * Math.PI) * w / 2, y = Math.sin(a * Math.PI) * w / 2; quad('plain', F(s + w / 2 - .02, .05, z + hh), F(s + w / 2 + .02, .05, z + hh), F(s + w / 2 + x + .02, .05, z + hh + y), F(s + w / 2 + x - .02, .05, z + hh + y), bar); } } },
      // garage door: sections, a frame, and lites across the top ('fan') or arched panels ('arch')
      gar: (at, u, w, hh, c = '#efece3', style = '') => { const F = onWall('f', at); rim(F, u, .02, u + w, hh, .14, .05, trim); panel(F, u, .02, u + w, hh, .01, 'plain', c); for (let i = 1; i < 4; i++) panel(F, u, hh * i / 4 - .012, u + w, hh * i / 4 + .012, .02, 'plain', c, .72); const n = 8; for (let i = 1; i < n; i++) panel(F, u + w * i / n - .012, .06, u + w * i / n + .012, hh - .06, .018, 'plain', c, .84);
        if (style === 'fan') for (let i = 0; i < 4; i++) half(F, u + w * (i + .5) / 4, hh * .8, w * .095, .025, ...(night ? ['glass', '#10151f'] : ['glass', '#3c4650']), 1, 8); if (style === 'arch') for (let i = 0; i < 4; i++) { const cx = u + w * (i + .5) / 4, r = w * .095; for (const [k, hx, d] of [[1, trim, .024], [.86, c, .03]]) { half(F, cx, hh * .62, r * k, d, 'plain', hx, 1, 8); panel(F, cx - r * k, hh * .12 + (1 - k), cx + r * k, hh * .62, d, 'plain', hx); } } 
        if (night) { const g = onWall('f', at); panel(g, u + w + .22, 1.75, u + w + .36, 2.0, .1, 'lit', '#ffd9a0'); } else panel(F, u + w + .22, 1.75, u + w + .36, 2.0, .06, 'plain', '#3a3c40'); },
      fan: (f, at, c, z, r, cc = 't') => { const F = onWall(f, at); half(F, c, z - .08, r + .1, .03, 'plain', clr(cc)); half(F, c, z, r, .045, 'plain', '#5a5148'); for (let i = 1; i < 5; i++) { const a = i / 5 * Math.PI; quad('plain', F(c - .025, .06, z), F(c + .025, .06, z), F(c + Math.cos(a) * r + .025, .06, z + Math.sin(a) * r), F(c + Math.cos(a) * r - .025, .06, z + Math.sin(a) * r), clr(cc)); } },
      half: (f, at, c, z, r, cc = 't', d = .03) => half(onWall(f, at), c, z, r, d, 'plain', clr(cc)),
      disc: (f, at, c, z, r, cc = 't') => { const F = onWall(f, at); for (const [R0, hx, d] of [[r, clr(cc), .03], [r * .66, '#6a635a', .045]]) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832; tri('plain', F(c, d, z), F(c + Math.cos(a) * R0, d, z + Math.sin(a) * R0), F(c + Math.cos(b) * R0, d, z + Math.sin(b) * R0), hx); } },
      frame: (f, at, s, z, w, hh, c = 't', tw = .1) => rim(onWall(f, at), s, z, s + w, z + hh, tw, .06, clr(c)),
      pan: (f, at, s, z, w, hh, c, k = 'plain', d = .02) => { const F = onWall(f, at); quad(k, F(s, d, z), F(s + w, d, z), F(s + w, d, z + hh), F(s, d, z + hh), clr(c), [[0, z], [w, z], [w, z + hh], [0, z + hh]]); },
      door: (f, at, s, w, hh, c) => { const F = onWall(f, at); rim(F, s, .15, s + w, hh, .1, .05, trim); panel(F, s, .15, s + w, hh, .015, 'plain', c); for (const y of [.3, 1.1]) for (const x of [.12, .55]) panel(F, s + w * x, y, s + w * (x + .33), y + .65, .025, 'plain', c, .85); },
      ch: (u, v, w, d, z, c, k) => { box(k || skin0, L, u - w / 2, v - d / 2, u + w / 2, v + d / 2, 0, z, clr(c)); box('plain', L, u - w / 2 - .06, v - d / 2 - .06, u + w / 2 + .06, v + d / 2 + .06, z - .22, z + .02, trim === '#ece6d8' ? '#d9d0bd' : trim); box('plain', L, u - .16, v - .16, u + .16, v + .16, z, z + .32, '#4a4a4c'); },
      box: (k, u0, v0, u1, v1, z0, z1, c) => box(k, L, u0, v0, u1, v1, z0, z1, clr(c)),
      pv: (u0, v0, z0, u1, v1, z1, n = 3) => { for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n + .03, b = u0 + (u1 - u0) * (i + 1) / n - .03; quad('glass', L(a, v0, z0 + .2), L(b, v0, z0 + .2), L(b, v1, z1 + .2), L(a, v1, z1 + .2), i % 2 ? '#1a2030' : '#202838'); } },
      bush: (u, v, r, hh, c, fl) => { const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, w = L(u, v, 0), K = col(c); const q = buf('leaf'); for (let i = 0; i < P.count; i += 3) { const s = .75 + rnd() * .4; for (let j = 0; j < 3; j++) { const x = P.getX(i + j), y = P.getY(i + j), z = P.getZ(i + j), t = 1 + Math.sin(x * 9 + u) * .1 + Math.sin(z * 11 + v) * .1; q.p.push(w[0] + x * r * t, Math.max(0, hh * .5 + y * hh * .55 * t), -w[1] + z * r * t); q.n.push(x, y * .8 + .3, z); const f = s * (.6 + .4 * (y + 1) / 2) * dim; q.c.push(K.r * f, K.g * f, K.b * f); q.u.push(0, 0); } }
        spikes(w[0], w[1], hh * .5, r, hh * .55, c, 34, .16);
        if (fl) for (let i = 0; i < 44; i++) { const a = rnd() * 6.28, e = rnd() * 1.4, x = Math.cos(a) * Math.cos(e) * r * 1.08, y = hh * .5 + Math.sin(e) * hh * .6, z = Math.sin(a) * Math.cos(e) * r * 1.08, s = .05 + rnd() * .05; tri('plain', [w[0] + x - s, w[1] - z, y], [w[0] + x + s, w[1] - z, y - .02], [w[0] + x, w[1] - z + s, y + s], fl); } },
      flat: (k, pts, c, z = .012) => { const P = pts.map(([u, v]) => { const w = L(u, v, z); return w; }); const sh = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []); for (const t of sh) { const T = t.map(i => P[i]); tri(k, ...T, c, T.map(p => [p[0], p[1]])); } }
    };
    for (const [k, ...a] of h.parts || []) { D[k] ? D[k](...a) : console.warn('street part', k); }
  }

  // the ground: street, sidewalks, curbs that dip at each driveway, gutters, joints, patches and cracks
  const st = S.street, W = (x, y, z) => [x, y, z], [x0, x1] = st.curbs, id = (u, v, z) => [u, v, z], white = '#ffffff', nD = night ? { street: '#8d96b4', walk: '#8790a6' } : { street: white, walk: white };
  const g4 = (k, x, y, X, Y, z, c, f) => quad(k, W(x, y, z), W(X, y, z), W(X, Y, z), W(x, Y, z), c, null, f);
  const bp = st.bend_points, yN = bp[0][1], bend = new THREE.CatmullRomCurve3(bp.map(([x, y]) => new V(x, 0, y)), false, 'centripetal').getPoints(28).map(p => [p.x, p.z]);
  const ribbon = (k, pts, a, b, z, c, f) => { const N = pts.map((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], r = pts[Math.max(i - 1, 0)], dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy); return pts === bend && !i ? [1, 0] : [dy / l, -dx / l]; }); for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], n = N[i], m = N[i + 1]; quad(k, W(p[0] + n[0] * a, p[1] + n[1] * a, z), W(p[0] + n[0] * b, p[1] + n[1] * b, z), W(q[0] + m[0] * b, q[1] + m[1] * b, z), W(q[0] + m[0] * a, q[1] + m[1] * a, z), c, null, f); } };
  const hw = (x1 - x0) / 2, sw = st.far_sidewalk[1] - st.far_sidewalk[0];
  g4('street', x0, st.south_end, x1, yN, .004, nD.street); ribbon('street', bend, -hw, hw, .004, nD.street);
  for (const s of st.side_streets || []) { const [ya, yb] = s.y, far = s.to; g4('street', Math.min(far, s.from), ya, Math.max(far, s.from), yb, .003, nD.street); for (const y of [[ya - sw, ya], [yb, yb + sw]]) g4('walk', Math.min(far, s.from), y[0], Math.max(far, s.from), y[1], .02, nD.walk); }
  const gaps = side => (st.side_streets || []).filter(s => s.side === side).map(s => s.y), runs = side => { const g = gaps(side).sort((a, b) => a[0] - b[0]), out = []; let y = st.south_end; for (const [a, b] of g) { out.push([y, a]); y = b; } out.push([y, yN]); return out; };
  const curbC = night ? '#8f96a8' : '#e3dfd3';
  for (const [side, x, s, w0, w1] of [['W', x0, 1, ...st.near_sidewalk], ['E', x1, -1, ...st.far_sidewalk]]) for (const [ya, yb] of runs(side)) {
    g4('walk', w0, ya, w1, yb, .02, nD.walk); g4('walk', x, ya, x + s * .42, yb, .009, nD.walk, .86);
    for (let y = Math.ceil(ya / 1.52) * 1.52; y < yb; y += 1.52) g4('mark', w0, y - .02, w1, y + .02, .026, '#8a857a', .8);
    // curb: full height, then a ramp down to the driveway lip and up again
    const cut = (st.aprons || []).filter(c => c[0] === side && c[1] > ya && c[2] < yb).sort((a, b) => a[1] - b[1]); let y = ya; const pr = (a, b, ha, hb) => { const o = x - s * .13; quad('walk', W(x, a, 0), W(x, b, 0), W(x, b, hb), W(x, a, ha), curbC); quad('walk', W(x, a, ha), W(x, b, hb), W(o, b, hb), W(o, a, ha), curbC); if (ha > .05 || hb > .05) quad('walk', W(o, a, 0), W(o, b, 0), W(o, b, hb), W(o, a, ha), curbC); };
    for (const [, a, b] of cut) { pr(y, a - .6, .13, .13); pr(a - .6, a, .13, .03); pr(a, b, .03, .03); pr(b, b + .6, .03, .13); y = b + .6; } pr(y, yb, .13, .13);
  }
  for (const s of [-1, 1]) { ribbon('walk', bend, s * hw, s * (hw + sw), .02, nD.walk); ribbon('walk', bend, s * (hw - .42), s * hw, .009, nD.walk, .86); ribbon('walk', bend, s * hw, s * (hw + .13), .13, curbC); }
  for (const [x, y, X, Y, f] of st.patches || []) g4('mark', x, y, X, Y, .008, '#5c5d62', f || .9);
  for (const c of st.cracks || []) for (let i = 0; i < c.length - 1; i++) { let [a, b] = c[i]; const [A, Bb] = c[i + 1], n = 5; for (let j = 1; j <= n; j++) { const t = j / n, X = c[i][0] + (A - c[i][0]) * t + (j < n ? (rnd() - .5) * .35 : 0), Y = c[i][1] + (Bb - c[i][1]) * t + (j < n ? (rnd() - .5) * .35 : 0), l = Math.hypot(X - a, Y - b), nx = -(Y - b) / l * .022, ny = (X - a) / l * .022; quad('mark', W(a - nx, b - ny, .01), W(a + nx, b + ny, .01), W(X + nx, Y + ny, .01), W(X - nx, Y - ny, .01), '#26272b'); a = X; b = Y; } }
  for (const [x, y, r] of st.covers || []) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832, b = (i + 1) / 14 * 6.2832; tri('mark', W(x, y, .01), W(x + Math.cos(a) * r, y + Math.sin(a) * r, .01), W(x + Math.cos(b) * r, y + Math.sin(b) * r, .01), '#4a4b50'); }
  for (const [side, a, b] of st.red || []) { const x = side === 'W' ? x0 : x1, s = side === 'W' ? 1 : -1; quad('mark', W(x + s * .012, a, .005), W(x + s * .012, b, .005), W(x + s * .012, b, .135), W(x + s * .012, a, .135), '#a8423f'); g4('mark', Math.min(x, x - s * .13), a, Math.max(x, x - s * .13), b, .136, '#a8423f'); }

  // plants and trees
  const tube = (x, y, z0, z1, r0, r1, hex, n = 7, k = 'plain') => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; quad(k, W(x + Math.cos(a) * r0, y + Math.sin(a) * r0, z0), W(x + Math.cos(b) * r0, y + Math.sin(b) * r0, z0), W(x + Math.cos(b) * r1, y + Math.sin(b) * r1, z1), W(x + Math.cos(a) * r1, y + Math.sin(a) * r1, z1), hex, null, .85 + .2 * (i % 2)); } };
  const frond = (x, y, z, a, len, rise, drop, wd, hex) => { let p = [x, y, z]; const n = 5, ca = Math.cos(a), sa = Math.sin(a), at = t => [x + ca * len * (t - .12 * t * t), y + sa * len * (t - .12 * t * t), z + rise * Math.sin(t * 2.2) - drop * t * t]; let w0 = .05; for (let i = 1; i <= n; i++) { const t = i / n, q = at(t), w = wd * Math.sin(Math.min(1, t * 1.15 + .12) * Math.PI) + .02, f = .75 + .35 * rnd(); for (const s of [-1, 1]) quad('leaf', p, q, [q[0] - sa * w * s, q[1] + ca * w * s, q[2] - w * .55], [p[0] - sa * w0 * s, p[1] + ca * w0 * s, p[2] - w0 * .55], hex, null, f * (s > 0 ? 1 : .82)); p = q; w0 = w; } };
  const feather = (x, y, hh, s = 1) => { tube(x, y, 0, hh, .26 * s, .17 * s, '#8f8a80', 8); tube(x, y, hh - .9, hh + .1, .19 * s, .13 * s, '#7f8f5a', 8); for (let i = 0; i < 17; i++) frond(x, y, hh, i * 2.4 + rnd() * .4, (2.5 + rnd() * .7) * s, .9 + (i % 4) * .35, 1.5 + rnd() * 1.1, .34, i % 7 === 0 ? '#a08a4a' : i % 2 ? '#5f7f45' : '#6d8c4c'); };
  const fanpalm = (x, y, hh, s = 1, n = 34) => { tube(x, y, 0, hh, .4 * s, .27 * s, '#8a7a62', 9); for (let i = 0; i < n; i++) { const up = i / n; frond(x, y, hh, i * 2.4 + rnd() * .3, (1.7 + rnd() * .5) * s, .15 + up * 2.0, 1.5 - up * 1.2, .5 * s, i < 5 ? '#93884c' : i % 3 ? '#55753c' : '#6a8748'); }
    for (let i = 0; i < n * .9; i++) { const a = i * 2.4, z = hh - .1 - (i % 5) * hh * .05, l = (.75 + rnd() * .35) * s, d = 1.5 + rnd() * .7, c = Math.cos(a), q = Math.sin(a), w = .3 * s, p = (k, z1, o) => [x + c * k - q * o, y + q * k + c * o, z1]; quad('leaf', p(.2 * s, z, -.05), p(.2 * s, z, .05), p(l, z - d * .45, w), p(l, z - d * .45, -w), '#8d7048', null, .75 + rnd() * .4); quad('leaf', p(l, z - d * .45, -w), p(l, z - d * .45, w), p(l * .8, z - d, w * .5), p(l * .8, z - d, -w * .5), '#7f6340', null, .7 + rnd() * .4); } };
  let tn = 3; const leafyT = (x, y, o) => { const g = leafyTree(THREE, { s: tn++, night, ...o }); g.position.set(x, 0, -y); absorb(g, m => m.material.vertexColors ? 'crown' : 'plain', o.bark || '#7a6a5a'); };
  const T = {
    cypress: (x, y, hh, n = 1, dx = 0, dy = 0) => { for (let i = 0; i < n; i++) { const X = x + dx * i, Y = y + dy * i, H = hh * (.82 + ((i * 7) % 5) * .05); tube(X, Y, .3, H * .45, .5, .72, '#33452f', 7, 'leaf'); tube(X, Y, H * .45, H, .72, .04, '#2c3d2a', 7, 'leaf'); } },
    fan: (x, y, hh, s, n) => fanpalm(x, y, hh, s, n), feather: (x, y, hh, s) => feather(x, y, hh, s),
    leafy: (x, y, hh, r, c, n = 700, size = .24) => leafyT(x, y, { h: hh, r, leaf: new THREE.Color(c).getHex(), n, size }),
    gum: (x, y, hh) => { tube(x, y, 0, hh * .6, .35, .2, '#c9c0ae', 7); for (let i = 0; i < 9; i++) blob(x + Math.sin(i * 2.4) * 1.7, y + Math.cos(i * 2.4) * 1.7, hh * (.45 + i * .06), 1.9 - i * .07, 2.6, '#6a7c60'); },
    mass: (x, y, z, r, rz, c) => blob(x, y, z, r, rz, c)
  };
  // loose leaves standing off a rounded shape, so bushes and far trees don't have a hard edge
  function spikes(x, y, z, r, rz, c, n, s) { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, h = rnd() * 1.75 - .75, q = Math.sqrt(1 - Math.min(1, h * h)), d = [Math.cos(a) * q, Math.sin(a) * q, h], P = [x + d[0] * r * .97, y + d[1] * r * .97, Math.max(.05, z + d[2] * rz * .97)], k = s * (.7 + rnd() * .7), u = a + rnd() - .5, f = .62 + .5 * rnd() * (.6 + .4 * h);
    tri('leaf', [P[0] - Math.sin(u) * k * .5, P[1] + Math.cos(u) * k * .5, P[2] - k * .2], [P[0] + Math.sin(u) * k * .5, P[1] - Math.cos(u) * k * .5, P[2] - k * .2], [P[0] + d[0] * k * .45 + Math.cos(u * 5) * k * .4, P[1] + d[1] * k * .45 + Math.sin(u * 5) * k * .4, P[2] + k * (.3 + h * .3)], c, null, f); } }
  function blob(x, y, z, r, rz, c) { if (r > 1.2) spikes(x, y, z, r, rz, c, 150, .2 + r * .07); const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, q = buf('leaf'), K = col(c); for (let i = 0; i < P.count; i += 3) { const s = .72 + rnd() * .4; for (let j = 0; j < 3; j++) { const a = P.getX(i + j), b = P.getY(i + j), d = P.getZ(i + j), t = 1 + Math.sin(a * 7 + x) * .14 + Math.sin(d * 9 + y) * .12; q.p.push(x + a * r * t, z + b * rz * t, -y + d * r * t); q.n.push(a, b * .8 + .3, d); const f = s * (.55 + .45 * (b + 1) / 2) * dim; q.c.push(K.r * f, K.g * f, K.b * f); q.u.push(0, 0); } } }
  for (const [k, ...a] of S.trees || []) T[k](...a);

  // fences: boards with small gaps drawn as darker lines, a cap, posts
  for (const f of S.fences || []) { const [ax, ay] = f.a, [bx, by] = f.b, l = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / l, dy = (by - ay) / l, F = (s, o, z) => [ax + dx * s - dy * o, ay + dy * s + dx * o, z], hx = f.color; quad('plain', F(0, 0, 0), F(l, 0, 0), F(l, 0, f.h), F(0, 0, f.h), hx, null, .62);
    if (f.solid) { box('plain', F, 0, -.08, l, .08, 0, f.h, hx); continue; } const n = Math.round(l / .3); for (let i = 0; i < n; i++) { const s0 = l * i / n + .012, s1 = l * (i + 1) / n - .012, z = f.h - (i % 3) * .012, v = .85 + rnd() * .3; for (const o of [-.03, .03]) quad('plain', F(s0, o, .03), F(s1, o, .03), F(s1, o, z), F(s0, o, z), hx, null, v); } }

  // street lights: tapered concrete-gray pole, an arm that curves out over the street, a lamp head
  for (const l of S.lights || []) { const [x, y] = l.at, s = l.arm === 'W' ? -1 : 1, hh = l.h; tube(x, y, 0, hh * .8, .13, .085, '#a39f95', 8); let p = [x, y, hh * .8]; for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2, q = [x + s * (1 - Math.cos(a)) * 2.1, y, hh * .8 + Math.sin(a) * hh * .19]; for (const [dy, dz] of [[.045, 0], [0, .045]]) quad('plain', [p[0], p[1] - dy, p[2] - dz], [q[0], q[1] - dy, q[2] - dz], [q[0], q[1] + dy, q[2] + dz], [p[0], p[1] + dy, p[2] + dz], '#6f7278'); p = q; }
    box('plain', id, Math.min(p[0], p[0] + s * .75), y - .14, Math.max(p[0], p[0] + s * .75), y + .14, p[2] - .05, p[2] + .1, '#7c8086'); g4(night ? 'lit' : 'plain', p[0] + (s > 0 ? .1 : -.65), y - .1, p[0] + (s > 0 ? .65 : -.1), y + .1, p[2] - .06, night ? '#ffe2a8' : '#dcdcd6'); const hx = p[0] + s * .4;
    if (night) { const pl = new THREE.PointLight(0xffc98a, 14, 16, 1.6); pl.position.set(hx, p[2] - .3, -y); if (l.glow !== 0) root.add(pl); const pool = new THREE.Mesh(new THREE.CircleGeometry(4.5, 28), new THREE.MeshBasicMaterial({ color: 0xffc98a, transparent: true, opacity: .1, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.position.set(hx, .03, -y); root.add(pool); } }

  // parked cars and trucks: a body, a cabin with glass, wheels; no badges and no plates
  const SHAPE = { sedan: [4.55, 1.76, .32, .92, 1.44, [.9, 1.55, 3.05, 3.95]], suv: [4.6, 1.84, .4, 1.08, 1.78, [.85, 1.3, 3.95, 4.5]], van: [4.9, 1.9, .34, 1.05, 1.76, [.7, 1.5, 4.4, 4.8]], pickup: [5.5, 1.92, .48, 1.1, 1.82, [1.35, 1.85, 3.2, 3.45]], hatch: [4.0, 1.7, .32, .95, 1.42, [.75, 1.45, 3.1, 3.85]] };
  for (const c of S.cars || []) { const [len, wd, z0, zb, zt, [a, b, d, e]] = SHAPE[c.kind], hx = c.color, r = c.kind === 'pickup' || c.kind === 'suv' ? .37 : .32, t = c.turn * Math.PI / 180, ct = Math.cos(t), sn = Math.sin(t), F = (s, o, z) => [c.at[0] + ct * (s - len / 2) * -1 - sn * o, c.at[1] + sn * (s - len / 2) * -1 + ct * o, z], w = wd / 2, q = (k, A, Bq, Cq, Dq, h2, f) => quad(k, F(...A), F(...Bq), F(...Cq), F(...Dq), h2, null, f);   // s runs from the nose back
    const body = [[0, z0 + .12], [.04, zb - .24], [.35, zb - .1], [a, zb], [len - (c.kind === 'pickup' ? .05 : .3), zb], [len - .02, zb - .2], [len, z0 + .12], [len - .15, z0], [.15, z0]];
    for (const o of [-w, w]) { const P = body.map(([s, z]) => F(s, o, z)), C0 = F(len / 2, o, .7); for (let i = 0; i < P.length; i++) tri('paint', C0, P[i], P[(i + 1) % P.length], hx, null, o < 0 ? .95 : 1); for (const ws of [len * .185, len * .8]) { for (let i = 0; i < 12; i++) { const A = i / 12 * 6.2832, Bz = (i + 1) / 12 * 6.2832, oo = o * 1.015, g = (R, an) => F(ws + Math.cos(an) * R, oo, Math.max(.01, r + Math.sin(an) * R)); if (i < 6) tri('plain', F(ws, oo, r), g(r + .07, A), g(r + .07, Bz), '#0c0c0e'); { const io = o * .74, T2 = (an, oz) => F(ws + Math.cos(an) * r, oz, Math.max(.005, r + Math.sin(an) * r)); quad('plain', T2(A, o * 1.02), T2(Bz, o * 1.02), T2(Bz, io), T2(A, io), '#131416'); } const oq = o * 1.03, g2 = (R, an) => F(ws + Math.cos(an) * R, oq, r + Math.sin(an) * R); tri('plain', F(ws, oq, r), g2(r, A), g2(r, Bz), '#17181a'); const o3 = o * 1.04, g3 = (R, an) => F(ws + Math.cos(an) * R, o3, r + Math.sin(an) * R); tri('plain', F(ws, o3, r), g3(r * .62, A), g3(r * .62, Bz), i % 2 ? '#9a9ea4' : '#6c7076'); } }
      const oo = o * 1.006; q('plain', [.3, oo, zb - .33], [len - .3, oo, zb - .33], [len - .3, oo, zb - .3], [.3, oo, zb - .3], hx, .6); for (const s of [(b + d) / 2 - .1, d - .02]) q('plain', [s, oo, z0 + .15], [s + .015, oo, z0 + .15], [s + .015, oo, zb], [s, oo, zb], hx, .5); }
    for (let i = 0; i < body.length - 1; i++) { const [s, z] = body[i], [S2, Z] = body[i + 1]; q('paint', [s, -w, z], [s, w, z], [S2, w, Z], [S2, -w, Z], hx, i < 2 || i > 4 ? .9 : 1); }
    q('plain', [.2, -w * .9, z0 + .02], [.2, w * .9, z0 + .02], [len - .2, w * .9, z0 + .02], [len - .2, -w * .9, z0 + .02], '#0a0a0c');
    const m = w * .95, n = w * .74, gl = night ? '#0b0e14' : '#232c36'; q('glass', [a, -m, zb], [a, m, zb], [b, n, zt], [b, -n, zt], gl); q('paint', [b, -n, zt], [b, n, zt], [d, n, zt], [d, -n, zt], hx, 1.05); q('glass', [d, -n, zt], [d, n, zt], [e, m, zb], [e, -m, zb], gl);
    for (const o of [-1, 1]) { q('paint', [a, o * m, zb], [e, o * m, zb], [d, o * n, zt], [b, o * n, zt], hx, .9); const k = (s, y, x = .012) => [s, o * (m + (n - m) * y + x), zb + (zt - zb) * y], mid = (b + d) / 2; quad('glass', F(...k(a + .3, .1)), F(...k(mid - .04, .1)), F(...k(mid - .04, .86)), F(...k(b + .1, .86)), gl); quad('glass', F(...k(mid + .04, .1)), F(...k(e - .28, .1)), F(...k(d - .06, .86)), F(...k(mid + .04, .86)), gl); q('plain', [a + .35, o * (w + .16), zb + .02], [a + .35, o * w, zb + .02], [a + .35, o * w, zb + .18], [a + .35, o * (w + .16), zb + .18], hx, .6); }
    for (const o of [-1, 1]) { q('plain', [-.012, o * w * .93, zb - .33], [-.012, o * w * .58, zb - .33], [.025, o * w * .58, zb - .2], [.025, o * w * .93, zb - .2], night ? '#5a5e66' : '#e6e8ea'); q('plain', [len + .012, o * w * .95, zb - .42], [len + .012, o * w * .74, zb - .42], [len + .005, o * w * .74, zb - .16], [len + .005, o * w * .95, zb - .16], '#8e1f22'); }
    q('plain', [-.015, -w * .5, z0 + .16], [-.015, w * .5, z0 + .16], [.012, w * .5, zb - .32], [.012, -w * .5, zb - .32], '#24262a'); q('plain', [len + .014, -w * .9, z0 + .1], [len + .014, w * .9, z0 + .1], [len + .014, w * .9, z0 + .26], [len + .014, -w * .9, z0 + .26], c.kind === 'pickup' ? '#9a9da2' : hx, .8);
    if (c.kind === 'pickup') q('plain', [e + .12, -w * .84, zb + .005], [e + .12, w * .84, zb + .005], [len - .14, w * .84, zb + .005], [len - .14, -w * .84, zb + .005], '#1b1c1f');
    g4c(F, len, w); }
  function g4c(F, len, w) { quad('shade', F(-.1, -w - .12, .014), F(len + .1, -w - .12, .014), F(len + .1, w + .12, .014), F(-.1, w + .12, .014), '#000000'); }

  // small things: mailboxes on posts, green utility boxes and lids, a hydrant, bins, stones, hoops
  const Y = {
    mail: (x, y, n = 1, s = 1) => { box('plain', id, x - .05, y - .05, x + .05, y + .05, 0, 1.0, '#2b2724'); box('plain', id, x - .24, y - .26 * n, x + .24, y + .26 * n, .98, 1.02, '#2b2724'); for (let i = 0; i < n; i++) { const c = y + (i - (n - 1) / 2) * .28; box('plain', id, x - .25, c - .1, x + .25, c + .1, 1.02, 1.16, '#17181a'); for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI, b = (j + 1) / 6 * Math.PI, p = (X, t) => [X, c + Math.cos(t) * .1, 1.16 + Math.sin(t) * .1]; quad('plain', p(x - .25, a), p(x + .25, a), p(x + .25, b), p(x - .25, b), '#1d1e21'); tri('plain', [x - .25 * s, c, 1.16], p(x - .25 * s, a), p(x - .25 * s, b), '#222327'); } } },
    util: (x, y) => { box('plain', id, x - .28, y - .28, x + .28, y + .28, 0, .55, '#3f5a4c'); box('plain', id, x - .31, y - .31, x + .31, y + .31, .55, .66, '#4a6757'); },
    lid: (x, y, w = .6, d = .4, c = '#8f928c') => g4('mark', x - w / 2, y - d / 2, x + w / 2, y + d / 2, .03, c),
    hydrant: (x, y) => { tube(x, y, 0, .08, .17, .17, '#c9a02c', 10); tube(x, y, .08, .55, .11, .11, '#d9ae34', 10); tube(x, y, .55, .72, .15, .03, '#d9ae34', 10); box('plain', id, x - .2, y - .05, x + .2, y + .05, .34, .46, '#c9a02c'); },
    bin: (x, y, c = '#2f3a44') => { tube(x, y, .06, 1.0, .25, .33, c, 4); box('plain', id, x - .27, y - .27, x + .27, y + .27, 1.0, 1.07, c); }, rock: (x, y, r, c = '#a39c90') => blob(x, y, r * .3, r, r * .5, c), pot: (x, y, c = '#a4583a') => { tube(x, y, 0, .4, .16, .24, c, 10); blob(x, y, .5, .24, .2, '#5d7a45'); },
    hoop: (x, y, t = 1) => { box('plain', id, x - .06, y - .06, x + .06, y + .06, 0, 3.0, '#1d1f23'); box('plain', id, x + t * .3, y - .55, x + t * .36, y + .55, 2.75, 3.5, '#aeb4ba'); box('plain', id, x + t * .28, y - .58, x + t * .3, y + .58, 2.72, 3.53, '#2b2e33'); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, b = (i + 1) / 10 * 6.2832; quad('plain', [x + t * .62 + Math.cos(a) * .23, y + Math.sin(a) * .23, 3.0], [x + t * .62 + Math.cos(b) * .23, y + Math.sin(b) * .23, 3.0], [x + t * .62 + Math.cos(b) * .23, y + Math.sin(b) * .23, 3.04], [x + t * .62 + Math.cos(a) * .23, y + Math.sin(a) * .23, 3.04], '#b5562c'); } },
    sign: (x, y) => { tube(x, y, 0, 2.7, .03, .03, '#8d9096', 6); }, wall: (x, y, X, Y2, hh, c) => box('plain', id, x, y, X, Y2, 0, hh, c), steps: (x, y, X, Y2, n) => { for (let i = 0; i < n; i++) box('plain', id, x + (X - x) * i / n, y, X, Y2, 0, .16 * (i + 1), '#bdb8ab'); }
  };
  for (const [k, ...a] of S.things || []) Y[k](...a);

  // one mesh per material
  const tx = (fn, n = 64) => { const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = Math.max(0, Math.min(255, fn(x / n, y / n, x, y) * 255)); d.set([v, v, v, 255], (y * n + x) * 4); } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const X = tex.street || (tex.street = {
    siding: tx((u, v) => { const b = v * 4 % 1; return b > .88 ? .62 : .93 + .05 * b + ((Math.floor(v * 4) * 7 % 5) - 2) * .006; }), tile: tx((u, v) => { const c = u * 6 % 1, r = v * 4 % 1; return (.66 + .34 * Math.sin(c * Math.PI)) * (r < .12 ? .68 : .94 + .06 * r) * (.93 + ((Math.floor(u * 6) * 5 + Math.floor(v * 4) * 3) % 7) * .012); }),
    shingle: tx((u, v) => { const r = v * 8 % 1, o = Math.floor(v * 8) % 2 * .06, c = Math.floor((u + o) * 8); return (r < .14 ? .7 : .95) * (.86 + ((c * 5 + Math.floor(v * 8) * 3) % 7) * .025); }), brick: tx((u, v) => { const r = Math.floor(v * 8), c = (u * 4 + (r % 2) * .5) % 1, k = v * 8 % 1; return c < .06 || k < .14 ? 1.0 : .74 + ((Math.floor(u * 4 + (r % 2) * .5) * 5 + r * 3) % 6) * .03; }),
    stone: tx((() => { const P = Array.from({ length: 26 }, (_, i) => [(i * .618) % 1, (i * .3819 + (i % 5) * .13) % 1, .62 + (i * 7 % 9) * .042]); return (u, v) => { let a = 9, b = 9, s = 1; for (const [x, y, c] of P) { let dx = Math.abs(u - x), dy = Math.abs(v - y); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const d = dx * dx + dy * dy * 1.3; if (d < a) { b = a; a = d; s = c; } else if (d < b) b = d; } const e = Math.sqrt(b) - Math.sqrt(a); return e < .022 ? .42 : s * (1 - Math.sqrt(a) * .9); }; })()) });
  const RP = { siding: [1, 1 / .8], tile: [1 / 1.5, 1 / 1.6], shingle: [1 / 2, 1 / 1.6], brick: [1 / .9, 1 / .62], stone: [1 / 1.3, 1 / 1.3] };
  const base = { vertexColors: true, side: THREE.DoubleSide }, M = (o) => new THREE.MeshStandardMaterial({ ...base, ...o }), layer = n => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n });
  const mats = { plain: () => M({ roughness: .85 }), paint: () => M({ roughness: .35, metalness: .15 }), leaf: () => M({ roughness: .95 }), glass: () => M({ roughness: .15, metalness: .1 }), lit: () => new THREE.MeshBasicMaterial({ ...base, toneMapped: true }), mark: () => M({ roughness: 1, ...layer(4) }),
    street: () => M({ roughness: .95, ...ground(THREE, 'asphalt') }), walk: () => M({ roughness: .95, ...ground(THREE, 'concrete'), ...layer(2) }), drive: () => M({ roughness: .95, ...ground(THREE, 'concrete'), ...layer(1) }), gravel: () => M({ roughness: 1, ...ground(THREE, 'concrete'), ...layer(1) }), shade: () => new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .32, depthWrite: false, ...layer(3) }) };
  let tris = 0; const crownM = B.crown && leafyTree(THREE, { n: 1, night }).children.find(m => m.material.vertexColors).material;
  // cut each material's mesh into four parts around the house (north, east, south, behind), so what's out of view isn't drawn
  const part = q => { const out = [0, 1, 2, 3].map(() => ({ p: [], n: [], c: [], u: [] })); for (let i = 0; i < q.p.length / 9; i++) { const x = (q.p[i * 9] + q.p[i * 9 + 3] + q.p[i * 9 + 6]) / 3, y = -(q.p[i * 9 + 2] + q.p[i * 9 + 5] + q.p[i * 9 + 8]) / 3, o = out[x < -12 ? 3 : y > 12 + Math.max(0, x - 18) * .5 ? 0 : y < -9 - Math.max(0, x - 18) * .5 ? 2 : 1]; for (const t of ['p', 'n', 'c']) for (let j = 0; j < 9; j++) o[t].push(q[t][i * 9 + j]); for (let j = 0; j < 6; j++) o.u.push(q.u[i * 6 + j]); } return out.filter(o => o.p.length); };
  for (const [k, Q] of Object.entries(B)) { const mat = k === 'crown' ? crownM : mats[k] ? mats[k]() : M({ roughness: .88, map: X[k] }); for (const q of part(Q)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(q.c, 3)); if (RP[k]) q.u = q.u.map((v, i) => v * RP[k][i % 2]); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2));
    const me = new THREE.Mesh(g, mat); me.name = 'street_' + k; me.receiveShadow = true; me.raycast = () => {};   // taps only reach a few meters, so the street never needs checking
    root.add(me); tris += q.p.length / 9; } }
  root.userData.tris = tris;
}
export function buildOutside(THREE, scene, S, night) {
  if (!S) return null;
  const root = new THREE.Group(); root.name = 'outside'; scene.add(root);
  const M = (c, r = .9, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...extra });
  const mats = {}; const m = (c, r) => mats[c + r] || (mats[c + r] = M(c, r));
  const box = (w, h, d, mat, x, y, z, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(...P(x, y, z)); b.rotation.y = ry; b.receiveShadow = true; root.add(b); return b; };
  const flat = (pts, z, mat) => { const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); const me = new THREE.Mesh(g, mat); me.position.y = z; me.receiveShadow = true; root.add(me); return me; };

  // far ground, so the edge of the world is never seen
  flat([[-260, -260], [260, -260], [260, 260], [-260, 260]], -.03, M(night ? 0x596a68 : 0xffffff, 1, ground(THREE, 'grass')));
  const key = 'street' + (night ? 1 : 0);   // built once for day and once for night, then moved from scene to scene
  if (!tex[key]) { tex[key] = new THREE.Group(); buildStreet(THREE, tex[key], S, night); }
  root.add(tex[key]);
  if (night) root.add(new THREE.HemisphereLight(0x5a6a9a, 0x1a2030, .35));   // a little moonlight on the street

  // the mountain band: a big open ring, painted, drawn behind everything and kept centered on the camera
  const R = 380, top = R * Math.tan(17 * Math.PI / 180), bot = R * Math.tan(-1 * Math.PI / 180);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R, R, top - bot, 160, 1, true), new THREE.MeshBasicMaterial({ ...skyTex(THREE, night), transparent: true, side: THREE.BackSide, depthWrite: false, fog: false }));
  // the sky: deeper blue overhead, paler at the horizon (night: dark navy, a little lighter low down)
  const dome = new THREE.SphereGeometry(400, 32, 16), cols = [], top_ = new THREE.Color(night ? 0x070b1c : 0x3f7fd0), hor = new THREE.Color(night ? 0x24304f : 0xa9c6e6), pv = dome.attributes.position;
  for (let i = 0; i < pv.count; i++) { const y = pv.getY(i) / 400, k = Math.pow(Math.max(0, y), .55); const c = hor.clone().lerp(top_, k); cols.push(c.r, c.g, c.b); }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const sky = new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false })); sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky);
  band.renderOrder = -1; band.userData.off = (top + bot) / 2; band.frustumCulled = false; scene.add(band);
  return { root, band, update(cam) { band.position.set(cam.position.x, cam.position.y + band.userData.off, cam.position.z); sky.position.copy(cam.position); } };
}
