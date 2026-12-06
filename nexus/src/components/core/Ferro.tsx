"use client";

/**
 * The hero: a core of ferrofluid with the herd circling it.
 *
 * The core is a ball of black liquid metal with a crown of spikes where a slowly turning magnetic pole
 * pulls on it. The Clock's state and the herd's live selling set how tall and sharp the crown stands:
 * lowest at Dawn, taller at Dusk and Eclipse. At Midnight it stands hard, the liquid stops moving and the
 * tips burn crimson.
 *
 * The herd is a swarm of small steel beads round the core. Every fourteen seconds a headline lands: a
 * shockwave leaves the core, the beads dump downward as one, and the halt catches them.
 * They freeze where they are, the ones that reached the floor light it up, and after a hold they're
 * let back into their orbits. While the real Clock is at Midnight they stay frozen, wherever they are.
 *
 * The same scene is the loader. The core swells from a small drop and its crown rises while the camera
 * swings slowly round it. Each real read that comes back from Hedera draws a ring of light round it and
 * flares the spike tips, and the beads and droplets drift in. Once the Clock has been read, a shockwave
 * goes out and the core grows into the hero, in the same place.
 */
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { State } from "@/lib/states";
import { ferroShader, floorFragment, floorVertex } from "./shaders";
import { CRIMSON, EMERALD, falloff, Studio, seeded } from "./studio";

export interface FerroProps {
  state: State | undefined;
  /** Agents selling inside the Clock's herd window, read live. */
  selling: number | undefined;
  /** False while the loader is up; the scene grows into the hero when it turns true. */
  ready: boolean;
  /** The loader's real reads, 0 to 1. */
  progress: number;
}

/** How the liquid stands, and how fast the herd circles, in each state. */
const MOOD: Record<State, { spike: number; sharp: number; wobble: number; flow: number; speed: number }> = {
  Dawn: { spike: 0.6, sharp: 1.9, wobble: 0.012, flow: 0.26, speed: 1 },
  Dusk: { spike: 0.7, sharp: 2.1, wobble: 0.013, flow: 0.36, speed: 1.2 },
  Eclipse: { spike: 0.8, sharp: 2.4, wobble: 0.012, flow: 0.5, speed: 1.45 },
  Midnight: { spike: 1, sharp: 2.9, wobble: 0, flow: 0, speed: 0 },
};

// The stampede, in seconds from the start of each cycle: calm, the headline's pulse, the dump, the halt,
// the hold, the release.
const CYCLE = 14;
const PULSE_AT = 6.4;
const DROP_AT = 7;
const HALT = 1.25;
const HOLD = 4.4;
const RELEASE = 2.4;
/** The first headline lands this long after the hero appears. */
const FIRST_AFTER = 4;

const SHARDS = 1400;
const GLOWING = Math.ceil(SHARDS / 4);
/** The herd's mean orbit plane; the headline's shockwave runs through it. */
const BAND = new THREE.Vector3(0.22, 1, 0.34).normalize();
const BAND_TILT = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), BAND);
const FLOOR_Y = -2.9;
const DOWN = new THREE.Vector3(0.14, -1, 0.12).normalize();

const smooth = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};
const glide = (t: number) => {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
};
const damp = THREE.MathUtils.damp;

interface Live {
  state: State;
  selling: number;
  ready: boolean;
  readyAt: number;
  progress: number;
  /** The loader's progress as shown: eased toward the real reads, never ahead of them. */
  shown: number;
  heat: number;
  color: THREE.Color;
  /** Liquid time and herd time: both slow to a stop at Midnight. */
  flow: number;
  flowRate: number;
  orbit: number;
  speed: number;
  spike: number;
  sharp: number;
  wobble: number;
  /** When the current stampede began, or -1; the herd's orbit time when it dumped; the next one's start. */
  cycleAt: number;
  dropOrbit: number;
  nextCycle: number;
  /** Seconds since the dump began, or -1 outside one. */
  drop: number;
  pulse: number;
  /** Seconds since the last shockwave left the core (a headline, or the Clock read), or -1. */
  wave: number;
  waveAt: number;
  /** When each read's ring began to draw, or -1; and the flare the newest read put on the spike tips. */
  reads: number[];
  readFlare: number;
  bump: number;
  flash: number;
}

