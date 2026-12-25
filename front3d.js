// The front of the house up close: round river stone under the front bedroom window, and the panels of the garage door.
// One mesh each, colors in the mesh, no pictures to load.
const srgb = (THREE, hex, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
function build(THREE, fn, rough) {
  const pos = [], nor = [], col = [];
  const tri = (a, b, c, ca, cb = ca, cc = ca, na, nb, nc) => {
    if (!na) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; na = nb = nc = n.map(q => q / l); }
    pos.push(...a, ...b, ...c); nor.push(...na, ...nb, ...nc); col.push(...ca, ...cb, ...cc);
  };
  const quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };   // counter-clockwise seen from outside
  const box = (x0, x1, y0, y1, z0, z1, k, back = true) => {
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], k); if (back) quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], k);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], k); quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], k);
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], k); quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], k); };
  fn({ tri, quad, box });
  const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0 }));
  m.castShadow = m.receiveShadow = true; m.userData.own = true; return m;                                   // stays itself when the house is welded together
}

// w along the wall, h up, d out from the wall; +z faces the street
export function stoneBase(THREE, w, h, d) {
  let s = 41; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const gray = [0xaaa59c, 0xbab4a8, 0x9e9b96, 0xbfb7a6, 0xafa598, 0x959391], odd = [0xb39070, 0xb98f69, 0x9d857b, 0xa58e83, 0x666c70, 0x73787a, 0x9d857b], cap = .034, H = h - cap, S = .93;
  return build(THREE, ({ tri, box }) => {
    const mortar = srgb(THREE, 0x9a958c), white = srgb(THREE, 0xeeebe2), z = d / 2 - .03;
    box(-w / 2 + .03, w / 2 - .03, 0, H, -d / 2, z, mortar, false);
    box(-w / 2 - .018, w / 2 + .018, H, h, -d / 2, d / 2 + .022, white, false);                          // the white board on top
    // each face: scatter stones, let them push apart, then round each one off inside its own patch
    const face = (W, n, put) => {
      const P = []; for (let i = 0; i < n * 40 && P.length < n; i++) { const q = { x: R() * W, y: R() * H, k: .72 + R() * .62 }; let best = 9; for (const p of P) best = Math.min(best, Math.hypot(p.x - q.x, p.y - q.y) / (p.k + q.k)); if (best > .062 - i * .0000006 * 40) P.push(q); }
      for (let it = 0; it < 60; it++) for (const p of P) { let fx = 0, fy = 0; for (const q of P) if (q !== p) { const dx = p.x - q.x, dy = p.y - q.y, l = Math.hypot(dx, dy) || .001, f = Math.max(0, .098 * (p.k + q.k) - l); fx += dx / l * f; fy += dy / l * f; }
        const r = .075 * p.k; fx += Math.max(0, r - p.x) - Math.max(0, p.x - W + r); fy += Math.max(0, r - p.y) - Math.max(0, p.y - H + r); p.x += fx * .3; p.y += fy * .3; }
      for (const p of P) {
        const N = 11, rad = [], c0 = srgb(THREE, R() < .27 ? odd[Math.floor(R() * odd.length)] : gray[Math.floor(R() * gray.length)], .9 + R() * .25), off = R() * 6;
        for (let i = 0; i < N; i++) { const t = off + i / N * 2 * Math.PI, cx = Math.cos(t), cy = Math.sin(t); let r = .14 * p.k;
          for (const q of P) if (q !== p) { const dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy), c = (dx * cx + dy * cy) / l; if (c > .05) r = Math.min(r, l * p.k / (p.k + q.k) / c); }
          if (cx > .01) r = Math.min(r, (W - p.x) / cx); if (cx < -.01) r = Math.min(r, -p.x / cx); if (cy > .01) r = Math.min(r, (H - p.y) / cy); if (cy < -.01) r = Math.min(r, -p.y / cy);
          rad.push([cx, cy, r]); }
        const mean = rad.reduce((a, q) => a + q[2], 0) / N, sm = rad.map((q, i) => { const a = rad[(i + N - 1) % N][2], b = rad[(i + 1) % N][2]; return Math.max(.018, Math.min(q[2], (a + b + q[2]) / 3, mean * 1.3) - .007); });
        const dome = .024 + .02 * R() + mean * .12, rings = [[1, 0], [.86, .62], [.5, .93], [0, 1]].map(([f, e]) => sm.map((r, i) => [p.x + rad[i][0] * r * f, p.y + rad[i][1] * r * f, dome * e, rad[i][0] * f, rad[i][1] * f, e]));
        const nm = v => { const n = put.dir(v[3] * 1.0, v[4], .25 + v[5] * .9), l = Math.hypot(...n); return n.map(q => q / l); }, at = v => put.at(v[0], v[1], v[2]), shade = v => { const k = v[2] < .001 ? .5 : .94 + v[4] * .08; return c0.map(q => q * k); };
        for (let r = 0; r < 3; r++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = rings[r][i], b = rings[r][j], c = rings[r + 1][j], e = rings[r + 1][i];
          tri(at(a), at(b), at(c), shade(a), shade(b), shade(c), nm(a), nm(b), nm(c)); if (r < 2) tri(at(a), at(c), at(e), shade(a), shade(c), shade(e), nm(a), nm(c), nm(e)); }
      } };
    face(w - .02, 58, { at: (x, y, o) => [x - w / 2 + .01, y, z - .002 + o], dir: (a, b, c) => [a, b, c] });
    face(d - .02, 9, { at: (x, y, o) => [w / 2 - .032 + o, y, d / 2 - .01 - x], dir: (a, b, c) => [c, b, -a] });
    face(d - .02, 9, { at: (x, y, o) => [-w / 2 + .032 - o, y, -d / 2 + .01 + x], dir: (a, b, c) => [-c, b, a] });
  }, .9);
}

