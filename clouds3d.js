// soft painted clouds: a few flat cards on a ring above the mountain band, kept centered on the camera like the band.
// They sit between 19 and 34 degrees up, so the painted ridge (up to 17 degrees) stays clear, and they drift very slowly.
// Night: few, faint and blue-gray. Reduced motion: they hold still.
// several cloud shapes, drawn in plain JS (no 2D canvas, so it works the same everywhere). Every puff stays well inside its picture,
// so the alpha falls to nothing before any edge: no straight sides from any angle. Tops are bright, undersides soft blue-gray.
const TEX = {};
function cloudTex(THREE, v) {
  if (TEX[v]) return TEX[v];
  const wisp = v >= 4, W = 256, Hh = wisp ? 64 : 128, a = new Float32Array(W * Hh), lit = new Float32Array(W * Hh).fill(1), px = new Uint8Array(W * Hh * 4);
  let seed = 11 + v * 97; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // one rounded lobe: solid inside with a soft rim, lit from above; later lobes sit in front. Kept 8 px inside the picture.
  const lobe = (cx, cy, rx, ry, k, rim = .35) => { rx = Math.min(rx, cx - 8, W - 8 - cx); ry = Math.min(ry, cy - 6, Hh - 6 - cy); if (rx < 2 || ry < 2) return;
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) { const d = Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2); if (d >= 1) continue; const f = k * Math.min(1, (1 - d) / rim), i = y * W + x;
      if (f >= a[i] * .9) lit[i] = .62 + .38 * Math.min(1, Math.max(0, .5 - (y - cy) / ry * .6 - (x - cx) / rx * .1)); a[i] = Math.max(a[i], f); } };
  const streak = (cx, cy, rx, ry, k) => { rx = Math.min(rx, cx - 8, W - 8 - cx); ry = Math.min(ry, cy - 6, Hh - 6 - cy); if (rx < 2 || ry < 1) return;
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d < 1) a[y * W + x] += k * (1 - d) * (1 - d); } };
  if (!wisp) {
    const span = [.55, .72, .86, .62][v], hgt = [.5, .36, .3, .46][v], n = [9, 13, 17, 11][v], x0 = W * (1 - span) / 2, x1 = W - x0, base = Hh * .74, L = [];
    for (let i = 0; i < Math.ceil(n * .7); i++) { const t = (i + r()) / Math.ceil(n * .7); L.push([x0 + 16 + (x1 - x0 - 32) * t, base - 3 - r() * 4, 16 + r() * 14, 7 + r() * 4]); }   // a wide, uneven base
    for (let i = 0; i < n; i++) { const t = .12 + .76 * ((i + r()) / n), mid = 1 - Math.abs(t - .5) * 2, rr = 9 + r() * 7 + mid * 12; L.push([x0 + (x1 - x0) * t, base - 8 - mid * Hh * hgt * (.45 + r() * .55), rr * (1 + r() * .3), rr * (.85 + r() * .2)]); }   // rounded heads, taller near the middle
    for (let i = 0; i < n * 2; i++) { const [cx, cy, rx, ry] = L[n + Math.floor(r() * n)] || L[0], an = -Math.PI * (.1 + .8 * r()); L.push([cx + Math.cos(an) * rx * .8, cy + Math.sin(an) * ry * .8, 3 + r() * 5, 3 + r() * 4]); }   // small bumps on the heads' outline
    for (let i = n; i < n * 2.6 && i < L.length; i++) { const [cx, cy, rx] = L[i]; if (rx < 9) continue; for (let y = cy + rx * .5; y < base - 2; y += 7) L.push([cx + (r() - .5) * 6, y, rx * (.95 + r() * .2), 9 + r() * 3]); }   // fill straight down from each head to the base, so no sky shows through the middle
    L.push([(x0 + x1) / 2, base - Hh * hgt * .28, (x1 - x0) * .36, Hh * hgt * .32]);   // one broad core
    L.sort((p, q) => q[1] - p[1]); for (const [cx, cy, rx, ry] of L) lobe(cx, cy, rx, ry, .92 + r() * .08);
    { const yb = base + 3; for (let y = Math.ceil(yb); y < Hh; y++) { const k = Math.max(0, 1 - (y - yb) / 6); for (let x = 0; x < W; x++) a[y * W + x] *= k; } }   // a flat, soft underside instead of a row of beads
    for (let i = 0; i < 6; i++) streak(x0 + (x1 - x0) * r(), base + 2, 20 + r() * 20, 3 + r() * 2, .15);   // a little haze under it
  } else {
    for (let i = 0; i < 26; i++) { const t = r(), cy = Hh * (.3 + .4 * r()) + Math.sin(t * 6 + v) * 6; streak(24 + (W - 48) * t, cy, 14 + r() * 34, 2.5 + r() * 3.5, .2 + r() * .2); }   // thin high streaks
  }
  // light from above: lobes keep their own shading, and the lower part of each column goes blue-gray
  for (let x = 0; x < W; x++) { let top = -1, bot = -1; for (let y = 0; y < Hh; y++) if (a[y * W + x] > .05) { if (top < 0) top = y; bot = y; }
    for (let y = 0; y < Hh; y++) { const i = y * W + x, al = Math.min(1, a[i]), t = top < 0 || bot === top ? 0 : Math.max(0, (y - top) / (bot - top) - .4) / .6, o = ((Hh - 1 - y) * W + x) * 4, g = wisp ? 0 : Math.min(1, t * .35 + (1 - lit[i]) * .9);
      px[o] = 255 * (1 - g * .34); px[o + 1] = 255 * (1 - g * .29); px[o + 2] = 255 * (1 - g * .18); px[o + 3] = Math.round(al * 255); } }
  const T = new THREE.DataTexture(px, W, Hh, THREE.RGBAFormat); T.colorSpace = THREE.SRGBColorSpace; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearFilter; T.needsUpdate = true; T.userData = { aspect: Hh / W }; return TEX[v] = T;
}

