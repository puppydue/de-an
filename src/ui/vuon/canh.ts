/** Mảnh vườn 3D: đất, lá và que tre dựng bằng WebGL. Lá cắt từ ảnh chụp rau thật (public/vuon/la.webp). Tệp này chỉ vẽ, không biết gì về đơn hàng hay React. */
import { Camera, Geometry, Mesh, Plane, Program, Renderer, Texture, Transform, Vec3 } from "ogl";
import type { CanhVuon, Luong } from "@/domain/vuon";

const RONG = 1.02, KHE = 0.5, BUOC = RONG + KHE, DAU = 1.4, CAO = 0.2;
export const xLuong = (i: number, n: number) => (i - (n - 1) / 2) * BUOC;

const CHUNG = /* glsl */ `
  precision highp float;
  uniform float uChieu;
  uniform vec3 uNang;
  const vec3 SUONG_SOM = vec3(.78, .60, .33), SUONG_TRUA = vec3(.50, .66, .66), SUONG_CHIEU = vec3(.86, .44, .2);
  vec3 mauSuong() { return uChieu < .5 ? mix(SUONG_SOM, SUONG_TRUA, uChieu * 2.) : mix(SUONG_TRUA, SUONG_CHIEU, uChieu * 2. - 1.); }
  vec3 mauNang() { return uChieu < .5 ? mix(vec3(2.1, 1.36, .62), vec3(1.6, 1.48, 1.2), uChieu * 2.) : mix(vec3(1.6, 1.48, 1.2), vec3(2.2, 1.12, .42), uChieu * 2. - 1.); }
  vec3 mauTroi() { return uChieu < .5 ? mix(vec3(.3, .38, .44), vec3(.46, .58, .64), uChieu * 2.) : mix(vec3(.46, .58, .64), vec3(.34, .32, .42), uChieu * 2. - 1.); }
  vec3 ra(vec3 c, float xa) { float f = 1. - exp(-pow(max(xa - 4., 0.) * .05, 1.5)); c = mix(c, mauSuong(), f); c = c / (1. + max(max(c.r, max(c.g, c.b)) - .72, 0.) * .75); return pow(c, vec3(1. / 2.2)); }
`;

