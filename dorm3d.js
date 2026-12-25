// His dorm room at night, spring of his first year: a small single room, painted block walls, a desk with the lamp on,
// the laptop, a notebook of calculus, a mini fridge of plain silver cans, his bed, and a ground-floor window onto the street
// where her navy Jeep pulls up. Nothing in it names a school, a building or a room. No readable text but her name on his phone.
// buildDorm(THREE, scene, H, car) fills the stage and sets H.dorm (the moving parts) and H.objs (what can be tapped).
const std = (THREE, c, r = .7, m = 0, e = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...e });
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function bx(THREE, p, w, h, d, mat, x, y, z, cast = true) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; p.add(m); return m; }
function cyl(THREE, p, rt, rb, h, mat, x, y, z, seg = 16) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; }
// a small RGBA texture painted by a function of (x, y) -> [r, g, b]
function tex(THREE, W, Hh, fn, rep) { const d = new Uint8Array(W * Hh * 4); for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const c = fn(x, y), o = (y * W + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, W, Hh); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
// a page we draw on while he studies: rows of pencil, erasing, a cross-out
export function Paper(THREE, W = 96, Hh = 128) {
  const d = new Uint8Array(W * Hh * 4), t = new THREE.DataTexture(d, W, Hh); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter;
  const set = (x, y, c, a = 1) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= Hh) return; const o = ((Hh - 1 - y) * W + x) * 4; for (let k = 0; k < 3; k++) d[o + k] = d[o + k] * (1 - a) + c[k] * a; };
  const blank = (y0 = 0, y1 = Hh) => { for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) { const line = y > 14 && (y - 14) % 8 === 0, mar = x === 13, n = (rnd() - .5) * 6; const c = mar ? [214, 150, 150] : line ? [176, 196, 222] : [242 + n, 238 + n, 226 + n]; const o = ((Hh - 1 - y) * W + x) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } t.needsUpdate = true; };
  const ink = [58, 60, 66];
  const dot = (x, y, a = .85) => { set(x, y, ink, a); set(x + 1, y, ink, a * .5); set(x, y + 1, ink, a * .35); };
  // one row of handwriting from x0 to x1 on rule r: words of little loops, a pencil's grey
  const row = (r, x0, x1, s = r * 7.3) => { const base = 14 + r * 8 - 2; let x = x0; while (x < x1) { const w = 4 + (rnd() * 9 | 0); for (let i = 0; i < w && x < x1; i++, x += .5) { const yy = base - 2 + Math.sin(x * 1.7 + s) * 1.6 + Math.sin(x * .6 + s * 2) * .6; dot(x, yy); if (rnd() < .12) dot(x, yy - 2.5, .6); } x += 2.5 + rnd() * 2; } t.needsUpdate = true; };
  const line = (x0, y0, x1, y1, a = .9, wdt = 1) => { const n = Math.hypot(x1 - x0, y1 - y0) * 2; for (let i = 0; i <= n; i++) { const k = i / n, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k + Math.sin(k * 9) * .5; for (let q = 0; q < wdt; q++) dot(x + q * .6, y, a); } t.needsUpdate = true; };
  // a small sketch of a curve closing in on a point (the limit he is stuck on)
  const graph = (r) => { const y0 = 14 + r * 8 + 14, x0 = 22; line(x0, y0, x0 + 40, y0, .7); line(x0 + 4, y0 + 2, x0 + 4, y0 - 20, .7); for (let i = 0; i < 34; i++) { const x = x0 + 5 + i, y = y0 - 3 - 14 / (1 + Math.exp(-(i - 17) * .25)); dot(x, y, .8); }
    for (let k = 0; k < 4; k++) dot(x0 + 22, y0 - 11 + k * 3, .5); t.needsUpdate = true; };
  // erase rules a..b: back to paper, with a grey smudge left behind
  const erase = (a, b) => { for (let y = 14 + a * 8 - 7; y < 14 + b * 8 + 1; y++) for (let x = 15; x < W - 2; x++) { const o = ((Hh - 1 - y) * W + x) * 4, line = (y - 14) % 8 === 0; const c = line ? [180, 196, 218] : [228 + rnd() * 8, 224 + rnd() * 8, 214 + rnd() * 6]; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; } t.needsUpdate = true; };
  const copyFrom = (P) => { d.set(P.data); t.needsUpdate = true; };
  blank(); return { tex: t, data: d, W, H: Hh, row, graph, erase, line, blank, copyFrom };
}
// the laptop screen: an editor with lines of code in muted colours, one line marked red
function editorTex(THREE, err) {
  const W = 160, Hh = 100, rows = []; for (let r = 0; r < 15; r++) rows.push({ ind: [0, 1, 1, 2, 2, 2, 1, 3, 2, 1, 0, 1, 2, 2, 1][r] * 6, len: 14 + (rnd() * 50 | 0), col: [[150, 180, 230], [200, 200, 205], [160, 200, 150], [220, 170, 120], [200, 200, 205]][r % 5] });
  return tex(THREE, W, Hh, (x, y) => { const yy = Hh - 1 - y; if (yy < 7) return [44, 46, 56]; if (x < 14) { const r = Math.floor((yy - 9) / 6); if (err && r === 9 && x > 3 && x < 8 && (yy - 9) % 6 < 3) return [230, 80, 70]; return (yy - 9) % 6 < 2 && x > 6 && x < 11 ? [90, 94, 104] : [30, 32, 40]; }
    if (yy > 92) return err ? (x < 100 ? [120, 40, 40] : [40, 42, 52]) : [40, 42, 52];
    const r = Math.floor((yy - 9) / 6), inRow = (yy - 9) % 6; if (r < 0 || r >= rows.length) return [24, 26, 32]; const R = rows[r];
    if (err && r === 9) { if (inRow === 4 && x > 18 + R.ind && x < 18 + R.ind + R.len && (x % 4 < 2)) return [240, 90, 80]; if (inRow < 4) return x > 18 + R.ind && x < 18 + R.ind + R.len && inRow < 2 && (x % 7 !== 0) ? [235, 205, 200] : [70, 30, 32]; }
    if (inRow < 2 && x > 18 + R.ind && x < 18 + R.ind + R.len && (x * 13 + r * 7) % 9 !== 0) return R.col; return [24, 26, 32]; });
}
// his phone's screen: her name over an incoming call, or a message from her. A 5 by 7 pixel hand for just these letters.
const GLYPH = { M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], a: ['00000', '00000', '01110', '00001', '01111', '10001', '01111'], d: ['00001', '00001', '01101', '10011', '10001', '10001', '01111'], i: ['00100', '00000', '01100', '00100', '00100', '00100', '01110'], s: ['00000', '00000', '01111', '10000', '01110', '00001', '11110'], o: ['00000', '00000', '01110', '10001', '10001', '10001', '01110'], n: ['00000', '00000', '10110', '11001', '10001', '10001', '10001'] };
export function phoneTex(THREE, mode) {
  const W = 128, Hh = 272, px = new Set(), word = 'Madison', sc = mode === 'call' ? 3 : 2, sp = mode === 'call' ? 5 : 6, x0 = (W - (word.length * sp - 1) * sc) / 2 | 0, y0 = mode === 'call' ? 96 : 40;
  [...word].forEach((ch, i) => GLYPH[ch].forEach((rowS, r) => [...rowS].forEach((b, c) => { if (b === '1') for (let a = 0; a < sc; a++) for (let e = 0; e < sc; e++) px.add((x0 + (i * sp + c) * sc + a) + ',' + (y0 + r * sc + e)); })));
  return tex(THREE, W, Hh, (x, y) => { const yy = Hh - 1 - y; if (mode === 'off') return [6, 7, 10];
    const bg = [16 + yy * .05, 19 + yy * .05, 30 + yy * .07]; if (px.has(x + ',' + yy)) return [236, 238, 242];
    if (mode === 'call') { const av = Math.hypot(x - 64, yy - 58); if (av < 20) return av < 18 ? [104, 108, 122] : bg; const g = Math.hypot(x - 94, yy - 226), r = Math.hypot(x - 34, yy - 226); if (g < 15) return [60, 170, 90]; if (r < 15) return [200, 64, 58]; return bg; }
    if (yy > 70 && yy < 104 && x > 12 && x < 108) { const corner = (x < 20 || x > 100) && (yy < 78 || yy > 96); if (!corner) return yy > 82 && yy < 92 && x > 22 && x < 84 && (x % 8 > 1) ? [226, 226, 232] : [66, 70, 82]; } return bg; });
}
export function buildDorm(THREE, scene, H, car) {
  const D = H.dorm = {}; H.objs = H.objs || {};
  for (const o of [...scene.children]) if (o.isMesh || o.isHemisphereLight) scene.remove(o);   // the stage's plain floor and light: this room has its own
  scene.fog = null; scene.background = new THREE.Color(0x0a0d16);
  const room = new THREE.Group(); scene.add(room);
  const X0 = -1.6, X1 = 1.6, Z0 = -1.75, Z1 = 2.0, TOP = 2.5, W = X1 - X0, Dp = Z1 - Z0;
  // painted block walls: off-white, a mortar line every 20 cm, the joints staggered
  const blockT = tex(THREE, 64, 32, (x, y) => { const joint = y % 16 === 0 || (y < 16 ? x % 64 === 0 : (x + 32) % 64 === 0), n = (rnd() - .5) * 7; return joint ? [192 + n, 184 + n, 170 + n] : [226 + n, 218 + n, 202 + n]; }, [1, 1]);
  const wallM = (w, h) => { const t = blockT.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / .4, h / .4); t.needsUpdate = true; return std(THREE, 0xffffff, .92, 0, { map: t }); };
  const floorT = tex(THREE, 64, 64, (x, y) => { const tile = x % 32 === 0 || y % 32 === 0, fleck = rnd() < .08, n = (rnd() - .5) * 8; return tile ? [150, 146, 138] : fleck ? [120 + n, 116 + n, 110] : [178 + n, 172 + n, 160 + n]; }, [W / .6, Dp / .6]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, Dp), std(THREE, 0xffffff, .55, 0, { map: floorT })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (Z0 + Z1) / 2); floor.receiveShadow = true; room.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, Dp), std(THREE, 0xe6e4de, .95)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, TOP, (Z0 + Z1) / 2); room.add(ceil);
  bx(THREE, room, .6, .03, .6, std(THREE, 0xf0efe9, .5), 0, TOP - .015, .2, false);   // the ceiling light, off
  cyl(THREE, room, .05, .05, .025, std(THREE, 0xf2f2f0, .6), .9, TOP - .012, 1.4);   // smoke detector
  const side = (x, z, w, h, d) => bx(THREE, room, w, h, d, wallM(Math.max(w, d), h), x, h / 2, z, false);
  side(X0 - .06, (Z0 + Z1) / 2, .12, TOP, Dp); side(X1 + .06, (Z0 + Z1) / 2, .12, TOP, Dp);
  side((X0 - .85) / 2, Z1 + .06, -.85 - X0, TOP, .12); side((.15 + X1) / 2, Z1 + .06, X1 - .15, TOP, .12); bx(THREE, room, 1.0, TOP - 2.15, .12, wallM(1, .4), -.35, (2.15 + TOP) / 2, Z1 + .06, false);   // the front wall, open for the door
  { const hz = Z1 + .12, HD = 1.7, hl = new THREE.Group(); room.add(hl); D.hallG = hl;   // the hall outside: runs left and right, carpet, the wall across with other rooms' doors, ceiling lights
    const cf = new THREE.Mesh(new THREE.PlaneGeometry(7, HD), std(THREE, 0xd2ccc4, .95, 0, { map: tex(THREE, 32, 32, (x, y) => { const n = (rnd() - .5) * 14; return (x + y) % 8 < 1 ? [112 + n, 104 + n, 100 + n] : [132 + n, 124 + n, 118 + n]; }, [14, 3]) })); cf.rotation.x = -Math.PI / 2; cf.position.set(-.35, .002, hz + HD / 2); cf.receiveShadow = true; hl.add(cf);
    const hc = new THREE.Mesh(new THREE.PlaneGeometry(7, HD), std(THREE, 0xdedad0, .9)); hc.rotation.x = Math.PI / 2; hc.position.set(-.35, 2.45, hz + HD / 2); hl.add(hc);
    bx(THREE, hl, 7, 2.45, .1, wallM(7, 2.45), -.35, 1.225, hz + HD + .05, false);   // the wall across
    for (const x of [-3.85, 3.15]) bx(THREE, hl, .1, 2.45, HD, std(THREE, 0x2a2a2e, .9), x, 1.225, hz + HD / 2, false);
    for (const [dx, c] of [[-.25, 0x7a5c40], [-2.6, 0x7a5c40], [2.1, 0x7a5c40]]) { const fr = std(THREE, 0xd8d5cd, .6); bx(THREE, hl, .06, 2.12, .06, fr, dx - .48, 1.06, hz + HD - .02, false); bx(THREE, hl, .06, 2.12, .06, fr, dx + .48, 1.06, hz + HD - .02, false); bx(THREE, hl, 1.02, .06, .06, fr, dx, 2.15, hz + HD - .02, false);
      bx(THREE, hl, .9, 2.08, .04, std(THREE, c, .55), dx, 1.04, hz + HD - .03, false); bx(THREE, hl, .12, .02, .02, std(THREE, 0xb0b3b6, .35, .7), dx + .35, 1.02, hz + HD - .06, false); bx(THREE, hl, .22, .3, .01, std(THREE, 0xf2efe6, .9), dx, 1.55, hz + HD - .055, false);   // a blank card on each door
      const g = new THREE.Mesh(new THREE.PlaneGeometry(.86, .012), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); g.position.set(dx, .006, hz + HD - .06); g.rotation.y = Math.PI; hl.add(g); }
    bx(THREE, hl, .7, .5, .015, std(THREE, 0xb08a5a, .95), 1.0, 1.55, hz + HD - .01, false); for (let i = 0; i < 5; i++) { const n = bx(THREE, hl, .12, .16, .003, std(THREE, [0xf2f0ea, 0xf3ecc0, 0xe8f0f4][i % 3], .9), .75 + i * .12, 1.52 + (i % 2) * .08, hz + HD - .019, false); n.rotation.z = (rnd() - .5) * .2; }   // a corkboard of blank flyers
    for (const x of [-1.9, 1.2]) { const fx = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ color: 0xfff4e2 })); fx.rotation.x = Math.PI / 2; fx.position.set(x, 2.44, hz + HD / 2); hl.add(fx); }
  }
  // the back wall with the window (ground floor, onto the street)
  const WX0 = .5, WX1 = 1.45, WY0 = 1.0, WY1 = 1.95, bz = Z0 - .06;
  bx(THREE, room, WX0 - X0, TOP, .12, wallM(WX0 - X0, TOP), (X0 + WX0) / 2, TOP / 2, bz, false); bx(THREE, room, X1 - WX1, TOP, .12, wallM(X1 - WX1, TOP), (WX1 + X1) / 2, TOP / 2, bz, false);
  bx(THREE, room, WX1 - WX0, WY0, .12, wallM(1, WY0), (WX0 + WX1) / 2, WY0 / 2, bz, false); bx(THREE, room, WX1 - WX0, TOP - WY1, .12, wallM(1, .5), (WX0 + WX1) / 2, (WY1 + TOP) / 2, bz, false);
  { const al = std(THREE, 0xa9adb3, .45, .5); for (const [w, h, x, y] of [[WX1 - WX0, .045, (WX0 + WX1) / 2, WY0 + .02], [WX1 - WX0, .045, (WX0 + WX1) / 2, WY1 - .02], [.045, WY1 - WY0, WX0 + .02, (WY0 + WY1) / 2], [.045, WY1 - WY0, WX1 - .02, (WY0 + WY1) / 2], [.03, WY1 - WY0, (WX0 + WX1) / 2, (WY0 + WY1) / 2]]) bx(THREE, room, w, h, .07, al, x, y, bz, false);
    bx(THREE, room, WX1 - WX0 + .1, .03, .16, std(THREE, 0xd9d6cf, .6), (WX0 + WX1) / 2, WY0 - .01, Z0 + .02);   // sill
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(WX1 - WX0, WY1 - WY0), new THREE.MeshStandardMaterial({ color: 0x9fb0c8, roughness: .05, metalness: .3, transparent: true, opacity: .12, depthWrite: false })); glass.position.set((WX0 + WX1) / 2, (WY0 + WY1) / 2, bz); room.add(glass);
    const bl = new THREE.Group(); bl.position.set((WX0 + WX1) / 2, WY1 - .05, Z0 - .01); room.add(bl); for (let i = 0; i < 7; i++) bx(THREE, bl, WX1 - WX0 - .04, .006, .04, std(THREE, 0xe8e6df, .5), 0, -i * .012, 0, false);   // blinds pulled up
    const cord = cyl(THREE, bl, .002, .002, .5, std(THREE, 0xdedbd2, .7), .4, -.3, .01, 4); cord.castShadow = false;
    const heat = bx(THREE, room, WX1 - WX0 + .2, .42, .14, std(THREE, 0xd8d5cd, .55), (WX0 + WX1) / 2, .26, Z0 + .07); for (let i = 0; i < 16; i++) bx(THREE, room, .012, .2, .005, std(THREE, 0x8a8a86, .6), WX0 - .05 + i * .068, .34, Z0 + .142, false); D.window = heat; }
  // baseboard
  for (const [w, d, x, z] of [[W, .015, 0, Z1 - .008], [.015, Dp, X0 + .008, (Z0 + Z1) / 2], [.015, Dp, X1 - .008, (Z0 + Z1) / 2]]) bx(THREE, room, w, .08, d, std(THREE, 0x4a4844, .7), x, .04, z, false);
  // ----- the desk against the back wall, a shelf above it, the clock -----
  const wood = std(THREE, 0x8a6a48, .6), woodD = std(THREE, 0x6f5236, .65), DX = -.35, DZ = -1.45, DT = .74;
  const desk = new THREE.Group(); room.add(desk);
  bx(THREE, desk, 1.4, .035, .6, wood, DX, DT - .018, DZ); bx(THREE, desk, .03, DT - .035, .58, woodD, DX - .685, (DT - .035) / 2, DZ); bx(THREE, desk, .42, DT - .035, .58, woodD, DX + .49, (DT - .035) / 2, DZ);
  for (let i = 0; i < 3; i++) { bx(THREE, desk, .39, .2, .015, wood, DX + .49, .13 + i * .22, DZ + .295); bx(THREE, desk, .1, .012, .02, std(THREE, 0x9a9ca0, .4, .6), DX + .49, .2 + i * .22, DZ + .31, false); }
  bx(THREE, desk, 1.36, .3, .015, woodD, DX - .02, DT - .2, DZ - .28);   // modesty panel
  bx(THREE, room, 1.0, .025, .26, wood, DX - .1, 1.38, Z0 + .13);   // the shelf above
  for (const x of [DX - .58, DX + .38]) bx(THREE, room, .02, .12, .2, woodD, x, 1.31, Z0 + .11);
  { let x = DX - .55; const cols = [0x3c5a7a, 0x7a3c3c, 0x3f6a4a, 0x5a4a7a, 0xb08a3a, 0x4a4a4a, 0x8a5a3a, 0x2f4f6f]; D.books = new THREE.Group(); room.add(D.books);
    for (let i = 0; i < 9; i++) { const h = .19 + rnd() * .07, w = .025 + rnd() * .025; const b = bx(THREE, D.books, w, h, .17 + rnd() * .04, std(THREE, cols[i % cols.length], .75), x + w / 2, 1.3925 + h / 2, Z0 + .12); if (i === 7) b.rotation.z = .25; x += w + .004; } }   // plain spines, no titles
  { const ck = new THREE.Group(); ck.position.set(DX + .55, 1.82, Z0 + .02); room.add(ck); D.clockObj = ck;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.13, .012, 8, 32), std(THREE, 0x2a2a2c, .5)); ck.add(rim);
    const face = new THREE.Mesh(new THREE.CircleGeometry(.13, 32), std(THREE, 0xf4f2ec, .7)); face.position.z = -.002; ck.add(face);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, m = new THREE.Mesh(new THREE.BoxGeometry(i % 3 ? .006 : .01, i % 3 ? .014 : .022, .002), std(THREE, 0x222, .6)); m.position.set(Math.sin(a) * .112, Math.cos(a) * .112, .002); m.rotation.z = -a; ck.add(m); }
    const hand = (len, wd, c) => { const p = new THREE.Group(); p.position.z = .004; ck.add(p); const m = new THREE.Mesh(new THREE.BoxGeometry(wd, len, .002), std(THREE, c, .5)); m.position.y = len / 2 - .012; p.add(m); return p; };
    D.hr = hand(.07, .009, 0x1e1e20); D.mn = hand(.1, .006, 0x1e1e20); D.sec = hand(.11, .002, 0xb03028); D.sec.position.z = .006; }
  D.time = 21 * 60 + 38;   // 9:38 at night
  D.setClock = m => { D.time = m; D.hr.rotation.z = -((m / 60) % 12) / 12 * Math.PI * 2; D.mn.rotation.z = -(m % 60) / 60 * Math.PI * 2; }; D.setClock(D.time);
  // corkboard with blank cards and sticky notes on the wall
  { const cb = bx(THREE, room, .5, .36, .015, std(THREE, 0xb08a5a, .95), DX - .45, 1.72, Z0 + .008, false); const cols = [0xf3ecc0, 0xf2f0ea, 0xe8f0f4, 0xf5d7a8];
    for (let i = 0; i < 5; i++) { const n = bx(THREE, room, .08 + rnd() * .05, .06 + rnd() * .05, .002, std(THREE, cols[i % 4], .9), DX - .62 + i * .085, 1.68 + (rnd() - .5) * .14, Z0 + .018, false); n.rotation.z = (rnd() - .5) * .25; cyl(THREE, room, .005, .005, .006, std(THREE, [0xc03030, 0x3050c0, 0x30a050][i % 3], .5), n.position.x, n.position.y + .03, Z0 + .022, 6).rotation.x = Math.PI / 2; }
    for (let i = 0; i < 3; i++) { const s = bx(THREE, room, .075, .075, .002, std(THREE, 0xf6e27a, .9), DX + .12 + i * .1, 1.08 + (i % 2) * .06, Z0 + .004, false); s.rotation.z = (rnd() - .5) * .15; } }
  // ----- on the desk -----
  // the laptop, open, its screen an editor
  { const lap = new THREE.Group(); lap.position.set(DX + .25, DT, DZ - .05); lap.rotation.y = -.16; room.add(lap);   // forward of the wall so the open lid clears it
    H.objs.laptop = lap;
    const al = std(THREE, 0x9ea2a8, .35, .6); bx(THREE, lap, .34, .014, .235, al, 0, .007, 0); const kb = bx(THREE, lap, .3, .002, .11, std(THREE, 0x2a2c30, .7), 0, .015, -.02, false); const tp = bx(THREE, lap, .1, .002, .065, std(THREE, 0x8a8e94, .4, .4), 0, .015, .075, false);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++) bx(THREE, lap, .019, .003, .017, std(THREE, 0x3a3c42, .6), -.132 + c * .022, .017, -.07 + r * .022, false);
    const lid = new THREE.Group(); lid.position.set(0, .014, -.115); lid.rotation.x = -.32; lap.add(lid); bx(THREE, lid, .34, .225, .008, al, 0, .112, -.004);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(.31, .19), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: editorTex(THREE, false), emissiveIntensity: .55 })); scr.position.set(0, .118, .0035); scr.userData.noGlow = true; lid.add(scr);
    D.screen = scr; D.screenErr = editorTex(THREE, true); D.screenOk = scr.material.emissiveMap;
    D.screenLight = new THREE.PointLight(0x9fb8ff, .5, 2.4, 1.6); D.screenLight.position.set(DX + .2, DT + .3, DZ + .02); scene.add(D.screenLight);
    const ch = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(DX + .36, DT + .006, DZ - .2), new THREE.Vector3(DX + .42, DT + .004, DZ - .24), new THREE.Vector3(DX + .4, DT + .004, DZ - .27), new THREE.Vector3(DX + .38, DT - .05, DZ - .3)]), 20, .003, 5), std(THREE, 0xe8e8e8, .6)); room.add(ch); }
  // the notebook, open, to his left; a pencil; the calc textbook under it
  { const nb = new THREE.Group(); nb.position.set(DX - .1, DT, DZ + .15); nb.rotation.y = .06; room.add(nb); H.objs.notebook = nb;
    const tb = bx(THREE, nb, .26, .03, .32, std(THREE, 0x2f4a66, .7), .03, .015, -.05); tb.rotation.y = -.2;   // a closed textbook under it, plain cover
    const cover = bx(THREE, nb, .44, .004, .29, std(THREE, 0x2d2d33, .8), 0, .032, 0);
    D.pageL = Paper(THREE); D.pageR = Paper(THREE);
    for (let i = 0; i < 6; i++) D.pageL.row(i, 16, 70 + rnd() * 20);   // the left page already full from earlier
    D.pageL.graph(7); D.pageL.tex.needsUpdate = true;
    const pm = P => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, map: P.tex });
    const L = new THREE.Mesh(new THREE.PlaneGeometry(.205, .275), pm(D.pageL)); L.rotation.x = -Math.PI / 2; L.position.set(-.106, .0355, 0); L.receiveShadow = true; nb.add(L);
    const R = new THREE.Mesh(new THREE.PlaneGeometry(.205, .275), pm(D.pageR)); R.rotation.x = -Math.PI / 2; R.position.set(.106, .0355, 0); R.receiveShadow = true; nb.add(R); D.pageRMesh = R;
    for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.TorusGeometry(.007, .0012, 4, 10), std(THREE, 0x9a9da2, .4, .7)); s.position.set(0, .038, -.125 + i * .019); s.rotation.y = Math.PI / 2; nb.add(s); }   // the spiral
    const flip = new THREE.Group(); flip.position.set(0, .037, 0); nb.add(flip); const fp = new THREE.Mesh(new THREE.PlaneGeometry(.205, .275), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, side: THREE.DoubleSide, map: Paper(THREE).tex })); fp.rotation.x = -Math.PI / 2; fp.position.x = .103; flip.add(fp); flip.visible = false; D.flip = flip; D.flipMesh = fp;
    // the pencil: yellow body, wood tip, a pink eraser
    const pen = new THREE.Group(); nb.add(pen); D.pencil = pen; D.nb = nb;
    const body = cyl(THREE, pen, .0035, .0035, .15, std(THREE, 0xe0b23a, .6), 0, 0, 0, 6); body.rotation.z = Math.PI / 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.0035, .018, 6), std(THREE, 0xd9b48a, .8)); tip.rotation.z = -Math.PI / 2; tip.position.x = .084; pen.add(tip);
    const er = cyl(THREE, pen, .0036, .0036, .014, std(THREE, 0xe39a9a, .8), -.082, 0, 0, 8); er.rotation.z = Math.PI / 2; cyl(THREE, pen, .0038, .0038, .01, std(THREE, 0xb8b8b4, .4, .6), -.072, 0, 0, 8).rotation.z = Math.PI / 2;
    pen.position.set(.16, .042, .06); pen.rotation.set(0, .5, 0); D.penRest = { p: pen.position.clone(), r: pen.rotation.clone() }; }
  // calculator, mug of pens, eraser shavings, highlighter
  { const c = new THREE.Group(); c.position.set(DX + .6, DT, DZ + .22); c.rotation.y = -.3; room.add(c); bx(THREE, c, .085, .016, .17, std(THREE, 0x26282c, .6), 0, .008, 0); bx(THREE, c, .065, .002, .035, std(THREE, 0x8a9a84, .4), 0, .017, -.055, false);
    for (let r = 0; r < 6; r++) for (let k = 0; k < 4; k++) bx(THREE, c, .012, .003, .01, std(THREE, r === 0 ? 0x4a4a52 : 0x5a5c62, .5), -.024 + k * .016, .0175, -.02 + r * .016, false); D.calc = c; }
  { const mug = new THREE.Group(); mug.position.set(DX - .62, DT, DZ - .2); room.add(mug); cyl(THREE, mug, .04, .037, .1, std(THREE, 0x40566e, .5), 0, .05, 0, 20); const hd = new THREE.Mesh(new THREE.TorusGeometry(.025, .007, 6, 12, Math.PI), std(THREE, 0x40566e, .5)); hd.position.set(.042, .05, 0); hd.rotation.z = -Math.PI / 2; mug.add(hd);
    for (let i = 0; i < 5; i++) { const p = cyl(THREE, mug, .0035, .0035, .15, std(THREE, [0x2a2a6a, 0x1a1a1a, 0xc03a2a, 0xe0b23a, 0x2a6a3a][i], .5), (rnd() - .5) * .04, .12, (rnd() - .5) * .04, 6); p.rotation.set((rnd() - .5) * .3, 0, (rnd() - .5) * .3); } D.mug = mug; }
  for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.002 + rnd() * .002, 4, 3), std(THREE, 0xd8a8a8, .9)); s.position.set(DX - .2 + rnd() * .1, DT + .002, DZ + .22 + rnd() * .05); s.scale.y = .4; room.add(s); }   // eraser crumbs
  // the desk lamp: weighted base, two arms, a shade, warm bulb
  { const lp = new THREE.Group(); lp.position.set(DX + .62, DT, DZ - .2); room.add(lp); D.lampObj = lp; const blk = std(THREE, 0x202226, .45, .3);
    cyl(THREE, lp, .065, .07, .02, blk, 0, .01, 0, 20); // base -> elbow (-.084, .303) -> shade top (-.24, .46): each arm ends where the next part starts
    const a1 = cyl(THREE, lp, .007, .007, .3, blk, -.04, .16, .03, 8); a1.rotation.z = .3; const a2 = cyl(THREE, lp, .007, .007, .225, blk, -.162, .3815, .03, 8); a2.rotation.z = .785;
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(.011, 10, 8), blk); elbow.position.set(-.084, .303, .03); lp.add(elbow);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(.07, .1, 20, 1, true), std(THREE, 0x2a2c30, .5, .2, { side: THREE.DoubleSide })); shade.position.set(-.265, .4167, .03); shade.rotation.z = -.5236; lp.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff1d8, emissive: 0xffd9a0, emissiveIntensity: 1.6 })); bulb.position.set(-.275, .40, .03); bulb.userData.noGlow = true; lp.add(bulb); D.bulb = bulb;
    const L = new THREE.SpotLight(0xffd6a0, 3.2, 3.2, .95, .6, 1.6); L.position.set(DX + .62 - .29, DT + .39, DZ - .15); L.target.position.set(DX - .1, DT, DZ + .15); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -.0008; L.shadow.normalBias = .02; scene.add(L, L.target); D.lamp = L;
    const fill = new THREE.PointLight(0xffc890, .5, 6, 1.4); fill.position.set(DX + .1, 1.4, DZ + .5); scene.add(fill); D.fill = fill; D.lampOn = true; }
  // three empty cans by the laptop, plain silver; the fourth goes beside them
  const canM = std(THREE, 0xb9bdc3, .42, .3), canTop = std(THREE, 0xb6babe, .34, .35);
  const can = (p, x, y, z, tipped) => { const c = new THREE.Group(); c.position.set(x, y, z); p.add(c); cyl(THREE, c, .033, .033, .115, canM, 0, .0575, 0, 18); cyl(THREE, c, .028, .033, .008, canTop, 0, .119, 0, 18); bx(THREE, c, .012, .002, .018, canTop, 0, .124, .006, false); if (tipped) { c.rotation.z = Math.PI / 2; c.position.y += .033; } return c; };
  D.empties = new THREE.Group(); room.add(D.empties); can(D.empties, DX - .5, DT, DZ - .04); can(D.empties, DX - .57, DT, DZ + .04); can(D.empties, DX - .44, DT, DZ - .14);   // on his left, by the mug, out of the lamp's glare
  D.canSpot = new THREE.Vector3(DX - .48, DT, DZ + .12);
  // his phone, face up to the right of the laptop
  { const ph = new THREE.Group(); ph.position.set(DX + .27, DT, DZ + .2); ph.rotation.y = -.12; room.add(ph); H.objs.phone = ph;
    bx(THREE, ph, .072, .008, .15, std(THREE, 0x1d1f26, .35, .3), 0, .004, 0); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.066, .142), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: phoneTex(THREE, 'off'), emissiveIntensity: 0 })); sc.rotation.x = -Math.PI / 2; sc.position.y = .0085; sc.userData.noGlow = true; ph.add(sc);
    D.phone = ph; D.phoneScreen = sc; D.phoneTex = { off: sc.material.emissiveMap, call: phoneTex(THREE, 'call'), text: phoneTex(THREE, 'text') }; D.phoneLight = new THREE.PointLight(0xcfe0ff, 0, 1.2, 2); D.phoneLight.position.set(DX + .27, DT + .1, DZ + .2); scene.add(D.phoneLight);
    H.phone = sc; H.phoneLight = D.phoneLight; }
  // the chair at the desk, pushed back where he sits
  { const ch = new THREE.Group(); ch.position.set(DX - .05, 0, DZ + .8); room.add(ch); const blk = std(THREE, 0x2a2b30, .6), seat = std(THREE, 0x5a5e66, .9);
    cyl(THREE, ch, .025, .025, .32, std(THREE, 0x8a8d92, .35, .7), 0, .22, 0, 10); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, l = bx(THREE, ch, .3, .025, .035, blk, Math.cos(a) * .15, .05, Math.sin(a) * .15); l.rotation.y = -a; cyl(THREE, ch, .022, .022, .03, blk, Math.cos(a) * .29, .022, Math.sin(a) * .29, 8).rotation.x = Math.PI / 2; }
    bx(THREE, ch, .46, .07, .45, seat, 0, .43, 0); bx(THREE, ch, .44, .5, .06, seat, 0, .78, .24); }
  // a backpack slumped by the desk, a hoodie, a water bottle, a hamper, shoes by the door
  { const bp = new THREE.Group(); bp.position.set(DX + .82, 0, DZ + .55); bp.rotation.y = -.6; room.add(bp); D.backpack = bp; const bm = std(THREE, 0x2b3340, .9);
    const b = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), bm); b.scale.set(.16, .22, .1); b.position.y = .2; b.castShadow = true; bp.add(b); const pk = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), bm); pk.scale.set(.12, .1, .05); pk.position.set(0, .13, .08); bp.add(pk);
    const zp = bx(THREE, bp, .2, .006, .004, std(THREE, 0x15171c, .5), 0, .19, .125, false); zp.rotation.x = .2; const hd = new THREE.Mesh(new THREE.TorusGeometry(.04, .008, 6, 12, Math.PI), bm); hd.position.set(0, .41, -.01); bp.add(hd); }
  // ----- his bed along the left wall -----
  { const bd = new THREE.Group(); room.add(bd); D.bed = bd; const BX0 = X0, BX1 = X0 + 1.0, BZ0 = -.3, BZ1 = 1.75, frame = std(THREE, 0x7d5f40, .6);
    bx(THREE, bd, 1.0, .3, .05, frame, (BX0 + BX1) / 2, .4, BZ1 - .025); bx(THREE, bd, 1.0, .5, .05, frame, (BX0 + BX1) / 2, .5, BZ0 + .025); bx(THREE, bd, .04, .12, BZ1 - BZ0, frame, BX1 - .02, .3, (BZ0 + BZ1) / 2);
    bx(THREE, bd, .96, .18, BZ1 - BZ0 - .1, std(THREE, 0x3a4a5e, .9), (BX0 + BX1) / 2, .45, (BZ0 + BZ1) / 2);   // mattress in a dark fitted sheet
    // the blanket, rumpled, thrown back toward the foot
    { const g = new THREE.PlaneGeometry(.98, 1.3, 24, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), fold = Math.max(0, (y + .2) * 2.2); p.setZ(i, .03 + Math.abs(Math.sin(x * 7 + y * 3)) * .02 + Math.sin(y * 9 + x * 2) * .015 + (y > .2 ? Math.sin((y - .2) * 9) * .05 : 0) + (Math.abs(x) > .45 ? -(Math.abs(x) - .45) * 2.5 : 0)); }
      g.computeVertexNormals(); const bl = new THREE.Mesh(g, std(THREE, 0x6a7a8c, .95, 0, { side: THREE.DoubleSide })); bl.rotation.x = -Math.PI / 2; bl.position.set((BX0 + BX1) / 2, .54, BZ1 - .72); bl.castShadow = true; bl.receiveShadow = true; bd.add(bl); }
    const pil = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), std(THREE, 0xc9c4ba, .95)); pil.scale.set(.32, .06, .17); pil.position.set((BX0 + BX1) / 2, .6, BZ0 + .2); pil.castShadow = true; bd.add(pil);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6), std(THREE, 0x55575c, .95)); hood.scale.set(.22, .05, .16); hood.position.set(BX1 - .25, .58, .4); hood.rotation.y = .5; bd.add(hood);
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(.04, .045, .35, 8), std(THREE, 0x55575c, .95)); sl.position.set(BX1 - .12, .57, .2); sl.rotation.set(Math.PI / 2, 0, .9); bd.add(sl);
    bx(THREE, bd, .7, .16, .5, std(THREE, 0xc9ccd2, .5), (BX0 + BX1) / 2, .09, .9);   // storage bin under it
    D.bedSpot = new THREE.Vector3(BX0 + .6, .565, .22); }
  // ----- the mini fridge with the microwave on top, by the right wall -----
  { const f = new THREE.Group(); f.position.set(X1 - .26, 0, .15); room.add(f); H.objs.fridge = f; const wh = std(THREE, 0xe9e9e6, .45), FW = .48, FH = .84, FD = .5;
    bx(THREE, f, FD, FH, .02, wh, 0, FH / 2, -FW / 2 + .01); bx(THREE, f, FD, FH, .02, wh, 0, FH / 2, FW / 2 - .01); bx(THREE, f, FD, .02, FW, wh, 0, FH - .01, 0); bx(THREE, f, FD, .05, FW, wh, 0, .025, 0); bx(THREE, f, .02, FH, FW, wh, FD / 2 - .01, FH / 2, 0);
    const inside = std(THREE, 0xdfe3e4, .6, 0, { emissive: 0xc8d4dc, emissiveIntensity: 0 }); const back = bx(THREE, f, .01, FH - .08, FW - .04, inside, FD / 2 - .025, FH / 2, 0, false); back.userData.noGlow = true; D.fridgeBack = back;
    bx(THREE, f, FD - .06, .01, FW - .05, std(THREE, 0xd8dcde, .3, .2, { transparent: true, opacity: .55 }), 0, .45, 0, false);   // glass shelf
    D.fridgeCans = []; for (let i = 0; i < 6; i++) { const c = can(f, -.05 + (i % 2) * .1, i < 4 ? .055 : .46, -.15 + Math.floor((i % 4) / 2) * .1 + (i >= 4 ? .2 : 0)); D.fridgeCans.push(c); }
    const dp = new THREE.Group(); dp.position.set(-FD / 2, 0, -FW / 2); f.add(dp); D.fridgeDoor = dp;   // hinged at the near-left edge, opens toward him
    bx(THREE, dp, .035, FH - .02, FW, wh, -.018, FH / 2, FW / 2); bx(THREE, dp, .02, .14, .025, std(THREE, 0xb0b3b6, .4, .6), -.045, FH - .2, FW - .05);
    bx(THREE, dp, .03, .02, FW - .08, std(THREE, 0xdfe2e2, .5), .02, .2, FW / 2); bx(THREE, dp, .03, .02, FW - .08, std(THREE, 0xdfe2e2, .5), .02, .5, FW / 2);
    D.fridgeLight = new THREE.PointLight(0xe8f2ff, 0, 1.4, 1.6); D.fridgeLight.position.set(X1 - .3, .6, .15); scene.add(D.fridgeLight);
    const mw = new THREE.Group(); mw.position.y = FH; f.add(mw); bx(THREE, mw, .36, .26, .46, std(THREE, 0x4a4c50, .45, .2), .03, .13, 0); bx(THREE, mw, .005, .18, .3, std(THREE, 0x101114, .15, .3), -.152, .13, -.05, false); bx(THREE, mw, .006, .2, .1, std(THREE, 0x3a3b3e, .4), -.152, .13, .17, false); D.microwave = mw; }
  // the wardrobe by the door, and the door out
  { const wd = new THREE.Group(); wd.position.set(X1 - .3, 0, 1.25); room.add(wd); bx(THREE, wd, .6, 1.95, .9, wood, 0, .975, 0); bx(THREE, wd, .01, 1.85, .002, woodD, -.301, 1.0, 0, false); for (const z of [-.04, .04]) bx(THREE, wd, .02, .12, .015, std(THREE, 0xb0b3b6, .4, .6), -.31, 1.05, z); D.wardrobe = wd;
    const dr = new THREE.Group(); dr.position.set(-.35 - .45, 0, Z1 - .02); room.add(dr); const fr = std(THREE, 0xd8d5cd, .6);
    bx(THREE, room, .06, 2.12, .1, fr, -.35 - .48, 1.06, Z1 - .02); bx(THREE, room, .06, 2.12, .1, fr, -.35 + .48, 1.06, Z1 - .02); bx(THREE, room, 1.02, .06, .1, fr, -.35, 2.15, Z1 - .02);
    const piv = new THREE.Group(); piv.position.set(0, 0, 0); dr.add(piv); bx(THREE, piv, .9, 2.08, .045, std(THREE, 0x8a6a4a, .55), .45, 1.04, 0); bx(THREE, piv, .12, .02, .02, std(THREE, 0xb0b3b6, .35, .7), .8, 1.02, -.04); cyl(THREE, piv, .006, .006, .02, std(THREE, 0x222, .4), .45, 1.55, -.03, 8).rotation.x = Math.PI / 2;
    D.door = piv; H.objs.door = dr;
    const gap = new THREE.Mesh(new THREE.PlaneGeometry(.86, .012), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); gap.position.set(-.35, .006, Z1 - .045); room.add(gap);   // the hall light under the door
    const under = new THREE.PointLight(0xffd9a0, .35, 1.6, 1.6); under.position.set(-.35, .1, Z1 - .2); scene.add(under);
    const hall = new THREE.PointLight(0xfff0d8, 0, 5, 1.3); hall.position.set(-.35, 2.2, Z1 + .9);
    const hall2 = new THREE.PointLight(0xfff4e6, 1.4, 4.5, 1.2); hall2.position.set(-.35, 1.2, Z1 + 1.0); scene.add(hall2);   scene.add(hall); D.hall = hall;   // the hall's own ceiling lights, on all night
    for (let i = 0; i < 2; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), std(THREE, 0x2a2a2e, .8)); s.scale.set(.05, .04, .13); s.position.set(-.85 + i * .12, .04, Z1 - .35); s.rotation.y = .2 * i; s.castShadow = true; room.add(s); } }
  // a rug in the middle
  { const r = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .8), std(THREE, 0x4a5466, .98)); r.rotation.x = -Math.PI / 2; r.rotation.z = .05; r.position.set(.15, .004, .55); r.receiveShadow = true; room.add(r); }
  // ----- outside the window: the street at night, a streetlight, trees, a parked car; her Jeep comes along it -----
  { const out = new THREE.Group(); room.add(out); const GY = -.25;
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.7), std(THREE, 0x1c2a1a, .95)); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, GY, -2.6); lawn.receiveShadow = true; out.add(lawn);
    const walk = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.0), std(THREE, 0x55575a, .9)); walk.rotation.x = -Math.PI / 2; walk.position.set(0, GY + .01, -3.9); walk.receiveShadow = true; out.add(walk);
    bx(THREE, out, 14, .14, .15, std(THREE, 0x6a6c6e, .85), 0, GY - .05, -4.45, false);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(18, 7), std(THREE, 0x202226, .92)); st.rotation.x = -Math.PI / 2; st.position.set(0, GY - .12, -8.0); st.receiveShadow = true; out.add(st);
    for (let i = 0; i < 9; i++) bx(THREE, out, .9, .005, .1, std(THREE, 0xc9c4a8, .8), -7 + i * 1.8, GY - .115, -7.7, false);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(30, 6), std(THREE, 0x0d1018, 1)); far.position.set(0, 2.5, -14); out.add(far);
    for (let i = 0; i < 6; i++) { const bw = bx(THREE, out, 3 + rnd() * 2, 3 + rnd() * 3, 2, std(THREE, 0x161922, .95), -9 + i * 3.6, 1.2, -13, false); for (let k = 0; k < 4; k++) if (rnd() < .5) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.35, .45), new THREE.MeshBasicMaterial({ color: rnd() < .5 ? 0x6a5a3a : 0x2a3448 })); w.position.set(bw.position.x - 1 + k * .7, 1.2 + rnd() * 1.5, -11.99); out.add(w); } }
    const pole = cyl(THREE, out, .05, .06, 4.2, std(THREE, 0x2a2c30, .6), 3.7, GY + 2.1, -4.2, 8); const arm = bx(THREE, out, .8, .05, .05, std(THREE, 0x2a2c30, .6), 3.35, GY + 4.15, -4.2); const head = bx(THREE, out, .3, .06, .14, std(THREE, 0x2a2c30, .6), 2.95, GY + 4.12, -4.2);
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(.26, .1), new THREE.MeshBasicMaterial({ color: 0xffd7a0 })); lamp.rotation.x = Math.PI / 2; lamp.position.set(2.95, GY + 4.085, -4.2); out.add(lamp);
    const sl = new THREE.SpotLight(0xffc98a, 40, 11, .9, .6, 1.4); sl.position.set(2.95, GY + 4.0, -4.2); sl.target.position.set(2.2, GY, -5.4); sl.castShadow = true; sl.shadow.mapSize.set(512, 512); scene.add(sl, sl.target);
    for (const [x, z] of [[-2.2, -2.9], [-5.5, -3.0], [5.2, -3.0]]) { cyl(THREE, out, .07, .1, 1.6, std(THREE, 0x2a2018, .9), x, GY + .8, z, 7); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(.9, 1), std(THREE, 0x16241a, .95, 0, { flatShading: true })); c.position.set(x, GY + 2.2, z); c.scale.y = 1.15; c.castShadow = true; out.add(c); }
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.35, 1), std(THREE, 0x1a2a1c, .95, 0, { flatShading: true })); b.position.set(-.5 + i * .55, GY + .2, -2.05); b.scale.y = .7; out.add(b); }   // a hedge under the window
    if (car) { const pk = car(THREE, [0, 0], 0x5a5c60, 'hatch'); pk.position.set(-3.8, GY - .12, -5.5); pk.rotation.y = Math.PI; out.add(pk);
      const j = car(THREE, [0, 0], 0x2b3f70, 'jeep'); j.position.set(-9, GY - .12, -5.55); j.rotation.y = 0; j.visible = false; out.add(j); H.objs.jeep = j;
      const hl = new THREE.SpotLight(0xfff1d6, 0, 12, .45, .5, 1.2); hl.position.set(2.2, .7, 0); j.add(hl); const tg = new THREE.Object3D(); tg.position.set(8, 0, 0); j.add(tg); hl.target = tg; hl.castShadow = false;
      const glow = new THREE.PointLight(0xfff1d6, 0, 5, 1.4); glow.position.set(2.8, .6, 0); j.add(glow);
      D.jeepLamps = []; for (const z of [-.68, .68]) { const h = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0x333333 })); h.scale.set(.4, .7, 1.2); h.position.set(2.42, .78, z); j.add(h); D.jeepLamps.push([h, 0xfff4dc]); const t = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0x2a0806 })); t.scale.set(.4, .8, 1.3); t.position.set(-2.36, .92, z); j.add(t); D.jeepLamps.push([t, 0xd42a1c]); }
      D.jeep = j; H.curb = { jeep: j, hl: glow, beam: hl, stop: new THREE.Vector3(1.25, GY - .12, -5.55) }; }
    const porch = new THREE.PointLight(0xffdcae, 2.2, 6, 1.3); porch.position.set(1.0, 1.4, -3.0); scene.add(porch);   // a light over the building's side door, on the lawn and the curb
    const night = new THREE.HemisphereLight(0x343848, 0x100e0c, .22); scene.add(night); D.night = night; }
  // where he is, and where he goes: the desk chair, the fridge, the bed's edge, the window, the door
  D.at = { desk: { x: DX - .02, y: 1.2, z: DZ + .86, yaw: -.06, pitch: -.62 }, deskBack: { x: DX - .02, y: 1.25, z: DZ + 1.02, yaw: -.03, pitch: -.3 },
    phone: { x: DX + .22, y: 1.02, z: DZ + .45, yaw: -.2, pitch: -.86 }, fridge: { x: .3, y: 1.2, z: .18, yaw: -Math.PI / 2 + .04, pitch: -.48 }, bed: { x: X0 + .88, y: 1.02, z: .62, yaw: -.88, pitch: -.1 },
    window: { x: 1.15, y: 1.42, z: -1.58, yaw: -.3, pitch: -.36 }, door: { x: -.3, y: 1.55, z: .45, yaw: Math.PI, pitch: -.06 } };
  H.cam = { ...D.at.desk };
  H.dormTaps = [['obj:dorm_lamp', 'lamp'], ['obj:dorm_clock', 'clock'], ['obj:dorm_books', 'books'], ['obj:dorm_bed', 'bed'], ['obj:dorm_backpack', 'backpack'], ['obj:dorm_cans', 'cans'], ['obj:dorm_mug', 'mug'], ['obj:dorm_wardrobe', 'wardrobe'], ['obj:dorm_window', 'window'], ['obj:dorm_calc', 'calc']];
  Object.assign(H.objs, { dorm_lamp: D.lampObj, dorm_clock: D.clockObj, dorm_books: D.books, dorm_bed: D.bed, dorm_backpack: D.backpack, dorm_cans: D.empties, dorm_mug: D.mug, dorm_wardrobe: D.wardrobe, dorm_window: D.window, dorm_calc: D.calc });
  D.can = can; D.canM = canM;
  return D;
}