// ---------------------------------------------------------------------------------------------
// The liquid

function Fluid({ live }: { live: RefObject<Live> }) {
  const { geometry, material, uniforms } = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 88);
    g.deleteAttribute("normal");
    g.deleteAttribute("uv");
    const merged = mergeVertices(g);
    g.dispose();
    merged.computeVertexNormals();
    merged.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.6);
    const u = {
      uFlow: { value: 0 },
      uSpike: { value: 0.1 },
      uSharp: { value: 1.7 },
      uWobble: { value: 0.05 },
      uGlow: { value: 0 },
      uGlowColor: { value: EMERALD.clone() },
      uPole: { value: new THREE.Vector3(0, 1, 0) },
    };
    // Black and glassy, as ferrofluid is: the light lives in the reflections.
    const m = new THREE.MeshPhysicalMaterial({
      color: "#030405",
      metalness: 0.35,
      roughness: 0.07,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.35,
      emissive: "#000000",
    });
    m.onBeforeCompile = ferroShader(u);
    m.customProgramCacheKey = () => "ferro";
    return { geometry: merged, material: m, uniforms: u };
  }, []);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  const mesh = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const l = live.current;
    // The pole sits up and toward the viewer, and drifts slowly round, so the crown leans and turns.
    const a = l.flow * 0.22;
    uniforms.uPole.value.set(0.42 * Math.sin(a), 0.78, 0.42 * Math.cos(a) + 0.18).normalize();
    // While loading it swells from a small drop to full size.
    mesh.current?.scale.setScalar(0.7 + 0.65 * glide(l.shown));
    uniforms.uFlow.value = l.flow;
    uniforms.uSpike.value = l.spike;
    uniforms.uSharp.value = l.sharp;
    uniforms.uWobble.value = l.wobble;
    uniforms.uGlowColor.value.copy(EMERALD).lerp(CRIMSON, Math.max(l.heat, l.flash));
    uniforms.uGlow.value = (0.5 + 1.6 * l.bump + 3 * l.flash + 1.6 * l.heat + 3 * l.readFlare) * smooth(l.shown * 1.4 + l.readFlare);
  });

  return <mesh ref={mesh} geometry={geometry} material={material} />;
}

/** Loose drops of the same liquid: they spiral in while loading, then hang close and kiss the surface. */
function Droplets({ live }: { live: RefObject<Live> }) {
  const drops = useMemo(() => {
    const rand = seeded(31);
    return Array.from({ length: 11 }, () => ({
      size: 0.035 + rand() * 0.075,
      phase: rand() * Math.PI * 2,
      tilt: (rand() - 0.5) * 1.6,
      near: 1.62 + rand() * 0.45,
      far: 4 + rand() * 3,
      rate: 0.12 + rand() * 0.18,
      bob: rand() * 6,
    }));
  }, []);
  const material = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: "#050607", metalness: 0.62, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.8 }),
    [],
  );
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 48, 32), []);
  useEffect(
    () => () => {
      material.dispose();
      geometry.dispose();
    },
    [material, geometry],
  );
  const refs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const l = live.current;
    const t = clock.elapsedTime;
    const inward = glide(l.shown);
    drops.forEach((d, i) => {
      const m = refs.current[i];
      if (!m) return;
      const a = d.phase + t * d.rate * (0.3 + l.speed * 0.7) * (1 + (1 - inward) * 2);
      const r = THREE.MathUtils.lerp(d.far, d.near + 0.1 * Math.sin(t * 0.7 + d.bob), inward);
      m.position.set(Math.cos(a) * r, Math.sin(a) * r * Math.sin(d.tilt) + 0.25 * Math.sin(t * 0.5 + d.bob), Math.sin(a) * r * Math.cos(d.tilt));
      // Small while far out, full size once they settle.
      m.scale.setScalar(d.size * (0.4 + 0.6 * inward));
    });
  });

  return drops.map((d, i) => (
    <mesh
      key={d.phase}
      ref={(el) => {
        refs.current[i] = el;
      }}
      geometry={geometry}
      material={material}
    />
  ));
}

