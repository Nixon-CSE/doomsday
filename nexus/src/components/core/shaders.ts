/**
 * GLSL for the ferrofluid and the halt floor.
 *
 * The fluid is a sphere pushed out along its normal. As real ferrofluid does beside a magnet, it stays a
 * smooth glossy ball except where the field is strongest: there a crown of spikes stands up. The spikes
 * come from a 3D cellular field, one cone per cell near the surface, so they pack into a loose lattice. A slow noise underneath keeps it liquid. The normal is
 * rebuilt from two nearby samples, so the light follows every spike.
 */

/** Ashima Arts' 3D simplex noise (MIT). */
const SIMPLEX = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

const FERRO_HEAD = /* glsl */ `
uniform float uFlow;
uniform float uSpike;
uniform float uSharp;
uniform float uWobble;
uniform vec3 uPole;
varying float vTip;
${SIMPLEX}
vec3 cellHash(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return fract(sin(p) * 43758.5453123);
}
// The spikes: one per cell whose point lies near the sphere's shell, projected onto it, so they spread
// like a lattice over the surface. They are summed, not just the nearest taken, so the valleys between
// neighbours are smooth, as they are on real ferrofluid, and each spike breathes on its own beat.
float spikes(vec3 n, float freq, float radius) {
  vec3 i = floor(n * freq);
  float h = 0.0;
  for (int z = -1; z <= 1; z++)
  for (int y = -1; y <= 1; y++)
  for (int k = -1; k <= 1; k++) {
    vec3 g = vec3(float(k), float(y), float(z));
    vec3 o = cellHash(i + g);
    // They wander a little, the way they do on a real dish.
    vec3 q = i + g + 0.5 + 0.2 * sin(uFlow * 0.45 + 6.2831 * o);
    float shell = 1.0 - smoothstep(0.42, 0.5, abs(length(q) - freq));
    float cone = clamp(1.0 - distance(n, normalize(q)) / radius, 0.0, 1.0);
    h += pow(cone, uSharp) * shell * (0.84 + 0.16 * sin(uFlow * 1.7 + o.x * 41.0));
  }
  return h;
}
float ferro(vec3 n, out float tip) {
  float swell = snoise(n * 1.35 + vec3(0.0, uFlow * 0.3, 0.0)) + 0.35 * snoise(n * 3.2 - uFlow * 0.22);
  // The magnet's pull: full under the pole, fading to nothing past the ball's equator from it.
  float field = smoothstep(-0.25, 0.95, dot(n, uPole));
  field *= field;
  tip = 0.0;
  // Away from the pole the ball is smooth, and the spike field isn't worth computing.
  if (field < 0.004) return 1.0 + swell * uWobble;
  float h = spikes(n, 4.2, 0.2) * field;
  tip = clamp(h, 0.0, 1.0);
  return 1.0 + swell * uWobble + h * uSpike;
}
`;

const FERRO_SHAPE = /* glsl */ `
vec3 n0 = normalize(position);
vec3 t1 = normalize(cross(n0, abs(n0.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
vec3 t2 = cross(n0, t1);
float tip0;
float tipA;
float tipB;
vec3 ferroPos = n0 * ferro(n0, tip0);
vec3 nA = normalize(n0 + t1 * 0.005);
vec3 nB = normalize(n0 + t2 * 0.005);
vec3 objectNormal = normalize(cross(nA * ferro(nA, tipA) - ferroPos, nB * ferro(nB, tipB) - ferroPos));
vTip = tip0;
`;

/** Turns a MeshPhysicalMaterial into the fluid: displaced, re-lit, with the spike tips glowing. */
export function ferroShader(uniforms: Record<string, { value: unknown }>) {
  return (shader: { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string }) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${FERRO_HEAD}`)
      .replace("#include <beginnormal_vertex>", FERRO_SHAPE)
      .replace("#include <begin_vertex>", "vec3 transformed = ferroPos;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vTip;\nuniform vec3 uGlowColor;\nuniform float uGlow;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlowColor * uGlow * pow(vTip, 7.0);");
  };
}

/** The halt: a hex grid on the floor that lights where the herd slams into it, with a ripple outward. */
export const floorVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const floorFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uFlash;
uniform float uRipple;
uniform float uHum;
varying vec2 vUv;
float hexDist(vec2 p) {
  p = abs(p);
  return max(dot(p, normalize(vec2(1.0, 1.732))), p.x);
}
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  vec2 uv = p * 9.0;
  vec2 s = vec2(1.0, 1.732);
  vec2 a = mod(uv, s) - s * 0.5;
  vec2 b = mod(uv - s * 0.5, s) - s * 0.5;
  vec2 gv = dot(a, a) < dot(b, b) ? a : b;
  float line = smoothstep(0.06, 0.0, 0.5 - hexDist(gv));
  float ring = exp(-pow((r - uRipple) * 7.0, 2.0));
  float fall = smoothstep(1.0, 0.15, r);
  float lit = (line * (0.55 + 1.6 * ring) + ring * 0.6) * uFlash + line * uHum;
  gl_FragColor = vec4(uColor * lit * fall, 1.0);
}
`;
