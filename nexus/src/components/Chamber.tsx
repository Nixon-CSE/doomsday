"use client";

/**
 * The Swarm Chamber: the five agents as five flocks of glass shards in a dark tank.
 *
 * Nothing here moves on its own account. Each flock's heading is its agent's last trade inside the
 * herd window (lib/swarm.ts): idle agents drift around their own corner, agents that sold stream left,
 * agents that bought stream right. When several move the same way they pour into one current, which is
 * what a herd is. The Clock sets the pace: Dusk slows the tank, Eclipse paces it, and Midnight freezes
 * every shard where it is and raises the gold line. A trade that lands flashes its flock: emerald when
 * it settled, gold when the Clock stopped it.
 */
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import type { State } from "@/lib/hedera";
import type { Pulse, SwarmInput } from "@/lib/swarm";

const HALF = new THREE.Vector3(9, 4.4, 3.6); // the tank's half extents
const SPAN = HALF.x + 1.5; // a streaming shard wraps after this far along the current

/** How fast the tank runs in each state. Midnight is a freeze, not a slow-down. */
const PACE: Record<State, number> = { Dawn: 1, Dusk: 0.8, Eclipse: 0.42, Midnight: 0 };
/** Light in the tank: Dawn is clear emerald, the Clock's later states darken it and warm it toward gold. */
const MOOD: Record<State, { key: number; haze: string; gold: number }> = {
  Dawn: { key: 1, haze: "#03100a", gold: 0 },
  Dusk: { key: 0.85, haze: "#070d06", gold: 0.18 },
  Eclipse: { key: 0.62, haze: "#080a05", gold: 0.35 },
  Midnight: { key: 0.55, haze: "#010302", gold: 0 },
};

const FLOCK_TINTS = ["#59ff9a", "#2ccf72", "#169a55", "#9dffc2", "#3fe08a"];
const CHROME = new THREE.Color("#dfe7e2");
const FROST = new THREE.Color("#eaf3ee");
const PULSE: Record<Pulse["tone"], THREE.Color> = {
  ok: new THREE.Color("#7dffb0"),
  gold: new THREE.Color("#f2c66b"),
  dim: new THREE.Color("#7f8c84"),
};
const SELL = new THREE.Vector3(-1, -0.16, 0.12).normalize();
const BUY = new THREE.Vector3(1, 0.16, -0.12).normalize();
const UP = new THREE.Vector3(0, 1, 0);

interface Props {
  input: SwarmInput;
  pulses: Pulse[];
}

export function Chamber({ input, pulses }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef({ input, pulses });
  live.current = { input, pulses };
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let stop: (() => void) | undefined;
    try {
      stop = mount(el, live);
    } catch {
      // No WebGL (old GPU, disabled in the browser): the page still reads fine without the tank.
      setFailed(true);
    }
    return () => stop?.();
  }, []);

  return <div ref={host} className="chamber" data-fallback={failed} aria-hidden="true" />;
}

type Live = { current: { input: SwarmInput; pulses: Pulse[] } };

