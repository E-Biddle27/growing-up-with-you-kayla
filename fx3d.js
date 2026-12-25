// Light effects, all cheap enough for a phone (no full-screen passes):
//  glow(): a soft halo around small things that give light (lamp shades, bulbs, string and tree lights, the fire), drawn as a few
//          batches of additive points, so a whole room of bulbs costs one or two draw calls. Kept fainter than the highlight on things to tap.
//  shine(): a small baked reflection of a warm room, given only to the hard surfaces (tile and vinyl floors, counters, varnished wood,
//          steel, glass, painted trim), each at its own strength, so they stop looking alike. Carpet, cloth and walls stay matte.
//  haze(): on sunny scenes, a faint shaft of light from each window the sun shines through, fading as it crosses the room.
// fx(THREE, H, G, night, renderer) runs all three after a scene is built; FX.off = true turns them all off.
export const FX = { off: false, glow: true, shine: true, haze: true };

let GLOWTEX = null;
function glowTex(THREE) {
  if (GLOWTEX) return GLOWTEX;
  const N = 64, a = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (x + .5) / N * 2 - 1, dy = (y + .5) / N * 2 - 1, r = Math.min(1, Math.hypot(dx, dy)), k = Math.pow(1 - r, 2.2) * (1 - r * .15);
    const i = (y * N + x) * 4; a[i] = a[i + 1] = a[i + 2] = 255; a[i + 3] = Math.round(255 * k); }
  const t = new THREE.DataTexture(a, N, N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return GLOWTEX = t;
}

export function glow(THREE, H, night) {
  const scene = H.scene, found = [], seen = new Set(), c = new THREE.Color(), v = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh || !o.visible || o.userData.hit || o.userData.noGlow) return;
    let q = o; while (q) { if (q.userData?.person || q.userData?.noGlow) return; q = q.parent; }
    const m = o.material; if (!m || Array.isArray(m) || !m.emissive || m.emissiveMap || m.map && m.emissiveIntensity < 1) return;
    const k = m.emissiveIntensity * Math.max(m.emissive.r, m.emissive.g, m.emissive.b); if (k < .55) return;
    if (m.emissive.b > m.emissive.r * 1.1) return;   // only warm light: no screens, no blue standby dots
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const r = g.boundingSphere.radius * o.getWorldScale(v).x; if (r > .4) return;   // welded-together room parts are skipped
    o.localToWorld(v.copy(g.boundingSphere.center)); const key = v.toArray().map(n => Math.round(n * 20)).join(); if (seen.has(key)) return; seen.add(key);
    found.push({ p: v.clone(), r, col: c.copy(m.emissive).clone(), k: Math.min(1.6, k) });
  });
  if (!found.length) return null;
  const root = new THREE.Group(); root.name = 'glow'; root.userData.noGlow = true;
  // three sizes, one batch each: tiny bulbs, lamp shades and the like, the fire
  const bands = [[0, .05, .24], [.05, .22, .75], [.22, 1, 1.25]];
  for (const [lo, hi, size] of bands) {
    const pts = found.filter(f => f.r >= lo && f.r < hi); if (!pts.length) continue;
    const pos = new Float32Array(pts.length * 3), col = new Float32Array(pts.length * 3), dim = night ? 1 : .35;
    pts.forEach((f, i) => { pos.set([f.p.x, f.p.y, f.p.z], i * 3); const s = f.k / 1.6 * dim * (lo === 0 ? 1.0 : .8); col.set([f.col.r * s, f.col.g * s, f.col.b * s], i * 3); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size, map: glowTex(THREE), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const P = new THREE.Points(geo, mat); P.frustumCulled = false; P.renderOrder = 2; root.add(P);
  }
  scene.add(root); return root;
}

// a tiny warm room to reflect: dim walls, a bright ceiling light and a cooler window, baked once into a small map
let ENV = null;
function envMap(THREE, renderer) {
  if (ENV) return ENV;
  const s = new THREE.Scene(), box = (w, h, d, col, x, y, z, k = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.BackSide })); m.position.set(x, y, z); s.add(m); return m; };
  box(10, 6, 10, 0x6a5e52, 0, 2, 0, .9);   // the room
  const lite = (w, h, d, col, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: col })); m.position.set(x, y, z); s.add(m); };
  lite(2.2, .1, 2.2, 0xfff1dc, 0, 4.9, 0);       // ceiling light
  lite(.1, 2, 3, 0xcfe0f4, 4.9, 2.2, 0);         // window
  lite(3, .1, 3, 0x7a6a58, 0, -.95, 0);          // floor
  const pm = new THREE.PMREMGenerator(renderer); ENV = pm.fromScene(s, .02).texture; pm.dispose(); return ENV;
}
export function shine(THREE, H, renderer) {
  if (!renderer) return; const env = envMap(THREE, renderer), M = H.mat || {}, done = new Set();
  const set = (m, rough, k) => { if (!m || done.has(m)) return; done.add(m); m.envMap = env; m.envMapIntensity = k; if (rough != null) m.roughness = rough; m.needsUpdate = true; };
  set(M.tile, .3, .7); set(M.vinyl, .36, .5); set(M.vinylB, .38, .45);   // kitchen tile and bathroom vinyl: a soft sheen
  set(M.oak, .42, .42); set(M.darkwood, .4, .45);                        // varnished wood
  set(M.steel, null, .9); set(M.glass, null, .8); set(M.trim, .45, .14); set(M.door, .45, .14);
  H.scene.traverse(o => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || !m.isMeshStandardMaterial || done.has(m)) return;
    const hex = m.color?.getHex?.();
    if (hex === 0xf3f1ec) set(m, .2, .8);   // counter tops: the shiniest thing in the house
    else if (m.metalness >= .45) set(m, null, .7);   // other metal: handles, taps, frames
  });
}