// ---------------------------------------------------------------------------------------------
// The herd

interface Bead {
  u: THREE.Vector3;
  v: THREE.Vector3;
  radius: number;
  phase: number;
  omega: number;
  seed: number;
  size: number;
  spin: number;
  /** Where it comes from while loading, as a multiple of its orbit. */
  far: number;
  /** The loader's progress at which it arrives. */
  arrive: number;
  /** Its own line down, its pull, and how high off the floor it lands. */
  fall: THREE.Vector3;
  pull: number;
  rest: number;
}

function Herd({ live }: { live: RefObject<Live> }) {
  const { shards, geometry, material, glow } = useMemo(() => {
    const rand = seeded(47);
    const list: Bead[] = [];
    for (let i = 0; i < SHARDS; i++) {
      const n = BAND.clone()
        .add(new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.7))
        .normalize();
      const u = new THREE.Vector3().crossVectors(n, Math.abs(n.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0)).normalize();
      const v = new THREE.Vector3().crossVectors(n, u);
      const radius = 1.95 + 1.6 * rand() ** 1.3;
      list.push({
        u,
        v,
        radius,
        phase: rand() * Math.PI * 2,
        // One swarm turning one way, a little faster nearer the core, so it shears slowly like a galaxy.
        omega: (0.16 + 0.06 * rand()) / radius ** 0.7,
        seed: rand(),
        size: 0.65 + 0.7 * rand(),
        spin: 0.3 + rand() * 0.9,
        far: 2.2 + rand() * 3.5,
        arrive: rand() * 0.88,
        fall: DOWN.clone()
          .add(new THREE.Vector3((rand() - 0.5) * 0.3, 0, (rand() - 0.5) * 0.3))
          .normalize(),
        pull: 2.6 + rand() * 3.2,
        rest: 0.02 + rand() * 0.1,
      });
    }
    // A small faceted bead of steel: it catches the light softly as it tumbles.
    const g = new THREE.IcosahedronGeometry(0.024, 0);
    const m = new THREE.MeshPhysicalMaterial({
      color: "#8f999d",
      metalness: 1,
      roughness: 0.38,
      flatShading: true,
      emissive: EMERALD.clone(),
      emissiveIntensity: 0,
      envMapIntensity: 0.9,
    });
    // One bead in four carries its own light, so the swarm glimmers.
    const lit = new THREE.MeshBasicMaterial({ color: EMERALD.clone(), toneMapped: false });
    return { shards: list, geometry: g, material: m, glow: lit };
  }, []);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      glow.dispose();
    },
    [geometry, material, glow],
  );

  const mesh = useRef<THREE.InstancedMesh>(null);
  const glowing = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(
    () => ({
      o: new THREE.Object3D(),
      pos: new THREE.Vector3(),
      tan: new THREE.Vector3(),
      p0: new THREE.Vector3(),
      t0: new THREE.Vector3(),
      axis: new THREE.Vector3(),
    }),
    [],
  );

  useFrame(() => {
    const m = mesh.current;
    const gm = glowing.current;
    if (!m || !gm) return;
    const l = live.current;
    const { o, pos, tan, p0, t0, axis } = tmp;

    const at = (s: Bead, time: number, outPos: THREE.Vector3, outTan: THREE.Vector3) => {
      const a = s.phase + s.omega * time;
      // A slow density wave, so the swarm thickens and thins as it turns.
      const r = s.radius * (1 + 0.045 * Math.sin(a * 2 + time * 0.2 + s.seed * 5));
      const c = Math.cos(a);
      const sn = Math.sin(a);
      outPos.copy(s.u).multiplyScalar(c * r).addScaledVector(s.v, sn * r);
      outPos.y += Math.sin(time * 0.45 + s.seed * 30) * 0.035;
      outTan.copy(s.u).multiplyScalar(-sn).addScaledVector(s.v, c);
    };

    shards.forEach((s, i) => {
      at(s, l.orbit, pos, tan);

      if (l.drop >= 0) {
        // Where it was when the herd turned, and how far it fell before the halt stopped it.
        at(s, l.dropOrbit, p0, t0);
        const fell = Math.min(l.drop, HALT);
        const toFloor = Math.max(0, (p0.y - FLOOR_Y - s.rest) / -s.fall.y);
        const frozen = p0.addScaledVector(s.fall, Math.min(0.5 * s.pull * fell * fell, toFloor));
        // Released, each one eases back to where its orbit has got to.
        if (l.drop < HOLD) pos.copy(frozen);
        else pos.lerpVectors(frozen, pos, glide((l.drop - HOLD) / RELEASE));
      }

      // While loading, each bead drifts in from further out once its share of the reads is in.
      const here = glide((l.shown - s.arrive) / 0.32);
      pos.multiplyScalar(1 + (1 - here) * s.far);

      // Tumbling on its own axis; frozen with the rest at the halt and at Midnight.
      o.position.copy(pos);
      axis.copy(s.u).add(s.v).normalize();
      o.quaternion.setFromAxisAngle(axis, s.seed * 6.28 + l.orbit * s.spin * 2);
      o.scale.setScalar(s.size * here * (i % 4 === 0 ? 0.75 : 1));
      o.updateMatrix();
      if (i % 4 === 0) gm.setMatrixAt(i / 4, o.matrix);
      else m.setMatrixAt(i - Math.floor(i / 4) - 1, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    gm.instanceMatrix.needsUpdate = true;
    glow.color.copy(EMERALD).lerp(CRIMSON, Math.max(l.heat, l.flash > 0.02 ? 1 : 0)).multiplyScalar(1.1 + 0.9 * l.bump + 2 * l.flash);

    // Emerald as the herd turns on the headline, a crimson flash at the halt, a low crimson at Midnight.
    const turning = l.drop < 0 ? smooth(l.pulse / 0.6) * 0.12 : l.drop < HALT ? 0.12 + 0.18 * (l.drop / HALT) : 0;
    material.emissive.copy(EMERALD).lerp(CRIMSON, Math.max(l.heat, l.flash > 0.02 ? 1 : 0));
    material.emissiveIntensity = l.pulse >= 0 ? turning + 1.6 * l.flash : 0;
    if (l.heat > 0.5) material.emissiveIntensity = Math.max(material.emissiveIntensity, 0.35 * l.heat);
  });

  return (
    <>
      <instancedMesh ref={mesh} args={[geometry, material, SHARDS - GLOWING]} frustumCulled={false} />
      <instancedMesh ref={glowing} args={[geometry, glow, GLOWING]} frustumCulled={false} />
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// The halt, the headline's pulse, and the room

function Floor({ live }: { live: RefObject<Live> }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: floorVertex,
        fragmentShader: floorFragment,
        uniforms: { uColor: { value: CRIMSON.clone() }, uFlash: { value: 0 }, uRipple: { value: 0 }, uHum: { value: 0 } },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => {
    const l = live.current;
    const u = material.uniforms;
    u.uFlash!.value = l.flash * 1.6;
    u.uRipple!.value = l.drop >= HALT ? (l.drop - HALT) * 0.55 : 0;
    // At Midnight the floor stays faintly lit: the halt is holding.
    u.uHum!.value = 0.09 * l.heat;
  });
  return (
    <mesh position={[0, FLOOR_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} material={material}>
      <planeGeometry args={[9, 9]} />
    </mesh>
  );
}

/** A thin shockwave leaving the core through the herd's plane: when a headline lands, and when the Clock is read. */
function Pulse({ live }: { live: RefObject<Live> }) {
  const ref = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({ color: EMERALD.clone().multiplyScalar(1.8), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => {
    const m = ref.current;
    if (!m) return;
    const p = live.current.wave;
    const k = p >= 0 && p < 1.6 ? p / 1.6 : -1;
    m.visible = k >= 0;
    if (k < 0) return;
    m.scale.setScalar(1.5 + 3.4 * (1 - (1 - k) ** 3));
    material.opacity = 0.55 * (1 - k) ** 2;
  });
  return (
    <mesh ref={ref} material={material} visible={false} quaternion={BAND_TILT}>
      <ringGeometry args={[0.992, 1, 192]} />
    </mesh>
  );
}

/** One ring per read the loader makes, each at its own tilt, drawn round the core as that read lands. */
const READ_RINGS = [
  { radius: 2.1, tilt: new THREE.Euler(1.25, 0.2, 0) },
  { radius: 2.35, tilt: new THREE.Euler(0.85, -0.65, 0.3) },
  { radius: 2.6, tilt: new THREE.Euler(1.75, 0.55, -0.25) },
] as const;

const ringVertex = /* glsl */ `
varying float vAlong;
void main() {
  vAlong = uv.x;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
// Drawn up to uArc, brightest at the head, like a line being scribed.
const ringFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uArc;
uniform float uAlpha;
varying float vAlong;
void main() {
  if (vAlong > uArc) discard;
  float head = smoothstep(uArc - 0.06, uArc, vAlong);
  gl_FragColor = vec4(uColor * (0.45 + 2.6 * head) * uAlpha, 1.0);
}
`;

function Rings({ live }: { live: RefObject<Live> }) {
  const rings = useMemo(
    () =>
      READ_RINGS.map(({ radius }) => ({
        geometry: new THREE.TorusGeometry(radius, 0.0045, 6, 360),
        material: new THREE.ShaderMaterial({
          vertexShader: ringVertex,
          fragmentShader: ringFragment,
          uniforms: { uColor: { value: EMERALD.clone() }, uArc: { value: 0 }, uAlpha: { value: 0 } },
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        }),
      })),
    [],
  );
  useEffect(
    () => () => {
      for (const r of rings) {
        r.geometry.dispose();
        r.material.dispose();
      }
    },
    [rings],
  );
  const refs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame(({ clock }) => {
    const l = live.current;
    const t = clock.elapsedTime;
    // Once the page opens they widen and fade into the herd.
    const gone = l.ready ? smooth((t - l.readyAt) / 1.3) : 0;
    rings.forEach((r, k) => {
      const m = refs.current[k];
      const start = l.reads[k] ?? -1;
      if (!m) return;
      m.visible = start >= 0 && gone < 1;
      if (!m.visible) return;
      const u = r.material.uniforms;
      u.uArc!.value = glide((t - start) / 1.5) * 1.001;
      u.uAlpha!.value = (1 - gone) * 0.9;
      (u.uColor!.value as THREE.Color).copy(l.color);
      m.scale.setScalar(1 + 0.35 * gone);
      m.rotation.z = (READ_RINGS[k]?.tilt.z ?? 0) + t * 0.12 * (k % 2 ? -1 : 1);
    });
  });

  return rings.map((r, k) => (
    <mesh
      key={READ_RINGS[k]?.radius}
      ref={(el) => {
        refs.current[k] = el;
      }}
      geometry={r.geometry}
      material={r.material}
      rotation={READ_RINGS[k]?.tilt}
      visible={false}
    />
  ));
}

function Halo({ live }: { live: RefObject<Live> }) {
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ map: falloff(), color: EMERALD.clone(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    [],
  );
  useEffect(
    () => () => {
      material.map?.dispose();
      material.dispose();
    },
    [material],
  );
  useFrame(() => {
    const l = live.current;
    material.color.copy(l.color);
    material.opacity = (0.035 + 0.035 * l.bump) * smooth(l.shown * 1.5);
  });
  return (
    <mesh position={[0, 0, -1.9]} material={material}>
      <planeGeometry args={[11, 11]} />
    </mesh>
  );
}

/** Fine dust drifting in the light. */
function Dust() {
  const ref = useRef<THREE.Points>(null);
  const { geometry, material } = useMemo(() => {
    const n = 380;
    const pos = new Float32Array(n * 3);
    const rand = seeded(11);
    for (let i = 0; i < n; i++) {
      const r = 1.6 + rand() * 4.4;
      const a = rand() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (rand() - 0.5) * 6;
      pos[i * 3 + 2] = Math.sin(a) * r - 1.5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ size: 0.02, color: "#7fe7c1", map: falloff(), transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending });
    return { geometry: g, material: m };
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.map?.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.elapsedTime * 0.015;
      ref.current.position.y = Math.sin(clock.elapsedTime * 0.2) * 0.15;
    }
  });
  return <points ref={ref} geometry={geometry} material={material} />;
}

// ---------------------------------------------------------------------------------------------
// Direction: one place works out the state, the stampede and where the whole thing stands.

function Scene({ state, selling, ready, progress }: FerroProps) {
  const live = useRef<Live>({
    state: state ?? "Dawn",
    selling: 0,
    ready,
    readyAt: 0,
    progress,
    shown: 0,
    heat: 0,
    color: EMERALD.clone(),
    flow: 0,
    flowRate: MOOD.Dawn.flow,
    orbit: 0,
    speed: 1,
    spike: MOOD.Dawn.spike,
    sharp: MOOD.Dawn.sharp,
    wobble: MOOD.Dawn.wobble,
    cycleAt: -1,
    dropOrbit: 0,
    nextCycle: Number.POSITIVE_INFINITY,
    drop: -1,
    pulse: -1,
    wave: -1,
    waveAt: -100,
    reads: [-1, -1, -1],
    readFlare: 0,
    bump: 0,
    flash: 0,
  });
  const root = useRef<THREE.Group>(null);
  const rims = [useRef<THREE.PointLight>(null), useRef<THREE.PointLight>(null)];
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  useFrame(({ clock, viewport, camera }, rawDt) => {
    const l = live.current;
    const dt = Math.min(rawDt, 1 / 20);
    const t = clock.elapsedTime;
    if (state) l.state = state;
    l.selling = selling ?? 0;
    l.progress = progress;
    if (ready && !l.ready) {
      l.readyAt = t;
      l.waveAt = t;
      l.nextCycle = t + FIRST_AFTER - PULSE_AT;
    }
    l.ready = ready;

    // A ring for each read that has come back, at least 0.9 s apart, so they draw one after another.
    const came = Math.round(l.progress * READ_RINGS.length);
    for (let k = 0; k < came; k++) {
      const prev = k > 0 ? (l.reads[k - 1] ?? -1) : -1;
      if ((l.reads[k] ?? -1) < 0 && (k === 0 || (prev >= 0 && t >= prev + 0.9))) {
        l.reads[k] = Math.max(t, 0.4);
        l.readFlare = 1;
      }
    }
    l.readFlare = damp(l.readFlare, 0, 2.2, dt);

    // The loader's progress never runs ahead of the reads, and takes at least a moment to fill.
    l.shown = damp(l.shown, l.ready ? 1 : Math.min(l.progress, t / 3.4), 1.5, dt);

    const midnight = l.state === "Midnight";
    const mood = MOOD[l.state];
    l.heat = damp(l.heat, midnight ? 1 : 0, 2, dt);

    // The stampede. A new one starts only while the market runs; one already running plays out.
    if (l.cycleAt >= 0 && t - l.cycleAt >= CYCLE) l.cycleAt = -1;
    if (l.cycleAt < 0 && l.ready && !midnight && t >= l.nextCycle) {
      l.cycleAt = t;
      l.nextCycle = t + CYCLE;
    }
    const into = l.cycleAt >= 0 ? t - l.cycleAt : -1;
    const pulse = into >= PULSE_AT ? into - PULSE_AT : -1;
    if (pulse >= 0 && l.pulse < 0) l.waveAt = t;
    l.pulse = pulse;
    l.wave = t - l.waveAt < 1.6 ? t - l.waveAt : -1;
    const drop = into >= DROP_AT && into < DROP_AT + HOLD + RELEASE ? into - DROP_AT : -1;
    if (drop >= 0 && l.drop < 0) l.dropOrbit = l.orbit;
    l.drop = drop;
    l.flash = drop >= HALT ? Math.exp(-(drop - HALT) * 1.5) : 0;
    const bump =
      l.pulse < 0 ? 0 : drop < 0 ? smooth(l.pulse / 0.6) * 0.35 : drop < HALT ? 0.35 + 0.65 * (drop / HALT) : drop < HOLD ? 1 : 1 - glide((drop - HOLD) / RELEASE);
    l.bump = damp(l.bump, bump, 6, dt);

    // The liquid answers the state, the live herd and the stampede; it stiffens and stops at Midnight.
    l.spike = damp(l.spike, (mood.spike + 0.035 * l.selling + 0.26 * l.bump) * (0.25 + 0.75 * l.shown), 3, dt);
    l.sharp = damp(l.sharp, mood.sharp + 0.6 * l.bump, 3, dt);
    l.wobble = damp(l.wobble, mood.wobble, 2, dt);
    l.flowRate = damp(l.flowRate, mood.flow + 0.5 * l.bump * (midnight ? 0 : 1), 2, dt);
    l.flow += dt * l.flowRate;
    l.speed = damp(l.speed, mood.speed, midnight ? 1.6 : 1, dt);
    // Frozen at the halt: the flock's clock stops while it hangs.
    const held = drop >= 0 && drop < HOLD ? 0 : 1;
    l.orbit += dt * l.speed * held;
    l.color.copy(EMERALD).lerp(CRIMSON, Math.max(l.heat, l.flash));

    // The loader's small core grows into the hero's, in the same place, a little higher.
    const place = l.ready ? glide((t - l.readyAt) / 2.4) : 0;
    const wide = viewport.aspect > 1.15;
    const p = pointer.current;
    p.x = damp(p.x, p.tx, 2.5, dt);
    p.y = damp(p.y, p.ty, 2.5, dt);
    const scrolled = Math.min(1.2, window.scrollY / window.innerHeight);
    const g = root.current;
    if (g) {
      const loading = Math.min(0.82, viewport.height / 8.6);
      const hero = Math.min(1.05, viewport.height / 7.6, viewport.width / 9.6);
      g.scale.setScalar(THREE.MathUtils.lerp(loading, hero, place));
      g.position.x = 0;
      g.position.y = THREE.MathUtils.lerp(viewport.height * 0.06, viewport.height * (wide ? 0.17 : 0.27), place) + scrolled * 1.6 + Math.sin(t * 0.6) * 0.04;
      g.rotation.x = 0.16 + p.y * 0.14 + scrolled * 0.4;
      // While loading the camera swings slowly round to the front as the reads land.
      g.rotation.y = -0.25 + p.x * 0.22 - scrolled * 0.2 - 1.1 * (1 - glide(l.shown));
    }
    camera.lookAt(0, 0, 0);

    for (const r of rims) {
      if (r.current) {
        r.current.color.copy(l.color);
        r.current.intensity = (1.5 + 4 * l.bump + 22 * l.flash + 3 * l.heat) * smooth(l.shown * 1.3);
      }
    }
  });

  return (
    <>
      <color attach="background" args={["#060708"]} />
      <ambientLight intensity={0.06} />
      <directionalLight position={[-4, 6, 6]} intensity={0.8} />
      <Studio />
      <group ref={root}>
        <pointLight ref={rims[0]} position={[-2.8, 2.2, -1.6]} distance={9} decay={1.6} />
        <pointLight ref={rims[1]} position={[2.6, -1.6, -1.8]} distance={9} decay={1.6} />
        {/* A cold backlight, so every spike stands out against the dark. */}
        <pointLight position={[0.4, 1.8, -2.6]} color="#dfe9ff" intensity={7} distance={8} decay={1.4} />
        <Halo live={live} />
        <Fluid live={live} />
        <Droplets live={live} />
        <Herd live={live} />
        <Pulse live={live} />
        <Rings live={live} />
        <Floor live={live} />
      </group>
      <Dust />
      <EffectComposer multisampling={2}>
        <Bloom mipmapBlur intensity={1} luminanceThreshold={0.9} luminanceSmoothing={0.25} radius={0.75} />
        <ToneMapping mode={ToneMappingMode.AGX} />
      </EffectComposer>
    </>
  );
}

export default function Ferro(props: FerroProps) {
  const box = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const [visible, setVisible] = useState(true);

  // Draw only while the hero is on screen and the tab is showing.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(!!e?.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    const onVis = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div ref={box} className="absolute inset-0" aria-hidden>
      <Canvas
        flat
        frameloop={onScreen && visible ? "always" : "never"}
        dpr={[1, 1.5]}
        camera={{ fov: 30, near: 0.1, far: 60, position: [0, 0, 10.5] }}
        gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      >
        <Scene {...props} />
      </Canvas>
    </div>
  );
}
