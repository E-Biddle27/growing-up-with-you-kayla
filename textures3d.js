// Surface detail made in code: no image files, no photos of the house.
// Each kind is a gray detail map (multiplied by the material's own color, so colors stay as picked)
// plus a bump map, laid on in world space (meters), so every wall, floor and piece of furniture
// gets the same scale of detail whatever its size.

const FAM = {};   // kind -> { map, bump, scale, bumpScale, rough }
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// tileable value noise: a lattice that wraps every `p` cells
function lattice(p) { const a = new Float32Array(p * p); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; }
function vnoise(L, p, x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, s = t => t * t * (3 - 2 * t);
  const g = (i, j) => L[((j % p + p) % p) * p + ((i % p + p) % p)];
  const a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1), u = s(xf), v = s(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(N, oct, base, x, y) { let v = 0, amp = .5, tot = 0; for (let o = 0; o < oct; o++) { const p = base << o; v += amp * vnoise(N[o], p, x * p, y * p); tot += amp; amp *= .5; } return v / tot; }
const lats = (base, oct) => Array.from({ length: oct }, (_, o) => lattice(base << o));

function tex(THREE, n, fn, srgb) {
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = fn(x / n, y / n), i = (y * n + x) * 4, c = Array.isArray(v) ? v : [v, v, v]; for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, c[k] * 255)); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}

function make(THREE) {
  if (FAM.ready) return;
  const S = 256;
  // carpet: tight tufts and a faint cloudy wear pattern
  { const N = lats(8, 5), F = lats(64, 2), h = [], n = S;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h.push(.55 * fbm(F, 2, 64, x / n, y / n) + .45 * rnd());
    const cloud = (u, v) => fbm(N, 5, 8, u, v);
    FAM.carpet = { map: tex(THREE, n, (u, v) => .80 + .14 * cloud(u, v) + .12 * (h[Math.floor(v * n) * n + Math.floor(u * n)] - .5), true),
      bump: tex(THREE, n, (u, v) => h[Math.floor(v * n) * n + Math.floor(u * n)]), scale: 1 / .6, bumpScale: 3, rough: 1 }; }
  // wall: knockdown plaster, soft flat islands
  { const N = lats(6, 5);
    const k = (u, v) => { const f = fbm(N, 5, 6, u, v); return f > .52 ? .6 + (f - .52) * .6 : .45 + f * .2; };
    FAM.wall = { map: tex(THREE, S, (u, v) => .93 + .07 * k(u, v), true), bump: tex(THREE, S, k), scale: 1 / 1.1, bumpScale: 1, rough: .95 }; }
  // ceiling: fine orange peel
  { const N = lats(32, 3);
    FAM.ceil = { map: tex(THREE, S, (u, v) => .96 + .04 * fbm(N, 3, 32, u, v), true), bump: tex(THREE, S, (u, v) => fbm(N, 3, 32, u, v)), scale: 1 / .8, bumpScale: .45, rough: 1 }; }
  // wood: long grain along u, a few planks, darker rings
  { const N = lats(4, 4), R = lats(16, 2);
    const g = (u, v) => { const w = fbm(N, 4, 4, u * .25, v), ring = .5 + .5 * Math.sin((v * 22 + w * 6 + fbm(R, 2, 16, u * .5, v) * 1.5) * Math.PI); const plank = Math.floor(v * 4), seam = 0; return { ring, w, plank, seam }; };
    FAM.wood = { map: tex(THREE, S, (u, v) => { const q = g(u, v), k = .84 + .1 * q.ring * (.6 + .4 * q.w) + (q.plank % 2) * .02 - q.seam * .3; return [k, k * .97, k * .93]; }, true),
      bump: tex(THREE, S, (u, v) => { const q = g(u, v); return .5 + .25 * q.ring - q.seam * .5; }), scale: 1 / .9, bumpScale: 3, rough: .6 }; }
  // painted wood and MDF: smooth paint with a slight roller texture
  { const N = lats(48, 2), L = lats(4, 3);
    FAM.paint = { map: tex(THREE, S, (u, v) => .95 + .05 * fbm(L, 3, 4, u, v), true), bump: tex(THREE, S, (u, v) => fbm(N, 2, 48, u, v)), scale: 1 / .7, bumpScale: .22, rough: .5 }; }
  // fabric: a soft basket weave
  { const N = lats(32, 2), W = 48;
    const w = (u, v) => { const a = Math.sin(u * W * Math.PI * 2), b = Math.sin(v * W * Math.PI * 2), over = (Math.floor(u * W) + Math.floor(v * W)) % 2; return .5 + .25 * (over ? a * a : b * b) + .2 * fbm(N, 2, 32, u, v); };
    FAM.fabric = { map: tex(THREE, S, (u, v) => .82 + .2 * w(u, v), true), bump: tex(THREE, S, w), scale: 1 / .35, bumpScale: 4, rough: 1 }; }
  // bedding: fine weave with long soft folds
  { const N = lats(3, 4), W = 64;
    const b = (u, v) => .88 * fbm(N, 4, 3, u, v) + .12 * (.5 + .5 * Math.sin(u * W * Math.PI * 2) * Math.sin(v * W * Math.PI * 2));
    FAM.bedding = { map: tex(THREE, S, (u, v) => .84 + .2 * b(u, v), true), bump: tex(THREE, S, b), scale: 1 / .9, bumpScale: 5, rough: 1 }; }
  // brick: running bond with mortar
  { const N = lats(16, 3);
    const br = (u, v) => { const row = Math.floor(v * 8), x = u * 4 + (row % 2) * .5, fx = x - Math.floor(x), fy = v * 8 - row, m = fx < .04 || fy < .1; return { m, id: Math.floor(x) * 7 + row * 13, n: fbm(N, 3, 16, u, v) }; };
    FAM.brick = { map: tex(THREE, S, (u, v) => { const q = br(u, v); if (q.m) return [1.05, 1, .95]; const t = .78 + ((q.id * 37) % 17) / 17 * .22 + .1 * (q.n - .5); return [t, t * .97, t * .95]; }, true),
      bump: tex(THREE, S, (u, v) => { const q = br(u, v); return q.m ? .1 : .7 + .2 * q.n; }), scale: 1 / .8, bumpScale: 5, rough: .95 }; }
  // outside: horizontal lap siding, each board with a shadow line under its lip
  { const N = lats(8, 3);
    const sd = (u, v) => { const b = v * 6 - Math.floor(v * 6); return { lip: b < .08, b, n: fbm(N, 3, 8, u, v) }; };
    FAM.siding = { map: tex(THREE, S, (u, v) => { const q = sd(u, v); return q.lip ? .62 : .9 + .08 * q.b + .05 * (q.n - .5); }, true),
      bump: tex(THREE, S, (u, v) => { const q = sd(u, v); return q.lip ? 0 : .3 + .6 * q.b; }), scale: 1 / 1.2, bumpScale: 3, rough: .8 }; }
  // clay tile roof: rounded barrels running down the slope, a course line every few tiles
  { const N = lats(8, 3);
    const rt = (u, v) => { const c = v * 8 - Math.floor(v * 8), barrel = Math.sin(c * Math.PI), course = u * 4 - Math.floor(u * 4); return { h: barrel * (.75 + .25 * course), edge: course > .94, n: fbm(N, 3, 8, u, v) }; };
    FAM.rooftile = { map: tex(THREE, S, (u, v) => { const q = rt(u, v); const k = .62 + .32 * q.h + .1 * (q.n - .5) - (q.edge ? .25 : 0); return [k, k * .95, k * .92]; }, true),
      bump: tex(THREE, S, (u, v) => { const q = rt(u, v); return q.edge ? 0 : q.h; }), scale: 1 / 1.4, bumpScale: 4, rough: .85 }; }
  FAM.ready = true;
}