function mount(el: HTMLDivElement, live: Live): () => void {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const COUNT = small ? 1100 : 2600;

  // ---- Renderer, camera, post ----
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#010402");
  scene.fog = new THREE.FogExp2("#03100a", 0.05);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.4;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.6, 0.62);
  composer.addPass(bloom);
  const grade = new ShaderPass(GRADE);
  composer.addPass(grade);
  const gradeU = grade.uniforms as { uTime: THREE.IUniform<number>; uFlash: THREE.IUniform<number> };
  composer.addPass(new OutputPass());

  // ---- The tank ----
  const tank = new THREE.Group();
  scene.add(tank);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(HALF.x * 2 + 1, HALF.y * 2 + 1, HALF.z * 2 + 1)),
    new THREE.LineBasicMaterial({ color: "#2ccf72", transparent: true, opacity: 0.16 }),
  );
  tank.add(edges);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 30),
    new THREE.MeshStandardMaterial({ color: "#020604", metalness: 0.85, roughness: 0.45 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -HALF.y - 0.5;
  tank.add(floor);

  const haze = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 22),
    new THREE.MeshBasicMaterial({ map: glowTexture("#0c3a23", "#010402"), transparent: true, opacity: 0.85, depthWrite: false, fog: false }),
  );
  haze.position.set(0, 1, -HALF.z - 3);
  tank.add(haze);

  // Light falling through the tank's roof, as in the cover's stained glass.
  const shaftTex = shaftTexture();
  const shafts = Array.from({ length: 5 }, (_, i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6 + (i % 3) * 0.9, 16),
      new THREE.MeshBasicMaterial({
        map: shaftTex,
        color: "#5dffa0",
        transparent: true,
        opacity: 0.035,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    m.position.set(-7 + i * 3.6, 3, -1.5 + (i % 2) * 1.4);
    m.rotation.z = -0.22 + i * 0.05;
    tank.add(m);
    return m;
  });

  // The gold line: the Clock at Midnight, the wall the herd stops at.
  const lineU = { uOn: { value: 0 }, uTime: { value: 0 } };
  const lineMat = new THREE.ShaderMaterial({
    uniforms: lineU,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      uniform float uOn; uniform float uTime; varying vec2 vUv;
      void main() {
        float core = exp(-pow((vUv.x - 0.5) * 38.0, 2.0));
        float sheet = exp(-pow((vUv.x - 0.5) * 6.0, 2.0)) * 0.12;
        float fade = smoothstep(0.18, 0.4, vUv.y) * smoothstep(0.86, 0.64, vUv.y); // clear of the type above and below
        float shimmer = 0.85 + 0.15 * sin(vUv.y * 40.0 + uTime * 2.0);
        vec3 gold = vec3(1.0, 0.78, 0.38);
        gl_FragColor = vec4(gold * (core * 2.2 + sheet) * shimmer * fade * uOn, 1.0);
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const goldLine = new THREE.Mesh(new THREE.PlaneGeometry(1.4, HALF.y * 2 + 1), lineMat);
  goldLine.position.set(-HALF.x * 0.68, 0, 0);
  goldLine.rotation.y = 0.5;
  tank.add(goldLine);

  // ---- Lights ----
  scene.add(new THREE.HemisphereLight("#1d4d33", "#000000", 0.45));
  const key = new THREE.DirectionalLight("#d9ffe9", 1.7);
  key.position.set(2, 10, 6);
  scene.add(key);
  const core = new THREE.PointLight("#2ccf72", 16, 30, 1.6);
  core.position.set(0, 0.5, -1);
  scene.add(core);
  const warm = new THREE.PointLight("#e2b75a", 0, 7, 2); // lights the shards near the line, not the tank
  warm.position.set(-HALF.x * 0.68, 0, 1);
  scene.add(warm);

  // ---- The shards ----
  const shardGeo = new THREE.OctahedronGeometry(1, 0);
  shardGeo.scale(0.036, 0.17, 0.036);
  const shardMat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    metalness: 0.3,
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    emissive: "#ffffff",
    emissiveIntensity: 0.22,
    envMapIntensity: 1.1,
  });
  // Instance colours tint the glow too, so each shard shines in its own flock's green.
  shardMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb;",
    );
  };
  const shards = new THREE.InstancedMesh(shardGeo, shardMat, COUNT);
  shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shards.frustumCulled = false;
  scene.add(shards);

  const pos = new Float32Array(COUNT * 3);
  const vel = new Float32Array(COUNT * 3);
  const flockOf = new Uint8Array(COUNT);
  const seed = new Float32Array(COUNT);
  const size = new Float32Array(COUNT);
  const phase = new Float32Array(COUNT); // where along its flock's ribbon a shard swims
  const offset = new Float32Array(COUNT * 3); // and how far off the ribbon's spine
  const base = Array.from({ length: COUNT }, () => new THREE.Color());
  const FLOCKS = 5;
  const homes = Array.from({ length: FLOCKS }, (_, f) => new THREE.Vector3(-6.4 + f * 3.2, (f % 2 ? 1 : -1) * 1.1, (f % 3) - 1));
  const p = new THREE.Vector3();
  /** Where shard i swims at time t: a slow loop around its flock's corner, each shard a little behind
   *  the one ahead and thickest mid-school, so an idle flock reads as one ribbon. */
  const ribbon = (i: number, at: number, out: THREE.Vector3): THREE.Vector3 => {
    const f = flockOf[i] as number;
    const home = homes[f] as THREE.Vector3;
    const ph = phase[i] as number;
    const u = at * 0.32 - ph * 2.6 + f * 1.7;
    const girth = 0.2 + Math.sin(Math.PI * ph) * 0.75;
    return out.set(
      home.x + Math.sin(u) * 2.3 + (offset[i * 3] as number) * girth,
      home.y + Math.sin(2 * u + f) * 1.15 + (offset[i * 3 + 1] as number) * girth,
      home.z + Math.cos(1.3 * u + f * 0.7) * 1.4 + (offset[i * 3 + 2] as number) * girth,
    );
  };
  for (let i = 0; i < COUNT; i++) {
    const f = i % FLOCKS;
    flockOf[i] = f;
    seed[i] = Math.random() * 1000;
    size[i] = 0.55 + Math.random() ** 2 * 1.2;
    phase[i] = Math.random();
    const o = new THREE.Vector3().randomDirection().multiplyScalar(Math.cbrt(Math.random()));
    o.toArray(offset, i * 3);
    ribbon(i, 0, p).toArray(pos, i * 3); // start on the ribbon, so the first frame is already a school
    vel[i * 3] = (Math.random() - 0.5) * 0.4;
    vel[i * 3 + 1] = (Math.random() - 0.5) * 0.4;
    vel[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
    (base[i] as THREE.Color).set(FLOCK_TINTS[f] as string).lerp(CHROME, Math.random() < 0.28 ? 0.75 : Math.random() * 0.25);
  }

  // Dust in the water, for depth.
  const DUST = small ? 400 : 900;
  const dustPos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * HALF.x * 2.6;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * HALF.y * 2.6;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * HALF.z * 3;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      color: "#9dffc2",
      size: 0.035,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  scene.add(dust);

  // ---- Sizing ----
  const resize = () => {
    const w = Math.max(1, el.clientWidth);
    const h = Math.max(1, el.clientHeight);
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.resolution.set(w, h);
    camera.aspect = w / h;
    // Keep the whole tank in frame on a tall phone screen.
    camera.userData.distance = 21 * Math.max(1, 1.55 / camera.aspect);
    camera.updateProjectionMatrix();
  };
  const sizing = new ResizeObserver(resize);
  sizing.observe(el);
  resize();

  // ---- Motion ----
  const pointer = new THREE.Vector2();
  const onPointer = (e: PointerEvent) => pointer.set(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
  window.addEventListener("pointermove", onPointer, { passive: true });

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const v = new THREE.Vector3();
  const want = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const noise = new THREE.Vector3();
  const swirl = new THREE.Vector3();
  const color = new THREE.Color();
  const pulse = new Float32Array(FLOCKS);
  const pulseTone: Pulse["tone"][] = Array.from({ length: FLOCKS }, () => "ok");
  const seen = new Set(live.current.pulses.map((x) => x.key)); // only trades that land while we watch
  let pace = PACE[live.current.input.state];
  let frost = live.current.input.state === "Midnight" ? 1 : 0;
  let gold = 0;
  let flash = 0;
  let lastState = live.current.input.state;
  let t = 0;
  let last = performance.now();
  let raf = 0;
  let visible = true;
  const speedScale = reduced ? 0.35 : 1;

  const step = (now: number) => {
    raf = requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible) return;
    t += dt;

    const { input, pulses } = live.current;
    const agents = input.flocks.map((f) => f.agent);
    for (const x of pulses) {
      if (seen.has(x.key)) continue;
      seen.add(x.key);
      const f = agents.indexOf(x.agent);
      if (f >= 0 && f < FLOCKS) {
        pulse[f] = 1;
        pulseTone[f] = x.tone;
      }
    }
    if (input.state !== lastState) {
      if (input.state === "Midnight") flash = 1; // the strike
      lastState = input.state;
    }

    const midnight = input.state === "Midnight";
    const mood = MOOD[input.state];
    // Midnight snaps the tank still in a few frames; leaving it, the water thaws slowly.
    pace += ((midnight ? 0 : PACE[input.state]) - pace) * (1 - Math.exp(-dt * (midnight ? 22 : 1.6)));
    frost += ((midnight ? 1 : 0) - frost) * (1 - Math.exp(-dt * (midnight ? 9 : 0.8)));
    gold += ((midnight ? 1 : 0) - gold) * (1 - Math.exp(-dt * 5));
    flash *= Math.exp(-dt * 2.4);
    for (let f = 0; f < FLOCKS; f++) pulse[f] = (pulse[f] as number) * Math.exp(-dt * 1.4);

    // Camera: a slow breath and a little parallax, none if the reader asked for less motion.
    const dist = camera.userData.distance as number;
    const drift = reduced ? 0 : 1;
    camera.position.set(Math.sin(t * 0.07) * 0.9 * drift + pointer.x * 1.4 * drift, 0.7 + Math.sin(t * 0.05) * 0.35 * drift - pointer.y * 0.8 * drift, dist);
    camera.lookAt(0, 0, 0);

    // Light follows the Clock.
    key.intensity = 1.7 * mood.key;
    core.intensity = 16 * mood.key * (1 - 0.4 * frost) + flash * 40;
    warm.intensity = gold * 9 + mood.gold * 4;
    (scene.fog as THREE.FogExp2).color.lerp(color.set(mood.haze), 1 - Math.exp(-dt * 2));
    lineU.uOn.value = gold;
    lineU.uTime.value = t;
    for (const [i, shaft] of shafts.entries()) {
      (shaft.material as THREE.MeshBasicMaterial).opacity = (0.03 + 0.018 * Math.sin(t * 0.3 + i * 1.7)) * mood.key;
    }
    gradeU.uTime.value = t;
    gradeU.uFlash.value = flash;
    bloom.strength = 0.7 + flash * 1.2;
    dust.rotation.y += dt * 0.01 * pace;

    const moving = pace > 0.002;
    if (moving) {
      const k = dt * pace * speedScale;
      for (let i = 0; i < COUNT; i++) {
        const f = flockOf[i] as number;
        const flock = input.flocks[f];
        const heading = flock?.heading ?? "idle";
        const sd = seed[i] as number;
        p.fromArray(pos, i * 3);
        v.fromArray(vel, i * 3);

        // A wandering current everywhere in the tank, different for every shard.
        noise.set(
          Math.sin(p.y * 0.8 + t * 0.31 + sd) + Math.cos(p.z * 1.2 - t * 0.23),
          Math.sin(p.z * 0.7 + t * 0.27 + sd * 0.5) + Math.cos(p.x * 0.9 + t * 0.19),
          Math.sin(p.x * 0.6 - t * 0.29) + Math.cos(p.y * 1.1 + t * 0.21 + sd),
        );

        if (heading === "idle") {
          // Swim a slow loop around the flock's own corner as a school: every shard follows the same
          // path a little behind the one ahead, thickest in the middle, so the flock reads as one ribbon.
          ribbon(i, t, want).sub(p).multiplyScalar(1.5).addScaledVector(noise, 0.22);
          want.clampLength(0, 2.4);
        } else {
          // Pour into the current: along it, pulled to its axis, turning around it like a school of fish.
          const dir = heading === "sell" ? SELL : BUY;
          const along = p.dot(dir);
          const radial = tmp.copy(p).addScaledVector(dir, -along);
          const r = radial.length();
          swirl.crossVectors(dir, radial).normalize().multiplyScalar(0.9);
          want.copy(dir).multiplyScalar(3.4 + (sd % 1) * 0.8);
          want.addScaledVector(radial, -(r > 0.9 ? 1.3 : 0.25));
          want.add(swirl).addScaledVector(noise, 0.18);
          if (along > SPAN) p.addScaledVector(dir, -2 * SPAN); // round again from the far end
        }

        v.lerp(want, 1 - Math.exp(-dt * 2.2));
        p.addScaledVector(v, k);
        // Soft walls.
        if (Math.abs(p.y) > HALF.y) v.y -= Math.sign(p.y) * 2 * dt;
        if (Math.abs(p.z) > HALF.z) v.z -= Math.sign(p.z) * 2 * dt;
        p.toArray(pos, i * 3);
        v.toArray(vel, i * 3);

        // Point the shard along its motion; shrink it at the current's ends so wrapping never pops.
        const run = heading === "idle" ? 0 : Math.abs(p.dot(heading === "sell" ? SELL : BUY));
        const edge = heading === "idle" ? 1 : THREE.MathUtils.smoothstep(SPAN - run, 0, 2.2);
        const weight = 0.6 + Math.min(0.8, (flock?.weight ?? 0.2) * 2);
        q.setFromUnitVectors(UP, tmp.copy(v).normalize());
        s.setScalar((size[i] as number) * weight * edge);
        m.compose(p, q, s);
        shards.setMatrixAt(i, m);
      }
      shards.instanceMatrix.needsUpdate = true;
    }

    // Colour: the flock's green, frosted toward white at Midnight, flashed by a trade.
    for (let i = 0; i < COUNT; i++) {
      const f = flockOf[i] as number;
      color.copy(base[i] as THREE.Color).lerp(FROST, frost * 0.55);
      const pf = pulse[f] as number;
      if (pf > 0.01) color.lerp(PULSE[pulseTone[f] as Pulse["tone"]], pf * 0.85);
      shards.setColorAt(i, color);
    }
    if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
    shardMat.emissiveIntensity = 0.22 * (1 - frost * 0.35) + flash * 0.6;

    composer.render(dt);
  };

  // Don't spend the reader's GPU on a tank they've scrolled past or a tab they've left.
  const seenOnScreen = new IntersectionObserver(([entry]) => {
    visible = (entry?.isIntersecting ?? true) && !document.hidden;
  });
  seenOnScreen.observe(el);
  const onVisibility = () => {
    visible = !document.hidden;
    last = performance.now();
  };
  document.addEventListener("visibilitychange", onVisibility);

  // First frame: lay the shards out before the loop starts, so a frozen (Midnight) load isn't empty.
  for (let i = 0; i < COUNT; i++) {
    p.fromArray(pos, i * 3);
    v.fromArray(vel, i * 3);
    q.setFromUnitVectors(UP, v.normalize());
    s.setScalar(size[i] as number);
    m.compose(p, q, s);
    shards.setMatrixAt(i, m);
  }
  raf = requestAnimationFrame(step);

  return () => {
    cancelAnimationFrame(raf);
    sizing.disconnect();
    seenOnScreen.disconnect();
    window.removeEventListener("pointermove", onPointer);
    document.removeEventListener("visibilitychange", onVisibility);
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
      for (const x of Array.isArray(mat) ? mat : mat ? [mat] : []) {
        for (const value of Object.values(x)) if (value instanceof THREE.Texture) value.dispose();
        x.dispose();
      }
    });
    env.dispose();
    pmrem.dispose();
    target.dispose();
    composer.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}

/** Film finish: a little lens fringe, a vignette, grain, and the Midnight strike's flash. */
const GRADE = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uFlash: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uFlash; varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      vec2 off = c * 0.0022;
      vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      col *= 1.0 - dot(c, c) * 1.25;
      col += (hash(vUv * 1024.0 + fract(uTime * 7.0)) - 0.5) * 0.03;
      col += uFlash * vec3(1.0, 0.86, 0.55) * 0.18;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`,
};

function glowTexture(inner: string, outer: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function shaftTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const across = g.createLinearGradient(0, 0, 64, 0);
  across.addColorStop(0, "rgba(255,255,255,0)");
  across.addColorStop(0.5, "rgba(255,255,255,1)");
  across.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = across;
  g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = "destination-in";
  const down = g.createLinearGradient(0, 0, 0, 256);
  down.addColorStop(0, "rgba(0,0,0,1)");
  down.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = down;
  g.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(c);
}