// L wide from the hinge end, h tall: four rows of eight pressed panels, seams between the rows, a dark seal at the bottom. +z faces the driveway
export function garageDoor(THREE, L, h) {
  return build(THREE, ({ quad, box }) => {
    const T = .02, base = srgb(THREE, 0xe4dccb), k = f => base.map(q => q * f), x0 = .01, x1 = L - .01, y0 = .022, y1 = h - .003, rows = 4, cols = 8, rh = (y1 - y0) / rows, cw = (x1 - x0) / cols, g = .011;
    box(x0, x1, y0, y1, -T, T - .017, base);                                                                // the door itself, flat on the garage side
    box(x0, x1, .001, y0 + .004, -.012, T - .006, srgb(THREE, 0x2b2927), false);                         // rubber seal
    // a ring of four sloped or flat faces between two rectangles
    const ring = (o, zo, i, zi, up, dn, sd) => { const [a, b, c, d] = o, [e, f, p, q] = i;
      quad([a, b, zo], [c, b, zo], [p, f, zi], [e, f, zi], dn); quad([c, d, zo], [a, d, zo], [e, q, zi], [p, q, zi], up); quad([c, b, zo], [c, d, zo], [p, q, zi], [p, f, zi], sd); quad([a, d, zo], [a, b, zo], [e, f, zi], [e, q, zi], sd); };
    for (let r = 0; r < rows; r++) { const b = y0 + r * rh, t = b + rh;
      quad([x0, b, T - .012], [x1, b, T - .012], [x1, b + g, T], [x0, b + g, T], k(.6)); quad([x1, t, T - .012], [x0, t, T - .012], [x0, t - g, T], [x1, t - g, T], k(.72));   // seams
      quad([x1, b + g, T], [x1, b + g, T - .012], [x1, t - g, T - .012], [x1, t - g, T], base); quad([x0, b + g, T - .012], [x0, b + g, T], [x0, t - g, T], [x0, t - g, T - .012], base);
      for (let c = 0; c < cols; c++) { const l = x0 + c * cw, o = [l, b + g, l + cw, t - g], a = [l + .06, b + .105, l + cw - .06, t - .105], n = (q, e) => [q[0] + e, q[1] + e, q[2] - e, q[3] - e], a1 = n(a, .012), a2 = n(a, .02), a3 = n(a, .045);
        ring(o, T, a, T, base, base, base); ring(a, T, a1, T - .009, k(.66), k(1.04), k(.82)); ring(a1, T - .009, a2, T - .009, k(.8), k(.8), k(.8)); ring(a2, T - .009, a3, T - .001, k(1.05), k(.76), k(.9));
        quad([a3[0], a3[1], T - .001], [a3[2], a3[1], T - .001], [a3[2], a3[3], T - .001], [a3[0], a3[3], T - .001], base); } }
  }, .55);
}