const LA_VS = /* glsl */ `#version 300 es
  precision highp float;
  in vec3 position; in vec3 aGoc; in vec4 aLa; in vec4 aCay; in vec2 aThan; in vec2 aLuong;
  uniform mat4 viewMatrix, projectionMatrix; uniform vec3 cameraPosition;
  uniform float uGio, uLon, uTuoi, uCachLy, uDat, uHai, uGioManh;
  out vec2 vUv; out vec3 vN; out vec3 vP; out float vCao; out float vKieu; out float vThan; out float vCach;
  float hinh(float k, float q) {
    q = clamp(q, 0., 1.);
    if (k < .5) { float phien = pow(max(sin(3.14159 * pow(clamp((q - .16) / .84, 0., 1.), .7)), 0.), .55); return max(phien, q < .5 ? .17 : 0.); }
    if (k < 1.5) return max(pow(max(sin(3.14159 * pow(clamp((q - .1) / .9, 0., 1.), .78)), 0.), .62), q < .4 ? .06 : 0.);
    if (k < 2.5) return max(pow(max(sin(3.14159 * pow(clamp((q - .2) / .8, 0., 1.), .72)), 0.), .85), q < .5 ? .07 : 0.);
    return max(pow(max(sin(3.14159 * pow(clamp((q - .18) / .82, 0., 1.), .5)), 0.), 1.05), q < .5 ? .05 : 0.);
  }
  void main() {
    float kieu = aLa.w, yaw = aLa.x, nga = aLa.y, dai = aLa.z, rnd = aCay.x, coDat = aCay.y, thu = aCay.z, dayLuong = aCay.w, than = aThan.x, goc = aThan.y;
    float g = clamp((aLuong.x < 0. ? uLon : aLuong.x) * 1.22 - rnd * .22, 0., 1.);
    float moc = smoothstep(thu * .62, thu * .62 + .4, g + .04 * step(.001, g));
    float t = position.y, x = position.x, L = than > .5 ? dai * mix(.1, 1., g) * step(.001, g) : dai * moc * mix(.55, 1., g), W = than > .5 ? (.0085 - t * .004) * (.4 + g * .6) : hinh(kieu, t) * L * (kieu < .5 ? .33 : kieu < 1.5 ? .36 : kieu < 2.5 ? .27 : .1);
    float ng = nga * mix(.45, 1., g);
    vec2 d1 = vec2(sin(ng * .35), cos(ng * .35)), d2 = than > .5 ? vec2(sin(ng), cos(ng)) : vec2(sin(ng * 1.35 + .5), cos(ng * 1.35 + .5));
    vec2 c = L * (d1 * (t - t * t * .5) + d2 * t * t * .5), dt = d1 * (1. - t) + d2 * t;
    float cs = cos(yaw), sn = sin(yaw);
    vec3 ngoai = vec3(cs, 0., sn), ben = vec3(-sn, 0., cs);
    float gap = than > .5 ? 0. : abs(x) * W * .42 - x * x * W * .16, song = than > .5 ? 0. : sin(t * 17. + rnd * 20. + x * 2.) * abs(x) * W * .07;
    vec3 tt = normalize(ngoai * dt.x + vec3(0., dt.y, 0.)), n = normalize(cross(ben, tt)); if (n.y < 0.) n = -n;
    vec3 p = ngoai * c.x + vec3(0., c.y, 0.) + ben * x * W + n * (gap + song);
    p.y += goc * mix(.12, 1., g) * g;
    vec3 nn = normalize(n - ben * sign(x) * (than > .5 ? x * 1.5 : .34 * abs(x) + .12));
    float cao = p.y;
    // gió: cả luống đổ theo từng đợt
    float gio = sin(uGio * 1.15 + aGoc.x * .55 + aGoc.z * .42) * .55 + sin(uGio * 2.7 + aGoc.x * 2.1 + rnd * 6.28) * .25;
    p.xz += vec2(.9, .35) * gio * uGioManh * cao * cao * .42;
    p.y -= abs(gio) * uGioManh * cao * .02;
    // hái: chỉ cây đã có người đặt mới được nhấc lên
    float h = clamp((uHai * 1.7 - rnd * .7) , 0., 1.) * coDat, hh = h * h * (3. - 2. * h);
    p *= 1. - smoothstep(.35, 1., h); p.y += sin(hh * 3.14159) * .3;
    float con = step(rnd * .97, dayLuong) * step(.004, g) * (1. - step(.995, h));
    vec3 w = aGoc + p * con;
    vP = w; vN = nn; vCao = cao + hh * .3; vKieu = kieu; vThan = than; vCach = max(uCachLy, aLuong.y);
    float q = (t - (kieu < .5 ? .1 : kieu < 1.5 ? .08 : kieu < 2.5 ? .16 : .14)) / .88;
    vUv = vec2((kieu + .5 + x * .47) / 4., clamp(q, .015, .985));
    gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
  }`;
const LA_FS = /* glsl */ `#version 300 es
  ${CHUNG}
  uniform sampler2D tLa; uniform vec3 cameraPosition; uniform float uTuoi;
  in vec2 vUv; in vec3 vN; in vec3 vP; in float vCao; in float vKieu; in float vThan; in float vCach; out vec4 mau;
  void main() {
    vec3 a = pow(texture(tLa, vUv).rgb, vec3(2.2));
    if (vKieu > 1.5 && vKieu < 2.5) a *= vec3(1.25, .5, .72); else if (vKieu < .5) a *= vec3(1.02, 1.12, .8); else if (vKieu < 1.5) a *= vec3(.86, 1., .72); else a *= vec3(1.15, 1.02, .8);
    if (vThan > .5) a = vKieu < .5 ? vec3(.62, .7, .46) : vKieu > 1.5 && vKieu < 2.5 ? vec3(.34, .035, .1) : vKieu < 1.5 ? vec3(.2, .3, .09) : vec3(.24, .4, .13);
    if (vKieu < .5) a = mix(vec3(.6, .7, .42), a, smoothstep(.05, .3, vUv.y));
    vec3 n = normalize(vN), v = normalize(cameraPosition - vP), l = normalize(uNang); if (dot(n, v) < 0.) n = -n;
    float ao = mix(.16, 1., smoothstep(.0, .34, vCao));
    float d = max(dot(n, l), 0.), xuyen = max(dot(-n, l), 0.) * .75 + pow(max(dot(-v, l), 0.), 5.) * .8;
    vec3 c = a * (mauTroi() * (.55 + .45 * n.y) * ao + mauNang() * d * 1.55 * ao);
    c += a * a * vec3(2.6, 3., .9) * mauNang() * xuyen * ao;
    float s = pow(max(dot(n, normalize(l + v)), 0.), 26.); c += mauNang() * s * .11 * ao * (1. + uTuoi * 3.);
    c = mix(c, vec3(dot(c, vec3(.3, .5, .2))) * vec3(.82, .92, 1.), vCach * .42);
    mau = vec4(ra(c, length(cameraPosition - vP)), 1.);
  }`;

