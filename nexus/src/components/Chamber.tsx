"use client";

/**
 * The Swarm Chamber: the five agents as five flocks of glass shards in a dark tank.
 *
 * Nothing here moves on its own account. Each flock's heading is its agent's last trade inside the
 * herd window (lib/swarm.ts), and lib/school.ts turns headings into motion: idle agents swim as ribbons
 * around their own corners, agents that sold pour into a current running left, agents that bought into
 * one running right, and several on the same side share it, which is a herd. The Clock sets the pace:
 * Dusk slows the tank, Eclipse paces it, and Midnight freezes every shard where it is and raises the gold
 * line. A trade that lands flashes its flock: emerald when it settled, gold when the Clock stopped it.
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
import { FLOCKS, HALF, createSchool, edgeScale, frameDt, stepSchool } from "@/lib/school";
import type { Heading, Pulse, SwarmInput } from "@/lib/swarm";

const FOG = 0.05; // fog density at the desktop camera distance

/** How fast the tank runs in each state. Midnight is a freeze, not a slow-down. */
const PACE: Record<State, number> = { Dawn: 1, Dusk: 0.8, Eclipse: 0.42, Midnight: 0 };
/** Light in the tank: Dawn is clear emerald; the Clock's later states darken it and warm it toward gold. */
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
const UP = new THREE.Vector3(0, 1, 0);