// sunbeams: an open box from each sunlit window, along the sun, fading out into the room
let HAZETEX = null;
function hazeTex(THREE) {
  if (HAZETEX) return HAZETEX;
  const W = 32, N = 64, a = new Uint8Array(W * N * 4);   // fades along the beam and to nothing at its edges, so no side ever shows a hard line
  for (let y = 0; y < N; y++) { const t = y / (N - 1), k = Math.pow(1 - t, 1.6) * Math.min(1, t * 6); for (let x = 0; x < W; x++) { const e = Math.pow(Math.sin(Math.PI * (x + .5) / W), 2), i = (y * W + x) * 4; a[i] = 255; a[i + 1] = 236; a[i + 2] = 205; a[i + 3] = Math.round(255 * k * e); } }
  const tx = new THREE.DataTexture(a, W, N, THREE.RGBAFormat); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true; return HAZETEX = tx;
}
export function haze(THREE, H, G, night) {
  if (night || !G?.walls) return null;
  let sun = null; H.scene.traverse(o => { if (o.isDirectionalLight && o.castShadow) sun = o; }); if (!sun) return null;
  const dir = sun.target.position.clone().sub(sun.position).normalize();   // the way the light travels
  const inside = (x, y) => (G.areas || []).some(a => { if (/grass|patio|concrete|asphalt|walk|drive/.test(a.floor || '')) return false; const p = a.poly; let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; });
  const root = new THREE.Group(); root.name = 'haze'; root.userData.noGlow = true;
  const mat = new THREE.MeshBasicMaterial({ map: hazeTex(THREE), transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const L = 3.2; let n = 0;
  for (const w of G.walls) for (const op of w.openings || []) {
    if (op.kind !== 'window' && !(op.kind === 'sliding' && op.glass)) continue;
    const [ax, ay] = op.a, [bx, by] = op.b, mx = (ax + bx) / 2, my = (ay + by) / 2;
    // the beam must head into the house: a step along the light from the window lands indoors
    if (!inside(mx + dir.x * .6, my - dir.z * .6)) continue;
    const corners = [[ax, ay, op.sill + .04], [bx, by, op.sill + .04], [bx, by, op.head - .04], [ax, ay, op.head - .04]].map(([x, y, z]) => new THREE.Vector3(x, z, -y));
    const pos = [], uv = [];
    for (let i = 0; i < 4; i++) { const p0 = corners[i], p1 = corners[(i + 1) % 4], q0 = p0.clone().addScaledVector(dir, L), q1 = p1.clone().addScaledVector(dir, L);
      for (const [p, t, u] of [[p0, 0, 0], [p1, 0, 1], [q1, 1, 1], [p0, 0, 0], [q1, 1, 1], [q0, 1, 0]]) { pos.push(p.x, p.y, p.z); uv.push(u, 1 - t); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, mat); m.renderOrder = 2; m.frustumCulled = true; root.add(m); n++;
  }
  if (!n) return null; H.scene.add(root); return root;
}

export function fx(THREE, H, G, night, renderer) {
  if (FX.off) return;
  try { if (FX.shine) shine(THREE, H, renderer); } catch (e) { console.warn('shine', e); }
  try { if (FX.haze) haze(THREE, H, G, night); } catch (e) { console.warn('haze', e); }
  try { if (FX.glow) H.glowFX = glow(THREE, H, night); } catch (e) { console.warn('glow', e); }
}