const DAT_VS = /* glsl */ `#version 300 es
  precision highp float; in vec3 position; in vec3 normal; uniform mat4 viewMatrix, projectionMatrix; out vec3 vP; out vec3 vN;
  void main() { vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const DAT_FS = /* glsl */ `#version 300 es
  ${CHUNG}
  uniform sampler2D tDat; uniform vec3 cameraPosition; uniform float uTuoi, uLon, uSoLuong, uCot, uHang, uDau; in vec3 vP; in vec3 vN; out vec4 mau;
  float cao(vec2 u) { return texture(tDat, u).r * .65 + texture(tDat, u * 2.7 + .37).r * .35; }
  vec3 van(vec2 u) { float e = 1. / 420.; return vec3(cao(u), cao(u + vec2(e, 0.)), cao(u + vec2(0., e))); }
  void main() {
    // sườn luống dốc nên lấy vân đất theo chiều đứng, rồi hòa với vân nhìn từ trên xuống
    vec2 u = vP.xz * .55; float nghieng = smoothstep(.3, .7, abs(normalize(vN).x)); vec3 t = mix(van(u), van(vec2(vP.z, vP.y * 1.3) * .55), nghieng); float h = t.x, hx = t.y, hz = t.z;
    float xa = length(cameraPosition - vP), ro = 1. / (1. + xa * .12);
    vec3 n = normalize(vN + vec3(h - hx, 0., h - hz) * 9. * ro);
    vec3 l = normalize(uNang), v = normalize(cameraPosition - vP);
    vec3 a = mix(vec3(.028, .016, .009), vec3(.17, .098, .052), smoothstep(.2, .8, h)); a = mix(a, a * vec3(1.18, 1., .82), cao(u * .13));
    float uot = uTuoi * smoothstep(.02, .16, vP.y); a *= mix(1., .5, uot);
    // bóng dưới gốc cây
    float ix = (vP.x / ${BUOC.toFixed(3)}) + (uSoLuong - 1.) * .5, trong = 1. - smoothstep(.36, .52, abs(fract(ix + .5) - .5) * ${(BUOC / RONG).toFixed(3)});
    float che = trong * smoothstep(.12, .75, uLon) * .62 * (1. - smoothstep(uDau - .05, uDau + .2, vP.z));
    float d = max(dot(n, l), 0.);
    vec3 c = a * (mauTroi() * (.5 + .5 * n.y) + mauNang() * d * 2.) * (1. - che) * mix(.45, 1., smoothstep(-.02, .14, vP.y));
    c += mauNang() * pow(max(dot(n, normalize(l + v)), 0.), 40.) * uot * .16;
    mau = vec4(ra(c, xa), 1.);
  }`;

const TROI_VS = /* glsl */ `#version 300 es
  precision highp float; in vec3 position; uniform mat4 viewMatrix, projectionMatrix; uniform vec3 cameraPosition; out vec3 vH;
  void main() { vH = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = vec4(p.xy, p.w * .99999, p.w); }`;
const TROI_FS = /* glsl */ `#version 300 es
  ${CHUNG}
  in vec3 vH; out vec4 mau;
  float r1(float x) { return fract(sin(x * 127.1) * 43758.5); } float n1(float x) { float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(r1(i), r1(i + 1.), f); }
  float nui(float x, float s) { return n1(x * 2.1 + s) * .55 + n1(x * 5.3 + s * 2.) * .27 + n1(x * 13. + s) * .12 + n1(x * 31. + s) * .06; }
  void main() {
    vec3 d = normalize(vH), l = normalize(uNang); float goc = atan(d.x, -d.z), y = d.y;
    vec3 s = mauSuong(), xanh = uChieu < .5 ? mix(vec3(.4, .55, .62), vec3(.28, .52, .68), uChieu * 2.) : mix(vec3(.28, .52, .68), vec3(.36, .4, .56), uChieu * 2. - 1.);
    vec3 c = mix(s, xanh, smoothstep(.02, .62, y));
    float q = max(dot(d, l), 0.); c += mauNang() * (pow(q, 6.) * .16 + pow(q, 40.) * .3 + pow(q, 900.) * 1.1);
    // hai dãy núi phía tây, chìm trong sương
    float a = .055 + .1 * nui(goc, 3.), b = .018 + .06 * nui(goc * 1.6, 11.);
    c = mix(c, mix(s, vec3(.12, .22, .25), .6), smoothstep(a, a - .0035, y)); c = mix(c, mix(s, vec3(.06, .15, .13), .66), smoothstep(b, b - .003, y)); c = mix(s, c, smoothstep(.0, .075, y));
    c = c / (1. + max(max(c.r, max(c.g, c.b)) - .72, 0.) * .75);
    mau = vec4(pow(c, vec3(1. / 2.2)), 1.);
  }`;

const VAT_VS = /* glsl */ `#version 300 es
  precision highp float; in vec3 position; in vec3 normal; in vec3 aGoc; in vec4 aHinh; in vec3 aLoai; uniform mat4 viewMatrix, projectionMatrix; uniform float uDat, uCachLy, uHai, uGio;
  out vec3 vN; out vec3 vP; out float vLoai; out vec2 vU;
  void main() {
    // loại 0: que tre, 1: thẻ đơn, 2: dây đỏ
    float k = aLoai.x, r = aLoai.y, m = k > 2.5 || (k > .5 && k < 1.5) ? smoothstep(r * .6, r * .6 + .4, uDat) * (1. - smoothstep(.0, .5, clamp(uHai * 1.7 - r * .7, 0., 1.))) : k > 1.5 ? smoothstep(0., .8, max(uCachLy, aLoai.z)) : 1.;
    vec3 p = position * aHinh.xyz; float c = cos(aHinh.w + (k > .5 && k < 1.5 ? sin(uGio * 1.6 + r * 30.) * .12 : 0.)), s = sin(aHinh.w);
    p = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c); vec3 g = aGoc;
    if (k > .5) { g.y -= (1. - m) * .7; } if (k > 1.5 && k < 2.5) p.x *= m;
    vN = vec3(normal.x * c - normal.z * s, normal.y, normal.x * s + normal.z * c); vP = g + p; vLoai = k; vU = position.xy + .5;
    gl_Position = projectionMatrix * viewMatrix * vec4(m < .01 ? vec3(0., -9., 0.) : vP, 1.);
  }`;
const VAT_FS = /* glsl */ `#version 300 es
  ${CHUNG}
  uniform vec3 cameraPosition; in vec3 vN; in vec3 vP; in float vLoai; in vec2 vU; out vec4 mau;
  void main() {
    vec3 a = vLoai > 2.5 ? vec3(.42, .32, .17) : vLoai > 1.5 ? vec3(.62, .05, .035) : vLoai > .5 ? vec3(.82, .72, .5) : vec3(.5, .36, .17);
    if (vLoai < .5) a *= (.6 + .4 * smoothstep(.0, .05, abs(fract(vP.y * 4.3) - .5))) * (.55 + .75 * sin(vU.x * 3.14159));
    if (vLoai > .5 && vLoai < 1.5) { float v = step(.16, vU.x) * step(vU.x, .84); a = mix(a, vec3(.11, .42, .2), v * step(.62, vU.y) * step(vU.y, .82)); a = mix(a, vec3(.3, .25, .16), v * step(.4, fract(vU.y * 7.)) * step(.12, vU.y) * step(vU.y, .5) * .55); }
    vec3 n = normalize(vN), l = normalize(uNang); float d = max(dot(n, l), 0.) + (vLoai > .5 ? max(dot(-n, l), 0.) * .6 : 0.);
    vec3 c = a * (mauTroi() * 1.1 + mauNang() * (.12 + d * 1.1)); mau = vec4(ra(c, length(cameraPosition - vP)), 1.);
  }`;

const so = (s: number) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
interface LaCay { yaw: number; nga: number; dai: number; goc: number; than: number; thu: number }
/** Một cây gồm vài lá và thân, dáng riêng cho từng loại rau. */
function dungCay(k: number, r: () => number, it: boolean): LaCay[] {
  const la: LaCay[] = [], q = r() * 6.28, vang = 2.39996;
  if (k === 0) { const n = it ? 8 : 12; for (let i = 0; i < n; i++) { const f = i / n; la.push({ yaw: q + i * vang, nga: 1.22 - f * 0.95 + r() * 0.16, dai: 0.36 - f * 0.13 + r() * 0.05, goc: 0, than: 0, thu: f }); } return la; }
  const stems = k === 3 ? (it ? 3 : 5) : k === 1 ? 2 : 1, per = k === 3 ? (it ? 3 : 5) : k === 1 ? (it ? 4 : 6) : it ? 9 : 16, cao = k === 2 ? 0.3 : k === 1 ? 0.2 : 0.29;
  for (let s = 0; s < stems; s++) { const lean = stems === 1 ? 0.04 + r() * 0.06 : 0.18 + r() * 0.3, a0 = q + (s / stems) * 6.28, H = cao * (0.8 + r() * 0.4); la.push({ yaw: a0, nga: lean, dai: H, goc: 0, than: 1, thu: 0 });
    for (let i = 0; i < per; i++) { const f = (i + 0.7) / per; la.push({ yaw: a0 + i * vang + r() * 0.5, nga: k === 3 ? 0.5 + (1 - f) * 0.7 + r() * 0.35 : 1.3 - f * 0.85 + r() * 0.24, dai: (k === 2 ? 0.25 - f * 0.12 : k === 1 ? 0.21 - f * 0.06 : 0.27 - f * 0.08) + r() * 0.035, goc: H * f * Math.cos(lean) * 0.97, than: 0, thu: f * 0.9 }); } }
  return la;
}

export interface MoVuon { luong: Luong[]; /** Máy yếu hoặc màn hình nhỏ thì bớt cây. */ nhe?: boolean; gio?: boolean; hang?: number }
export async function moVuon(canvas: HTMLCanvasElement, o: MoVuon) {
  const renderer = new Renderer({ canvas, dpr: Math.min(window.devicePixelRatio || 1, o.nhe ? 1.5 : 1.75), antialias: true, alpha: false, webgl: 2, powerPreference: "high-performance" }), gl = renderer.gl;
  if (!renderer.isWebgl2) throw new Error("Trình duyệt không có WebGL2");
  const anh = async (src: string, opt: object) => { const i = new Image(); i.src = src; await i.decode(); return new Texture(gl, { image: i, ...opt }); };
  const [tLa, tDat] = await Promise.all([anh("/vuon/la.webp", { anisotropy: 8 }), anh("/vuon/dat.webp", { wrapS: gl.REPEAT, wrapT: gl.REPEAT, anisotropy: 8 })]);
  const u = { uChieu: { value: 0 }, uNang: { value: new Vec3(-0.5, 0.42, -0.75) }, uGio: { value: 0 }, uGioManh: { value: o.gio === false ? 0 : 1 }, uLon: { value: 1 }, uTuoi: { value: 0 }, uCachLy: { value: 0 }, uDat: { value: 0 }, uHai: { value: 0 } };
  const scene = new Transform(), camera = new Camera(gl, { fov: 38, near: 0.05, far: 120 }), r = so(20261), n = o.luong.length, hang = o.hang ?? (o.nhe ? 26 : 40), cot = o.nhe ? 3 : 4, dz = o.nhe ? 0.34 : 0.27;

  // trời
  scene.addChild(Object.assign(new Mesh(gl, { geometry: new Plane(gl, { width: 2, height: 2 }), program: new Program(gl, { vertex: TROI_VS, fragment: TROI_FS, uniforms: u, depthWrite: false, cullFace: false }), frustumCulled: false }), { renderOrder: -1 }));
  { const b = 40, v: number[] = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, c = ((i + 1) / 24) * Math.PI * 2, P = (t: number, y: number) => [Math.sin(t) * b, y, -Math.cos(t) * b]; v.push(...P(a, -30), ...P(c, -30), ...P(c, 60), ...P(a, -30), ...P(c, 60), ...P(a, 60)); } (scene.children[0] as Mesh).geometry = new Geometry(gl, { position: { size: 3, data: new Float32Array(v) } }); }

  // đất: luống nổi, rãnh chìm
  const rongDat = Math.max(26, n * BUOC + 14), daiDat = 46, nx = o.nhe ? 220 : 360, nz = o.nhe ? 90 : 150, P = new Float32Array((nx + 1) * (nz + 1) * 3), N = new Float32Array(P.length), I = new Uint32Array(nx * nz * 6);
  const gon = (a: number, b: number) => Math.sin(a * 3.1 + b * 1.7) * 0.5 + Math.sin(a * 7.7 - b * 4.3) * 0.3 + Math.sin(a * 15.1 + b * 11.3) * 0.2;
  const doCao = (x: number, z: number) => { const f = Math.abs((((x / BUOC + (n - 1) / 2 + 0.5) % 1) + 1) % 1 - 0.5) * BUOC, m = Math.min(1, Math.max(0, (RONG / 2 + 0.1 - f) / 0.2)), dau = Math.min(1, Math.max(0, (DAU + 0.42 - z) / 0.3)); return CAO * m * m * (3 - 2 * m) * dau * dau * (3 - 2 * dau) + gon(x * 2, z * 2) * 0.018; };
  for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k += 3) { const x = (i / nx - 0.5) * rongDat, w = j / nz, z = 7 - daiDat * w * w * 0.75 - daiDat * w * 0.25, e = 0.03; P[k] = x; P[k + 1] = doCao(x, z); P[k + 2] = z; const a = (doCao(x - e, z) - doCao(x + e, z)) / (2 * e), b = (doCao(x, z - e) - doCao(x, z + e)) / (2 * e), l = Math.hypot(a, 1, b); N[k] = a / l; N[k + 1] = 1 / l; N[k + 2] = b / l; }
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I.set([a, a + 1, b, a + 1, b + 1, b], k); k += 6; }
  scene.addChild(new Mesh(gl, { geometry: new Geometry(gl, { position: { size: 3, data: P }, normal: { size: 3, data: N }, index: { data: I } }), program: new Program(gl, { vertex: DAT_VS, fragment: DAT_FS, uniforms: { ...u, tDat: { value: tDat }, uSoLuong: { value: n }, uCot: { value: cot }, uHang: { value: hang }, uDau: { value: DAU } }, cullFace: false }), frustumCulled: false }));

  // cây
  const goc: number[] = [], la: number[] = [], cay: number[] = [], than: number[] = [], rieng: number[] = [], the: { p: number[]; h: number[]; l: number[] } = { p: [], h: [], l: [] };
  o.luong.forEach((b, i) => { for (let z = 0; z < hang; z++) for (let c = 0; c < cot; c++) {
    const x = xLuong(i, n) + (c - (cot - 1) / 2) * (cot === 4 ? 0.235 : 0.3) + (r() - 0.5) * 0.08, zz = DAU - z * dz - (c % 2) * dz * 0.5 + (r() - 0.5) * 0.1, rnd = r(), dat = rnd <= b.day && r() < 0.36 ? 1 : 0, y = doCao(x, zz) - 0.01, s = 0.88 + r() * 0.26;
    for (const l of dungCay(b.kieu, r, !!o.nhe || z > 11)) { goc.push(x, y, zz); la.push(l.yaw, l.nga, l.dai * s, b.kieu); cay.push(rnd, dat, l.thu, b.day); than.push(l.than, l.goc * s); rieng.push(b.lon ?? -1, b.cachLy ? 1 : 0); }
    if (dat && z < 16 && r() < 0.45) { const tx = x + 0.1, tz = zz + 0.16; the.p.push(tx, y + 0.25, tz, tx, y + 0.5, tz + 0.01); the.h.push(0.008, 0.52, 0.008, 0, 0.1, 0.135, 0.004, (r() - 0.5) * 0.7); the.l.push(3, rnd, 0, 1, rnd, 0); }
  } });
  const sx = o.nhe ? 2 : 4, sy = o.nhe ? 7 : 10, V: number[] = [], X: number[] = [];
  for (let j = 0; j <= sy; j++) for (let i = 0; i <= sx; i++) V.push((i / sx) * 2 - 1, j / sy, 0);
  for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) { const a = j * (sx + 1) + i, b = a + sx + 1; X.push(a, a + 1, b, a + 1, b + 1, b); }
  scene.addChild(new Mesh(gl, { geometry: new Geometry(gl, { position: { size: 3, data: new Float32Array(V) }, index: { data: new Uint16Array(X) }, aGoc: { instanced: 1, size: 3, data: new Float32Array(goc) }, aLa: { instanced: 1, size: 4, data: new Float32Array(la) }, aCay: { instanced: 1, size: 4, data: new Float32Array(cay) }, aThan: { instanced: 1, size: 2, data: new Float32Array(than) }, aLuong: { instanced: 1, size: 2, data: new Float32Array(rieng) } }), program: new Program(gl, { vertex: LA_VS, fragment: LA_FS, uniforms: { ...u, tLa: { value: tLa } }, cullFace: false }), frustumCulled: false }));

  // que tre đầu luống, dây đỏ cách ly, thẻ đơn
  o.luong.forEach((b, i) => { const x = xLuong(i, n); for (const s of [-1, 1]) { the.p.push(x + s * RONG * 0.56, 0.3, DAU + 0.12); the.h.push(0.022, 0.62, 0.022, 0.3); the.l.push(0, 0, 0); } for (const h of [0.34, 0.52]) { the.p.push(x, h, DAU + 0.15); the.h.push(RONG * 1.14, 0.009, 0.009, 0); the.l.push(2, 0, b.cachLy ? 1 : 0); } for (const s of [-1, 1]) { the.p.push(x + s * RONG * 0.56, 0.52, DAU - 3); the.h.push(0.009, 0.009, 6.2, 0); the.l.push(2, 0, b.cachLy ? 1 : 0); } });
  const B: number[] = [], BN: number[] = []; for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [2, 1], [2, -1]]) { const m = [0, 0, 0]; m[ax] = s; const U = ax === 0 ? 1 : 0, W = ax === 2 ? 1 : 2; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[ax] = s / 2; p[U] = a / 2; p[W] = b / 2; B.push(...p); BN.push(...m); } }
  scene.addChild(new Mesh(gl, { geometry: new Geometry(gl, { position: { size: 3, data: new Float32Array(B) }, normal: { size: 3, data: new Float32Array(BN) }, aGoc: { instanced: 1, size: 3, data: new Float32Array(the.p) }, aHinh: { instanced: 1, size: 4, data: new Float32Array(the.h) }, aLoai: { instanced: 1, size: 3, data: new Float32Array(the.l) } }), program: new Program(gl, { vertex: VAT_VS, fragment: VAT_FS, uniforms: u, cullFace: false }), frustumCulled: false }));

  let w = 1, h = 1;
  return {
    khung(cw: number, ch: number) { w = cw; h = ch; renderer.setSize(cw, ch); },
    ve(c: CanhVuon, giay: number, chuot: [number, number] = [0, 0]) {
      u.uGio.value = giay; u.uLon.value = c.lon; u.uTuoi.value = c.tuoi; u.uCachLy.value = c.cachLy; u.uDat.value = c.dat; u.uHai.value = c.hai; u.uChieu.value = c.chieu;
      const a = 0.36 - c.chieu * 0.95, cao = 0.13 + Math.sin(c.chieu * Math.PI) * 0.75; u.uNang.value.set(Math.sin(a), cao, -Math.cos(a));
      camera.perspective({ fov: c.goc * (w / h < 0.8 ? 1.24 : 1), aspect: w / h }); camera.position.set(c.cam[0] + chuot[0] * 0.22, c.cam[1] - chuot[1] * 0.08, c.cam[2]); camera.lookAt(new Vec3(c.nhin[0], c.nhin[1], c.nhin[2])); camera.updateMatrixWorld();
      renderer.render({ scene, camera, sort: false, frustumCull: false });
    },
    /** Hạ độ nét khi máy vẽ không kịp. Trả về false nếu đã thấp nhất. */
    haNet() { if (renderer.dpr <= 1) return false; renderer.dpr = 1; return true; },
    /** Điểm trong vườn nằm ở đâu trên màn hình, tính bằng điểm ảnh. */
    chieu(x: number, y: number, z: number): [number, number] { const v = new Vec3(x, y, z); camera.project(v); return [(v[0] * 0.5 + 0.5) * w, (0.5 - v[1] * 0.5) * h]; },
    dong() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
    dauLuong: DAU,
  };
}
export type Vuon = Awaited<ReturnType<typeof moVuon>>;