// a soft dark round shadow, for where something rests on a surface
let SOFT = null;
export function contactTex(THREE) {
  if (SOFT) return SOFT; const n = 64, px = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.min(1, Math.hypot(x - n / 2 + .5, y - n / 2 + .5) / (n / 2)), o = (y * n + x) * 4; px[o + 3] = Math.round(140 * (1 - d) * (1 - d)); }
  SOFT = new THREE.DataTexture(px, n, n, THREE.RGBAFormat); SOFT.magFilter = THREE.LinearFilter; SOFT.minFilter = THREE.LinearFilter; SOFT.needsUpdate = true; return SOFT;
}

export function buildClouds(THREE, scene, night, calm) {
  const root = new THREE.Group(), R = 340, mats = {};
  const mat = v => mats[v] || (mats[v] = new THREE.MeshBasicMaterial({ map: cloudTex(THREE, v), transparent: true, depthWrite: false, fog: false, color: night ? 0x5a6688 : 0xffffff, opacity: night ? (v >= 4 ? .08 : .14) : (v >= 4 ? .55 : .85) }));
  // [yaw degrees, elevation degrees, width, shape]: puffy ones low, between 19 and 31 degrees, so the ridge (up to 17) stays clear; thin ones higher
  const SET = [[8, 21, 190, 0], [47, 27, 230, 2], [93, 20, 150, 1], [131, 24, 260, 3], [178, 29, 170, 0], [214, 21, 240, 2], [262, 26, 140, 1], [305, 22, 210, 3], [338, 30, 120, 0],
    [70, 40, 300, 4], [196, 44, 340, 5], [280, 38, 260, 4]];
  for (const [yd, ed, w, v] of night ? SET.filter((_, i) => i % 2 === 0) : SET) {
    const yaw = yd * Math.PI / 180, el = ed * Math.PI / 180, t = cloudTex(THREE, v), m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, w * 1.5 * t.userData.aspect), mat(v));
    m.position.set(Math.sin(yaw) * Math.cos(el) * R, Math.sin(el) * R, Math.cos(yaw) * Math.cos(el) * R); m.lookAt(0, 0, 0); m.renderOrder = -1.5; m.frustumCulled = false; if (yd % 2) m.scale.x = -1; root.add(m);
  }
  scene.add(root); const t0 = performance.now();
  return { root, update(cam, now) { root.position.copy(cam.position); if (!calm) root.rotation.y = ((now ?? performance.now()) - t0) * 1.2e-6; } };   // about a degree every 15 seconds
}
