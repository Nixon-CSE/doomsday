/**
 * The pool's surface: liquid that ripples, swirls into a whirlpool as the herd drains it, and
 * freezes from the rim inward when the Clock strikes Midnight. One shader so every state blends
 * into the next instead of swapping meshes.
 */

export const POOL_RADIUS = 4;

/** The whirlpool's depth at radius r, shared with the streams so they ride the surface. */
export const funnel = (r: number, drain: number) => -drain * 1.25 * Math.exp((-r * r) / 1.7);

const NOISE = /* glsl */ `
  vec2 hash2(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash2(i).x, b = hash2(i + vec2(1, 0)).x, c = hash2(i + vec2(0, 1)).x, d = hash2(i + vec2(1, 1)).x;
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int k = 0; k < 4; k++) { v += a * vnoise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
  // Distance to the nearest cell edge: the lines of an ice sheet's crystals.
  float cellEdge(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    float d1 = 8.0, d2 = 8.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(x, y);
      vec2 o = hash2(i + g);
      float d = length(g + o - f);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
    }
    return d2 - d1;
  }
`;

export const liquidVertex = /* glsl */ `
  uniform float uTime, uDrain, uFreeze;
  varying vec3 vWorld;
  varying float vR, vAngle, vFrozen;
  ${NOISE}
  void main() {
    vec2 p = position.xy;
    float r = length(p);
    float front = ${POOL_RADIUS.toFixed(1)} * (1.0 - uFreeze);
    float frozen = smoothstep(front - 0.25, front + 0.25, r);
    float ripple = sin(r * 3.4 - uTime * 1.5) * 0.025 + (vnoise(p * 0.9 + uTime * 0.18) - 0.5) * 0.09;
    // Whirlpool: deeper toward the drain; ripples die where the ice has taken.
    float h = -uDrain * 1.25 * exp(-r * r / 1.7) + ripple * (1.0 - frozen) * (1.0 - uDrain * 0.4);
    vec3 displaced = vec3(p, h);
    vec4 world = modelMatrix * vec4(displaced, 1.0);
    vWorld = world.xyz;
    vR = r;
    vAngle = atan(p.y, p.x);
    vFrozen = frozen;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const liquidFragment = /* glsl */ `
  uniform float uTime, uDrain, uFreeze, uCrack, uAlarm, uGlow;
  uniform vec3 uTint, uAlarmColor;
  varying vec3 vWorld;
  varying float vR, vAngle, vFrozen;
  ${NOISE}
  void main() {
    vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
    if (N.y < 0.0) N = -N;
    vec3 V = normalize(cameraPosition - vWorld);
    // Wavelets: a slow drifting height field tilts the normal, so the studio lights break into moving
    // glints the way they do on a real surface. They stir harder as the whirlpool builds.
    vec2 wp = vWorld.xz * 1.6 + vec2(uTime * 0.21, -uTime * 0.15);
    float h0 = fbm(wp);
    vec2 slope = vec2(fbm(wp + vec2(0.05, 0.0)) - h0, fbm(wp + vec2(0.0, 0.05)) - h0);
    vec3 Nw = normalize(N + vec3(slope.x, 0.0, slope.y) * (1.3 + uDrain * 1.6) * (1.0 - vFrozen));
    float fres = pow(1.0 - max(dot(Nw, V), 0.0), 4.0);
    vec3 R = reflect(-V, Nw);
    float spec = pow(max(dot(R, normalize(vec3(-0.35, 1.0, 0.45))), 0.0), 220.0) * 1.6 + 0.5 * pow(max(dot(R, normalize(vec3(0.6, 0.8, -0.2))), 0.0), 60.0);
    // What a dark liquid mostly shows is the room: a dim floor below the horizon, the softbox above.
    vec3 room = mix(vec3(0.008, 0.012, 0.011), vec3(0.16, 0.19, 0.18), smoothstep(0.5, 0.98, R.y));

    // Liquid: filaments of light that wind tighter toward the drain as the whirlpool builds.
    float swirl = vAngle + uDrain * 3.2 / (vR + 0.35) + uTime * (0.04 + uDrain * 0.7) / (vR * 0.35 + 0.45);
    float bands = fbm(vec2(cos(swirl), sin(swirl)) * 1.7 + vec2(vR * 1.35 - uTime * 0.12, vR * 0.4));
    float caustic = pow(1.0 - abs(bands * 2.0 - 1.0), 7.0);
    float well = exp(-vR * vR * 1.6) * (0.35 + uDrain * 1.2);
    // A deep, nearly black body: the state's light lives below the surface in thin caustic threads and
    // the drain's well; on top sit the room's reflection and the glints.
    vec3 deep = vec3(0.004, 0.018, 0.014);
    vec3 body = deep + uTint * uGlow * (0.03 + caustic * 0.36 + well * 0.6);
    vec3 liquid = mix(body, room, 0.05 + 0.7 * fres) + vec3(0.9, 1.0, 0.97) * spec * 0.7;

    // Ice: pale frost cut by crystal lines, brightest along the advancing front.
    float edge = cellEdge(vWorld.xz * 1.7);
    float lines = 1.0 - smoothstep(0.0, 0.05, edge);
    float frost = fbm(vWorld.xz * 3.2);
    // Dark steel-blue ice; the crystal lines carry the light, and the state's colour glows in them.
    vec3 ice = vec3(0.46, 0.56, 0.6) * (0.08 + frost * 0.2 + fres * 0.35) + (vec3(0.8, 0.92, 1.0) * 0.4 + uTint * 0.5) * lines + vec3(1.0) * spec * 0.8;
    float frontR = ${POOL_RADIUS.toFixed(1)} * (1.0 - uFreeze);
    float front = exp(-pow((vR - frontR) * 4.0, 2.0)) * step(0.02, uFreeze) * step(uFreeze, 0.98);
    vec3 color = mix(liquid, ice, vFrozen) + vec3(0.75, 1.0, 0.9) * front * 1.4;

    // Paced exits: one emerald fissure through the ice toward the drain.
    float fissure = exp(-pow((vAngle - 2.2) * vR * 7.0, 2.0)) * smoothstep(0.3, 1.2, vR) * uCrack * vFrozen;
    color += vec3(0.06, 0.73, 0.5) * fissure * (1.2 + 0.5 * sin(uTime * 5.0 - vR * 4.0));

    // The alarm: a crimson sweep round the pool.
    float sweep = pow(max(cos(vAngle - uTime * 1.7), 0.0), 26.0);
    color += uAlarmColor * sweep * uAlarm * (0.55 + vFrozen * 0.6);

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** The floor: a dark machined plate with an engineering grid that fades with distance. */
export const floorFragment = /* glsl */ `
  uniform vec3 uTint;
  varying vec3 vWorld;
  void main() {
    vec2 g = abs(fract(vWorld.xz / 1.2 - 0.5) - 0.5) / fwidth(vWorld.xz / 1.2);
    float line = 1.0 - min(min(g.x, g.y), 1.0);
    float d = length(vWorld.xz);
    float fade = exp(-d * 0.16);
    float ring = exp(-pow((d - 6.3) * 2.2, 2.0));
    vec3 c = vec3(0.012, 0.02, 0.017) + uTint * (line * 0.06 * fade + ring * 0.22);
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const worldVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;