// several shader changes can sit on one material: each is a named patch
export function addPatch(m, name, fn) {
  const P = m.userData.patches || (m.userData.patches = {});
  if (P[name]) return; P[name] = fn;
  m.onBeforeCompile = sh => { for (const f of Object.values(P)) f(sh); };
  m.customProgramCacheKey = () => Object.keys(P).sort().join('|');
  m.needsUpdate = true;
}
// lay a material's maps on in world space, picking the plane each face looks along
export function worldUV(m, scale, vert = false) {
  addPatch(m, 'wuv' + scale.toFixed(3) + (vert ? 'v' : ''), sh => {
    sh.uniforms.uWS = { value: scale }; sh.uniforms.uVG = { value: vert ? 1 : 0 };
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    // the plane is picked per face, not per corner point: on rounded things the corners disagreed and the pattern swirled
    sh.fragmentShader = 'varying vec3 vWP; uniform float uWS; uniform float uVG; vec2 gWuv;\n' + sh.fragmentShader
      .replace('#include <uv_pars_fragment>', '#include <uv_pars_fragment>\n#define vMapUv gWuv\n#define vBumpMapUv gWuv')
      .replace('void main() {', `void main() {
      { vec3 wn = abs(normalize(cross(dFdx(vWP), dFdy(vWP)))); gWuv = wn.y > max(wn.x, wn.z) ? vWP.xz : (wn.x > wn.z ? vec2(vWP.z, vWP.y) : vWP.xy); if (uVG > .5 && wn.y < .7) gWuv = gWuv.yx; gWuv *= uWS; }`);
  });
}
// soft corners and contact shadows: a blurred top-down map of walls and furniture footprints,
// darker where things crowd together and near the floor; it only dims light that bounces around
export function cornerShade(m, AO) {
  addPatch(m, 'ao', sh => {
    Object.assign(sh.uniforms, AO.uniforms);
    sh.vertexShader = 'varying vec3 vHW;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vHW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vHW;\nuniform sampler2D uAO; uniform vec4 uAOr;\n' + sh.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { vec2 aq = (vec2(vHW.x, vHW.z) - uAOr.xy) / uAOr.zw; float b = min(1.0, texture2D(uAO, aq).r * 2.0);
        float occ = 1.0 - 0.55 * b * (1.0 - smoothstep(0.0, 1.1, vHW.y));
        occ *= 1.0 - 0.2 * (1.0 - smoothstep(0.0, 0.5, vHW.y));
        reflectedLight.indirectDiffuse *= occ; reflectedLight.indirectSpecular *= occ; reflectedLight.directDiffuse *= mix(1.0, occ, 0.5); }`);
  });
}
// give a material one kind of surface; its own color stays
export function surface(THREE, m, kind) {
  if (!m || !m.isMeshStandardMaterial || m.userData.surface) return m;
  make(THREE); const f = FAM[kind]; if (!f) return m;
  if (!m.map) m.map = f.map;
  m.bumpMap = f.bump; m.bumpScale = f.bumpScale; m.roughness = Math.max(m.roughness, f.rough * .9);
  worldUV(m, f.scale, kind === 'wood'); m.userData.surface = kind; m.needsUpdate = true; return m;
}
export const SURFACE_KINDS = ['carpet', 'wall', 'ceil', 'wood', 'paint', 'fabric', 'bedding', 'brick'];