export function Chamber({ input, pulses }: { input: SwarmInput; pulses: Pulse[] }) {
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
      // No WebGL (old GPU, or turned off in the browser): the page reads fine without the tank.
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
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#010402");
  const fog = new THREE.FogExp2("#03100a", FOG);
  scene.fog = fog;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.4;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  let distance = 21;

  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.7, 0.6, 0.62);
  composer.addPass(bloom);
  const grade = new ShaderPass(GRADE);
  composer.addPass(grade);
  const gradeU = grade.uniforms as { uTime: THREE.IUniform<number>; uFlash: THREE.IUniform<number> };
  composer.addPass(new OutputPass());

  // ---- The room and the tank ----
  // The room (floor, haze, light from above) stays put. The world inside the glass stands upright on a
  // portrait screen, so the flocks stack down a phone and a selling herd falls.
  const room = new THREE.Group();
  scene.add(room);
  const world = new THREE.Group();
  scene.add(world);

  world.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(HALF.x * 2 + 1, HALF.y * 2 + 1, HALF.z * 2 + 1)),
      new THREE.LineBasicMaterial({ color: "#2ccf72", transparent: true, opacity: 0.16 }),
    ),
  );

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: "#020604", metalness: 0.85, roughness: 0.45 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -HALF.y - 0.5;
  room.add(floor);

  const haze = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 22),
    new THREE.MeshBasicMaterial({ map: glowTexture("#0c3a23", "#010402"), transparent: true, opacity: 0.85, depthWrite: false, fog: false }),
  );
  haze.position.set(0, 1, -HALF.z - 3);
  room.add(haze);

  // Light falling through the tank's roof, as through the cover's stained glass.
  const shaftTex = shaftTexture();
  const shafts = Array.from({ length: 5 }, (_, i) => {
    const shaft = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6 + (i % 3) * 0.9, 16),
      new THREE.MeshBasicMaterial({ map: shaftTex, color: "#5dffa0", transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    );
    shaft.position.set(-7 + i * 3.6, 3, -1.5 + (i % 2) * 1.4);
    shaft.rotation.z = -0.22 + i * 0.05;
    room.add(shaft);
    return shaft;
  });

  // The gold line: the Clock at Midnight, the wall the herd stops at. It fades out above and below
  // the middle of the tank, clear of the type over it.
  const lineU = { uOn: { value: 0 }, uTime: { value: 0 } };
  const goldLine = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, HALF.y * 2 + 1),
    new THREE.ShaderMaterial({
      uniforms: lineU,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `
        uniform float uOn; uniform float uTime; varying vec2 vUv;
        void main() {
          float core = exp(-pow((vUv.x - 0.5) * 38.0, 2.0));
          float sheet = exp(-pow((vUv.x - 0.5) * 6.0, 2.0)) * 0.12;
          float fade = smoothstep(0.18, 0.4, vUv.y) * smoothstep(0.76, 0.56, vUv.y);
          float shimmer = 0.85 + 0.15 * sin(vUv.y * 40.0 + uTime * 2.0);
          gl_FragColor = vec4(vec3(1.0, 0.78, 0.38) * (core * 2.2 + sheet) * shimmer * fade * uOn, 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  goldLine.position.set(-HALF.x * 0.68, 0, 0);
  goldLine.rotation.y = 0.5;
  world.add(goldLine);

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
  world.add(warm);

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
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb;");
  };
  const shards = new THREE.InstancedMesh(shardGeo, shardMat, COUNT);
  shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shards.frustumCulled = false;
  world.add(shards);

  const school = createSchool(COUNT);
  const size = Float32Array.from({ length: COUNT }, () => 0.55 + Math.random() ** 2 * 1.2);
  const base = Array.from({ length: COUNT }, (_, i) =>
    new THREE.Color(FLOCK_TINTS[school.flockOf[i] as number] as string).lerp(CHROME, Math.random() < 0.28 ? 0.75 : Math.random() * 0.25),
  );

  // Dust in the water, for depth.
  const DUST = small ? 400 : 900;
  const dustPos = Float32Array.from({ length: DUST * 3 }, (_, n) => (Math.random() - 0.5) * ([HALF.x * 2.6, HALF.y * 2.6, HALF.z * 3][n % 3] as number));
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: "#9dffc2", size: 0.035, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  world.add(dust);

  // ---- Sizing ----
  const resize = () => {
    const w = Math.max(1, el.clientWidth);
    const h = Math.max(1, el.clientHeight);
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.resolution.set(w, h);
    camera.aspect = w / h;
    // A narrow screen steps the camera back only part of the way, so shards stay a readable size; the
    // fog thins to match, so the extra distance doesn't hide them.
    const portrait = camera.aspect < 0.9;
    world.rotation.z = portrait ? Math.PI / 2 : 0;
    distance = portrait ? 29 : 21 * Math.max(1, Math.min(1.75, Math.sqrt(1.55 / camera.aspect)));
    fog.density = FOG * (21 / distance);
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
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const v = new THREE.Vector3();
  const color = new THREE.Color();
  const headings: Heading[] = Array.from({ length: FLOCKS }, () => "idle");
  const pulse = new Float32Array(FLOCKS);
  const pulseTone: Pulse["tone"][] = Array.from({ length: FLOCKS }, () => "ok");
  const seen = new Set(live.current.pulses.map((x) => x.key)); // only trades that land while we watch
  let pace = PACE[live.current.input.state];
  let frost = live.current.input.state === "Midnight" ? 1 : 0;
  let gold = frost;
  let flash = 0;
  let lastState = live.current.input.state;
  let t = 0;
  let last = performance.now();
  let raf = 0;
  let visible = true;
  const speed = reduced ? 0.35 : 1;

  /** Writes each shard's matrix: at its place, pointing along its motion, shrunk at a current's ends. */
  const place = () => {
    const { flocks } = live.current.input;
    for (let i = 0; i < COUNT; i++) {
      const f = school.flockOf[i] as number;
      p.fromArray(school.pos, i * 3);
      v.fromArray(school.vel, i * 3);
      if (v.lengthSq() < 1e-8) v.set(0, 1, 0);
      q.setFromUnitVectors(UP, v.normalize());
      const weight = 0.6 + Math.min(0.8, (flocks[f]?.weight ?? 0.2) * 2);
      s.setScalar((size[i] as number) * weight * edgeScale(school, i, headings[f] ?? "idle"));
      m.compose(p, q, s);
      shards.setMatrixAt(i, m);
    }
    shards.instanceMatrix.needsUpdate = true;
  };

  const step = (now: number) => {
    raf = requestAnimationFrame(step);
    const dt = frameDt(now, last);
    last = now;
    if (!visible) return;
    t += dt;

    const { input, pulses } = live.current;
    for (let f = 0; f < FLOCKS; f++) headings[f] = input.flocks[f]?.heading ?? "idle";
    for (const x of pulses) {
      if (seen.has(x.key)) continue;
      seen.add(x.key);
      const f = input.flocks.findIndex((flock) => flock.agent === x.agent);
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
    // Midnight stills the tank in a few frames; leaving it, the water thaws slowly.
    pace += (PACE[input.state] - pace) * (1 - Math.exp(-dt * (midnight ? 22 : 1.6)));
    frost += ((midnight ? 1 : 0) - frost) * (1 - Math.exp(-dt * (midnight ? 9 : 0.8)));
    gold += ((midnight ? 1 : 0) - gold) * (1 - Math.exp(-dt * 5));
    flash *= Math.exp(-dt * 2.4);
    for (let f = 0; f < FLOCKS; f++) pulse[f] = (pulse[f] as number) * Math.exp(-dt * 1.4);

    // Camera: a slow breath and a little parallax, none for a reader who asked for less motion.
    const drift = reduced ? 0 : 1;
    camera.position.set(
      (Math.sin(t * 0.07) * 0.9 + pointer.x * 1.4) * drift,
      0.7 + (Math.sin(t * 0.05) * 0.35 - pointer.y * 0.8) * drift,
      distance,
    );
    camera.lookAt(0, 0, 0);

    // Light follows the Clock.
    key.intensity = 1.7 * mood.key;
    core.intensity = 16 * mood.key * (1 - 0.4 * frost) + flash * 40;
    warm.intensity = gold * 9 + mood.gold * 4;
    fog.color.lerp(color.set(mood.haze), 1 - Math.exp(-dt * 2));
    lineU.uOn.value = gold;
    lineU.uTime.value = t;
    for (const [i, shaft] of shafts.entries()) {
      (shaft.material as THREE.MeshBasicMaterial).opacity = (0.03 + 0.018 * Math.sin(t * 0.3 + i * 1.7)) * mood.key;
    }
    gradeU.uTime.value = t;
    gradeU.uFlash.value = flash;
    bloom.strength = 0.7 + flash * 1.2;
    dust.rotation.y += dt * 0.01 * pace;

    if (pace > 0.002) {
      stepSchool(school, headings, t, dt, pace * speed);
      place();
    }

    // Colour: the flock's green, frosted toward white at Midnight, flashed by a trade.
    for (let i = 0; i < COUNT; i++) {
      const f = school.flockOf[i] as number;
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
  let onScreen = true;
  const watching = new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? true;
    visible = onScreen && !document.hidden;
  });
  watching.observe(el);
  const onVisibility = () => {
    visible = onScreen && !document.hidden;
    last = performance.now();
  };
  document.addEventListener("visibilitychange", onVisibility);

  place(); // the first frame, so a page that opens at Midnight (frozen) isn't empty
  raf = requestAnimationFrame(step);

  return () => {
    cancelAnimationFrame(raf);
    sizing.disconnect();
    watching.disconnect();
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
