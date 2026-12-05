"use client";

/**
 * The Pool: one 3D scene behind the whole page. It eases toward whatever Look the page hands it
 * (a story chapter, or the live Clock) and never decides anything itself: streams follow agents'
 * sides, sparks fire only for refusals the page reports, the hatch follows the Clock's state.
 *
 * All procedural: machined titanium from canvas-drawn brushing, liquid and ice from one shader,
 * light from Lightformers. Nothing to download.
 */
import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Look, Tint } from "@/lib/look";
import { POOL_RADIUS, floorFragment, funnel, liquidFragment, liquidVertex, worldVertex } from "./shaders";

export interface Stage {
  look: Look;
  /** Agents (by index) whose trade the Clock just refused: each gets a burst of sparks at its channel. */
  sparks: number[];
  /** Called once each time the hatch slams. */
  onStrike?: () => void;
}

export interface RimLabel {
  persona: string;
  status: string;
  tone: "calm" | "sell" | "buy" | "refused";
}

export interface JudgeTone {
  tone: "decoy" | "real" | "abstain" | "standby";
}

interface Props {
  stage: RefObject<Stage>;
  labels: RimLabel[];
  judges: JudgeTone[];
}

const R = POOL_RADIUS;
const TINT: Record<Tint, THREE.Color> = { emerald: new THREE.Color("#10B981"), amber: new THREE.Color("#F59E0B"), crimson: new THREE.Color("#EF4444") };
const SELL = new THREE.Color("#F7A928");
const BUY = new THREE.Color("#34D399");
const CALM = new THREE.Color("#1FA97A");
const CRIMSON = new THREE.Color("#EF4444");
const JUDGE: Record<JudgeTone["tone"], string> = { decoy: "#EF4444", real: "#34D399", abstain: "#F59E0B", standby: "#2f8f6c" };

/** The channels sit evenly round the rim, the first at the back. */
const spoutAngle = (i: number) => -Math.PI / 2 + (i * Math.PI * 2) / 5 + 0.3;

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D) => void, color = false): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  draw(canvas.getContext("2d") as CanvasRenderingContext2D);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  return t;
}

/** Concentric lathe brushing, for the rim's roughness. */
const brushed = () =>
  canvasTexture(512, (g) => {
    g.fillStyle = "#7a7a7a";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1600; i++) {
      const v = 90 + Math.floor(Math.random() * 80);
      g.strokeStyle = `rgba(${v},${v},${v},${0.15 + Math.random() * 0.3})`;
      g.lineWidth = 0.5 + Math.random();
      const a = Math.random() * Math.PI * 2;
      g.beginPath();
      g.arc(256, 256, Math.random() * 362, a, a + 0.4 + Math.random() * 3);
      g.stroke();
    }
  });

const glow = () =>
  canvasTexture(
    64,
    (g) => {
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.3, "rgba(255,255,255,0.5)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
    },
    true,
  );

function ring(outer: number, inner: number): THREE.Shape {
  const s = new THREE.Shape();
  s.absarc(0, 0, outer, 0, Math.PI * 2, false);
  const h = new THREE.Path();
  h.absarc(0, 0, inner, 0, Math.PI * 2, true);
  s.holes.push(h);
  return s;
}

/** The scene's eased state: what the look asks for, reached smoothly. */
interface Live {
  drain: number;
  freeze: number;
  crack: number;
  judges: number;
  alarm: number;
  labels: number;
  tint: THREE.Color;
  hatchY: number;
  hatchV: number;
  power: number[];
  tone: ("calm" | "sell" | "buy")[];
  shake: number;
  wave: number;
  aberration: number;
}

/** Height of the hatch for a gate value: out of sight, lowered in warning, lifted a crack, shut. */
function hatchHeight(gate: number): number {
  const knots: [number, number][] = [
    [0, 9.5],
    [0.35, 3.2],
    [0.85, 0.62],
    [1, 0.16],
  ];
  for (let i = 1; i < knots.length; i++) {
    const [g1, y1] = knots[i] as [number, number];
    const [g0, y0] = knots[i - 1] as [number, number];
    if (gate <= g1) return y0 + ((gate - g0) / (g1 - g0)) * (y1 - y0);
  }
  return 0.16;
}

function Basin({ live }: { live: RefObject<Live> }) {
  const map = useMemo(brushed, []);
  const rim = useMemo(() => {
    const t = map.clone();
    t.repeat.set(1 / (2 * (R + 0.7)), 1 / (2 * (R + 0.7)));
    t.offset.set(0.5, 0.5);
    t.needsUpdate = true;
    return t;
  }, [map]);
  const glowRing = useRef<THREE.MeshBasicMaterial>(null);
  const ticks = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const o = new THREE.Object3D();
    if (!ticks.current) return;
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const rr = R + 0.38;
      o.position.set(Math.cos(a) * rr, 0.36, Math.sin(a) * rr);
      o.rotation.set(0, -a, 0);
      o.updateMatrix();
      ticks.current.setMatrixAt(i, o.matrix);
    }
    ticks.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(() => {
    if (glowRing.current) glowRing.current.color.copy(live.current.tint).multiplyScalar(1.6 + live.current.alarm);
  });

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
        <extrudeGeometry args={[ring(R + 0.72, R - 0.02), { depth: 0.3, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4, curveSegments: 160 }]} />
        <meshStandardMaterial color="#b3c0ba" metalness={0.92} roughness={0.24} roughnessMap={rim} />
      </mesh>
      {/* The wall the liquid sits in */}
      <mesh position-y={-0.7}>
        <cylinderGeometry args={[R + 0.01, R - 0.3, 1.5, 128, 1, true]} />
        <meshStandardMaterial color="#0c1210" metalness={0.8} roughness={0.5} side={THREE.BackSide} />
      </mesh>
      {/* Outer skirt down to the floor */}
      <mesh position-y={-0.66}>
        <cylinderGeometry args={[R + 0.74, R + 0.95, 1.4, 128, 1, true]} />
        <meshStandardMaterial color="#1a2320" metalness={0.9} roughness={0.38} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position-y={0.1}>
        <torusGeometry args={[R + 0.02, 0.022, 8, 220]} />
        <meshBasicMaterial ref={glowRing} toneMapped={false} />
      </mesh>
      <instancedMesh ref={ticks} args={[undefined, undefined, 96]}>
        <boxGeometry args={[0.22, 0.025, 0.02]} />
        <meshStandardMaterial color="#59675f" metalness={0.9} roughness={0.3} />
      </instancedMesh>
    </group>
  );
}

function Liquid({ live }: { live: RefObject<Live> }) {
  const geometry = useMemo(() => new THREE.RingGeometry(0.02, R, 240, 96), []);
  // The material is built here, not as JSX: given `uniforms` as a prop, R3F gives the material its own
  // copy, and writes to this object would never reach the GPU. The constructor keeps this one.
  const { uniforms, material } = useMemo(() => {
    const uniforms = {
      uTime: { value: 0 },
      uDrain: { value: 0 },
      uFreeze: { value: 0 },
      uCrack: { value: 0 },
      uAlarm: { value: 0 },
      uGlow: { value: 1 },
      uTint: { value: new THREE.Color("#10B981") },
      uAlarmColor: { value: new THREE.Color("#EF4444") },
    };
    return { uniforms, material: new THREE.ShaderMaterial({ vertexShader: liquidVertex, fragmentShader: liquidFragment, uniforms }) };
  }, []);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ clock }) => {
    const l = live.current;
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uDrain.value = l.drain;
    uniforms.uFreeze.value = l.freeze;
    uniforms.uCrack.value = l.crack;
    uniforms.uAlarm.value = l.alarm;
    uniforms.uTint.value.copy(l.tint);
  });
  return (
    <mesh geometry={geometry} rotation-x={-Math.PI / 2} position-y={-0.02}>
      <primitive object={material} attach="material" />
    </mesh>
  );
}

/** The hatch over the drain: a machined octagonal plug on a piston, with a seam that burns the state's colour. */
function Hatch({ live, stage }: { live: RefObject<Live>; stage: RefObject<Stage> }) {
  const group = useRef<THREE.Group>(null);
  const seam = useRef<THREE.MeshBasicMaterial>(null);
  const struck = useRef(false);
  const map = useMemo(brushed, []);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const l = live.current;
    const target = hatchHeight(stage.current.look.gate);
    const slam = target < 0.3;
    // Shut is a slam: stiff and underdamped, so it bounces once on the drain.
    const [k, c] = slam ? [520, 15] : [24, 9.5];
    l.hatchV += (-k * (l.hatchY - target) - c * l.hatchV) * dt;
    l.hatchY += l.hatchV * dt;
    if (slam && !struck.current && l.hatchY < 0.34 && l.hatchV < -1) {
      struck.current = true;
      l.shake = 1;
      l.wave = 0.001;
      l.aberration = 1;
      stage.current.onStrike?.();
    }
    if (!slam && l.hatchY > 1) struck.current = false;
    if (group.current) {
      group.current.position.y = l.hatchY;
      group.current.visible = l.hatchY < 9;
    }
    if (seam.current) {
      const t = clock.elapsedTime;
      seam.current.color.copy(l.tint).multiplyScalar(stage.current.look.gate > 0.95 ? 2.4 + Math.sin(t * 7) * 0.6 : 1.6 + Math.sin(t * 3) * 0.4);
    }
  });

  return (
    <group ref={group} position-y={9.5}>
      <mesh position-y={0.2}>
        <cylinderGeometry args={[1.05, 1.12, 0.42, 8]} />
        <meshStandardMaterial color="#8d9a94" metalness={0.95} roughness={0.26} roughnessMap={map} />
      </mesh>
      <mesh position-y={0.45}>
        <cylinderGeometry args={[0.72, 0.9, 0.16, 8]} />
        <meshStandardMaterial color="#5f6c66" metalness={0.95} roughness={0.3} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        return (
          <mesh key={a} position={[Math.cos(a) * 0.93, 0.43, Math.sin(a) * 0.93]}>
            <cylinderGeometry args={[0.05, 0.05, 0.06, 12]} />
            <meshStandardMaterial color="#c8d2cd" metalness={1} roughness={0.15} />
          </mesh>
        );
      })}
      <mesh position-y={-0.02} rotation-x={Math.PI / 2}>
        <torusGeometry args={[1.1, 0.03, 8, 8]} />
        <meshBasicMaterial ref={seam} toneMapped={false} />
      </mesh>
      {/* The piston it is driven by */}
      <mesh position-y={1.9}>
        <cylinderGeometry args={[0.16, 0.16, 2.6, 24]} />
        <meshStandardMaterial color="#9aa7a1" metalness={1} roughness={0.18} />
      </mesh>
      <mesh position-y={0.62}>
        <cylinderGeometry args={[0.3, 0.3, 0.14, 24]} />
        <meshStandardMaterial color="#3a4541" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position-y={3.24}>
        <cylinderGeometry args={[0.34, 0.34, 0.12, 24]} />
        <meshStandardMaterial color="#3a4541" metalness={0.9} roughness={0.3} />
      </mesh>
    </group>
  );
}

/** The ring that runs out across the surface when the hatch lands. */
function Shockwave({ live }: { live: RefObject<Live> }) {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    const l = live.current;
    const m = mesh.current;
    if (!m) return;
    if (l.wave <= 0) {
      m.visible = false;
      return;
    }
    l.wave += dt * 0.9;
    const s = 1 + l.wave * 5.5;
    m.visible = true;
    m.scale.set(s, s, 1);
    (m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - l.wave * 1.4);
    if (l.wave > 0.8) l.wave = 0;
  });
  return (
    <mesh ref={mesh} rotation-x={-Math.PI / 2} position-y={0.06} visible={false}>
      <ringGeometry args={[0.95, 1.08, 128]} />
      <meshBasicMaterial color="#ff6b5f" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}

const PER_STREAM = 150;
const SPARKS = 240;

/** Each agent's channel on the rim, its stream of light into the pool, and sparks where the Clock refused it. */
function Channels({ live, stage, labels }: { live: RefObject<Live>; stage: RefObject<Stage>; labels: RefObject<(HTMLDivElement | null)[]> }) {
  const sprite = useMemo(glow, []);
  const flow = useMemo(() => {
    const n = PER_STREAM * 5;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const s = new Float32Array(n);
    const jitter = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      s[i] = Math.random();
      jitter[i] = Math.random();
    }
    return { g, s, jitter };
  }, []);
  const sparks = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
    return { g, vel: new Float32Array(SPARKS * 3), life: new Float32Array(SPARKS), next: 0 };
  }, []);
  const lights = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const queue = useRef<{ agent: number; at: number }[]>([]);
  const tmp = useMemo(() => ({ c: new THREE.Color(), v: new THREE.Vector3(), mid: new THREE.Vector3() }), []);

  useFrame(({ clock, camera, size }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = clock.elapsedTime;
    const l = live.current;
    const pos = flow.g.getAttribute("position") as THREE.BufferAttribute;
    const col = flow.g.getAttribute("color") as THREE.BufferAttribute;

    for (let a = 0; a < 5; a++) {
      const power = l.power[a] ?? 0;
      const tone = l.tone[a] ?? "calm";
      const base = tone === "sell" ? SELL : tone === "buy" ? BUY : CALM;
      const theta = spoutAngle(a);
      // A buy pours in; a sell is pulled out of the pool toward the drain, faster with a stronger herd.
      const speed = 0.08 + power * 0.22 + l.drain * 0.12;
      for (let k = 0; k < PER_STREAM; k++) {
        const i = a * PER_STREAM + k;
        let s = (flow.s[i] as number) + dt * speed * (0.8 + (flow.jitter[i] as number) * 0.4);
        if (s > 1) s -= 1;
        flow.s[i] = s;
        const lit = (flow.jitter[i] as number) < power ? 1 : 0;
        const r = (R + 0.3) * (1 - s) ** 0.8;
        const ang = theta + s * s * (1.2 + l.drain * 2.4) + ((flow.jitter[i] as number) - 0.5) * 0.12 * (1 - s);
        const drop = s < 0.06 ? 0.42 * (1 - s / 0.06) : 0;
        const y = funnel(r, l.drain) + 0.05 + drop;
        pos.setXYZ(i, Math.cos(ang) * r, y, Math.sin(ang) * r);
        const fade = Math.min(1, s * 12) * Math.min(1, (1 - s) * 6) * lit * Math.min(1, power * 1.4);
        tmp.c.copy(base).multiplyScalar(fade * 1.4);
        col.setXYZ(i, tmp.c.r, tmp.c.g, tmp.c.b);
      }
      const light = lights.current[a];
      if (light) light.color.copy(power > 0.05 ? base : CALM).multiplyScalar(0.4 + power * 2.2);

      // Labels, projected under their channel.
      const label = labels.current[a];
      if (label) {
        tmp.v.set(Math.cos(theta) * (R + 1.05), 0.5, Math.sin(theta) * (R + 1.05)).project(camera);
        const x = ((tmp.v.x + 1) / 2) * size.width;
        const y = ((1 - tmp.v.y) / 2) * size.height;
        label.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
        // The words live on the left and the bar along the top: a label never sits under either.
        const clear = Math.min(1, Math.max(0, (x - size.width * 0.5) / (size.width * 0.06))) * Math.min(1, Math.max(0, (y - 84) / 30));
        label.style.opacity = String(l.labels * clear * (tmp.v.z < 1 ? 1 : 0));
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;

    // Refusals: the page reports them; stagger the bursts so each reads as its own transaction.
    for (const agent of stage.current.sparks.splice(0)) queue.current.push({ agent, at: t + queue.current.length * 0.45 });
    const due = queue.current.filter((q) => q.at <= t);
    queue.current = queue.current.filter((q) => q.at > t);
    const sp = sparks.g.getAttribute("position") as THREE.BufferAttribute;
    const sc = sparks.g.getAttribute("color") as THREE.BufferAttribute;
    for (const { agent } of due) {
      const theta = spoutAngle(agent);
      const x = Math.cos(theta) * (R - 0.2);
      const z = Math.sin(theta) * (R - 0.2);
      for (let n = 0; n < 34; n++) {
        const i = sparks.next;
        sparks.next = (sparks.next + 1) % SPARKS;
        sp.setXYZ(i, x, 0.2, z);
        sparks.vel.set([(-Math.cos(theta) + (Math.random() - 0.5) * 1.6) * 2.2, 1.5 + Math.random() * 2.6, (-Math.sin(theta) + (Math.random() - 0.5) * 1.6) * 2.2], i * 3);
        sparks.life[i] = 0.5 + Math.random() * 0.5;
        tmp.c.copy(CRIMSON).lerp(SELL, Math.random() * 0.45).multiplyScalar(2);
        sc.setXYZ(i, tmp.c.r, tmp.c.g, tmp.c.b);
      }
      l.shake = Math.max(l.shake, 0.25);
    }
    const drag = Math.exp(-dt * 2.2);
    for (let i = 0; i < SPARKS; i++) {
      const left = (sparks.life[i] as number) - dt;
      if (left + dt <= 0) continue;
      sparks.life[i] = left;
      const vx = (sparks.vel[i * 3] as number) * drag;
      const vy = (sparks.vel[i * 3 + 1] as number) * drag - dt * 7;
      const vz = (sparks.vel[i * 3 + 2] as number) * drag;
      sparks.vel.set([vx, vy, vz], i * 3);
      sp.setXYZ(i, sp.getX(i) + vx * dt, Math.max(0.06, sp.getY(i) + vy * dt), sp.getZ(i) + vz * dt);
      const cool = left <= 0 ? 0 : Math.exp(-dt * 2.4);
      sc.setXYZ(i, sc.getX(i) * cool, sc.getY(i) * cool, sc.getZ(i) * cool);
    }
    sp.needsUpdate = true;
    sc.needsUpdate = true;
  });

  return (
    <group>
      {Array.from({ length: 5 }, (_, a) => {
        const theta = spoutAngle(a);
        return (
          <group key={theta} position={[Math.cos(theta) * (R + 0.36), 0.36, Math.sin(theta) * (R + 0.36)]} rotation-y={-theta}>
            <mesh>
              <boxGeometry args={[0.5, 0.2, 0.62]} />
              <meshStandardMaterial color="#56635d" metalness={0.95} roughness={0.25} />
            </mesh>
            <mesh position={[-0.27, 0.02, 0]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.13, 0.15, 0.12, 24]} />
              <meshStandardMaterial color="#c4cfca" metalness={1} roughness={0.15} />
            </mesh>
            <mesh position={[0, 0.105, 0]} rotation-x={-Math.PI / 2}>
              <planeGeometry args={[0.36, 0.08]} />
              <meshBasicMaterial
                ref={(m) => {
                  lights.current[a] = m;
                }}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}
      <points geometry={flow.g}>
        <pointsMaterial size={0.13} map={sprite} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
      <points geometry={sparks.g}>
        <pointsMaterial size={0.1} map={sprite} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
    </group>
  );
}

/** The Doomsday Clock, set on a pylon behind the pool: hands at the state, twelve burning at Midnight. */
function Pylon({ stage }: { stage: RefObject<Stage> }) {
  const minute = useRef<THREE.Mesh>(null);
  const hour = useRef<THREE.Mesh>(null);
  const twelve = useRef<THREE.MeshBasicMaterial>(null);
  const hand = useRef({ m: 45, v: 0 });
  const face = useMemo(brushed, []);
  const shapes = useMemo(() => {
    const make = (len: number, w: number) => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, -0.16);
      s.lineTo(w / 2, -0.16);
      s.lineTo(w * 0.2, len);
      s.lineTo(0, len + 0.06);
      s.lineTo(-w * 0.2, len);
      s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false });
    };
    return { minute: make(1.0, 0.1), hour: make(0.66, 0.15) };
  }, []);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    const look = stage.current.look;
    // 11:45 at rest, 11:53 in warning, 11:57 for paced exits, 12:00 at Midnight.
    const target = look.gate > 0.95 ? 60 : look.crack > 0.5 ? 57 : look.gate > 0.3 ? 53 : 45;
    const h = hand.current;
    const [k, c] = target === 60 ? [300, 14] : [26, 10];
    h.v += (-k * (h.m - target) - c * h.v) * dt;
    h.m += h.v * dt;
    const turn = ((h.m - 60) / 60) * Math.PI * 2;
    if (minute.current) minute.current.rotation.z = -turn;
    if (hour.current) hour.current.rotation.z = -turn / 12;
    if (twelve.current) twelve.current.color.copy(CRIMSON).multiplyScalar(target === 60 ? 2.2 + Math.sin(clock.elapsedTime * 6) * 0.6 : 0.05);
  });

  return (
    <group position={[0.6, 4.3, -8.2]} rotation-y={-0.04}>
      <mesh position={[0, -3, -0.3]}>
        <boxGeometry args={[0.55, 6.4, 0.4]} />
        <meshStandardMaterial color="#141c19" metalness={0.9} roughness={0.35} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position-z={-0.12}>
        <cylinderGeometry args={[1.42, 1.42, 0.3, 96]} />
        <meshStandardMaterial color="#1b2420" metalness={0.9} roughness={0.4} />
      </mesh>
      <mesh position-z={0.02}>
        <extrudeGeometry args={[ring(1.45, 1.18), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 96 }]} />
        <meshStandardMaterial color="#b8c4be" metalness={0.92} roughness={0.22} />
      </mesh>
      <mesh position-z={0.04}>
        <circleGeometry args={[1.2, 96]} />
        <meshStandardMaterial color="#0d1512" metalness={0.7} roughness={0.45} roughnessMap={face} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return i === 0 ? (
          <mesh key="xii" position={[0, 0.98, 0.07]}>
            <boxGeometry args={[0.1, 0.26, 0.03]} />
            <meshBasicMaterial ref={twelve} toneMapped={false} />
          </mesh>
        ) : (
          <mesh key={a} position={[Math.sin(a) * 0.98, Math.cos(a) * 0.98, 0.07]} rotation-z={-a}>
            <boxGeometry args={[0.05, i % 3 === 0 ? 0.22 : 0.14, 0.03]} />
            <meshStandardMaterial color="#d6dfdb" metalness={0.9} roughness={0.2} />
          </mesh>
        );
      })}
      <mesh ref={hour} geometry={shapes.hour} position-z={0.08}>
        <meshStandardMaterial color="#cfd9d4" metalness={0.95} roughness={0.18} />
      </mesh>
      <mesh ref={minute} geometry={shapes.minute} position-z={0.12}>
        <meshStandardMaterial color="#eef3f1" metalness={0.95} roughness={0.14} />
      </mesh>
      <mesh position-z={0.17} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.07, 0.07, 0.06, 24]} />
        <meshStandardMaterial color="#e6ece9" metalness={1} roughness={0.1} />
      </mesh>
    </group>
  );
}

const JUDGE_SPOTS: [number, number][] = [
  [-5.4, -4.6],
  [-1.6, -6.4],
  [3.4, -5.6],
];

/** The council: three obsidian monoliths that rise from the floor, each lit by its vote, each scanning the pool. */
function Judges({ live, judges }: { live: RefObject<Live>; judges: JudgeTone[] }) {
  const slabs = useRef<(THREE.Group | null)[]>([]);
  const beams = useRef<(THREE.Mesh | null)[]>([]);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), q: new THREE.Quaternion() }), []);

  useFrame(({ clock }) => {
    const l = live.current;
    JUDGE_SPOTS.forEach(([x, z], i) => {
      const g = slabs.current[i];
      // Each rises a beat after the last.
      const k = Math.min(1, Math.max(0, l.judges * 1.5 - i * 0.25));
      const e = 1 - (1 - k) ** 3;
      if (g) {
        g.position.set(x, -3.6 + e * 5.2, z);
        g.visible = k > 0.001;
      }
      const beam = beams.current[i];
      if (beam) {
        const on = Math.max(0, (l.judges - 0.85) / 0.15);
        beam.visible = on > 0.01;
        tmp.a.set(x, 2.1, z + 0.3);
        tmp.b.set(0, 0.1, 0);
        beam.position.copy(tmp.a).add(tmp.b).multiplyScalar(0.5);
        tmp.q.setFromUnitVectors(up, tmp.b.clone().sub(tmp.a).normalize());
        beam.quaternion.copy(tmp.q);
        beam.scale.set(1, tmp.a.distanceTo(tmp.b), 1);
        (beam.material as THREE.MeshBasicMaterial).opacity = on * (0.35 + 0.2 * Math.sin(clock.elapsedTime * 4 + i));
      }
    });
  });

  return (
    <group>
      {JUDGE_SPOTS.map(([x, z], i) => {
        const color = JUDGE[judges[i]?.tone ?? "standby"];
        return (
          <group key={x}>
            <group
              ref={(g) => {
                slabs.current[i] = g;
              }}
              position={[x, -3.6, z]}
              rotation-y={Math.atan2(-x, -z) + Math.PI}
            >
              <mesh>
                <boxGeometry args={[1, 3.2, 0.5]} />
                <meshStandardMaterial color="#070b09" metalness={0.6} roughness={0.12} />
              </mesh>
              <mesh position={[0, 0.2, 0.26]}>
                <planeGeometry args={[0.14, 2.4]} />
                <meshBasicMaterial color={color} toneMapped={false} />
              </mesh>
              <mesh position={[0, -1.55, 0.26]}>
                <planeGeometry args={[0.7, 0.04]} />
                <meshBasicMaterial color={color} toneMapped={false} />
              </mesh>
              <mesh position={[0, 1.62, 0]}>
                <boxGeometry args={[1.02, 0.04, 0.52]} />
                <meshBasicMaterial color={color} toneMapped={false} />
              </mesh>
            </group>
            <mesh
              ref={(m) => {
                beams.current[i] = m;
              }}
              visible={false}
            >
              <cylinderGeometry args={[0.012, 0.03, 1, 8, 1, true]} />
              <meshBasicMaterial color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Floor({ live }: { live: RefObject<Live> }) {
  const { uniforms, material } = useMemo(() => {
    const uniforms = { uTint: { value: new THREE.Color("#10B981") } };
    return { uniforms, material: new THREE.ShaderMaterial({ vertexShader: worldVertex, fragmentShader: floorFragment, uniforms }) };
  }, []);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(() => uniforms.uTint.value.copy(live.current.tint));
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-1.38}>
      <planeGeometry args={[80, 80]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

/** Dust hanging in the light, for depth. */
function Dust() {
  const geometry = useMemo(() => {
    const n = 420;
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 26, Math.random() * 9 - 1, (Math.random() - 0.5) * 22], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    return g;
  }, []);
  const sprite = useMemo(glow, []);
  const ref = useRef<THREE.Points>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.elapsedTime * 0.008;
      ref.current.position.y = Math.sin(clock.elapsedTime * 0.2) * 0.15;
    }
  });
  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial size={0.05} map={sprite} color="#9fd9c0" transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
}

function Rig({ live, stage }: { live: RefObject<Live>; stage: RefObject<Stage> }) {
  const { camera, pointer } = useThree();
  const target = useMemo(() => new THREE.Vector3(...stage.current.look.target), [stage]);
  const want = useMemo(() => new THREE.Vector3(), []);
  const alarm = useRef<THREE.SpotLight>(null);
  const pool = useRef<THREE.PointLight>(null);
  const calm = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  useEffect(() => {
    camera.position.set(...stage.current.look.camera);
  }, [camera, stage]);

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = clock.elapsedTime;
    const look = stage.current.look;
    const l = live.current;
    const ease = 1 - Math.exp(-dt * 2.4);
    l.drain += (look.drain - l.drain) * ease;
    l.freeze += (look.freeze - l.freeze) * (1 - Math.exp(-dt * (look.freeze > l.freeze ? 1.6 : 2.6)));
    l.crack += (look.crack - l.crack) * ease;
    l.judges += (look.judges - l.judges) * (1 - Math.exp(-dt * 1.8));
    l.alarm += (look.alarm - l.alarm) * ease;
    l.labels += (look.labels - l.labels) * ease;
    l.tint.lerp(TINT[look.tint], ease);
    look.streams.forEach((s, i) => {
      l.power[i] = (l.power[i] ?? 0) + (s.power - (l.power[i] ?? 0)) * ease;
      l.tone[i] = s.tone;
    });
    l.shake *= Math.exp(-dt * 3.6);
    l.aberration *= Math.exp(-dt * 3);

    // The camera glides between shots, leans a little toward the pointer, and shakes on a strike.
    const drift = calm ? 0 : 1;
    want.set(...look.camera);
    want.x += pointer.x * 0.6 * drift + Math.sin(t * 0.13) * 0.3 * drift;
    want.y += pointer.y * 0.35 * drift;
    camera.position.lerp(want, 1 - Math.exp(-dt * 1.7));
    target.lerp(want.set(...look.target), 1 - Math.exp(-dt * 1.9));
    const s = calm ? 0 : l.shake * 0.16;
    camera.lookAt(target.x + Math.sin(t * 53) * s, target.y + Math.cos(t * 61) * s, target.z);

    if (alarm.current) {
      alarm.current.intensity = l.alarm * 160;
      alarm.current.position.set(Math.cos(t * 1.7) * 3, 6, Math.sin(t * 1.7) * 3);
    }
    if (pool.current) {
      pool.current.color.copy(l.tint);
      pool.current.intensity = 14 + l.drain * 22 - l.freeze * 8;
    }
  });

  return (
    <>
      <spotLight ref={alarm} color="#EF4444" angle={0.5} penumbra={0.6} distance={22} decay={1.6} intensity={0} />
      <pointLight ref={pool} position={[0, 2.2, 0]} distance={14} decay={1.8} />
    </>
  );
}

function Effects({ live }: { live: RefObject<Live> }) {
  const offset = useMemo(() => new THREE.Vector2(0, 0), []);
  useFrame(() => {
    const a = live.current.aberration * 0.006;
    offset.set(a, a * 0.6);
  });
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur intensity={1.15} luminanceThreshold={0.42} luminanceSmoothing={0.2} radius={0.72} />
      <ChromaticAberration offset={offset} radialModulation={false} modulationOffset={0} />
      <Noise premultiply blendFunction={BlendFunction.SCREEN} opacity={0.32} />
      <Vignette eskil={false} offset={0.22} darkness={0.82} />
    </EffectComposer>
  );
}

function World({ stage, judges, labels }: { stage: RefObject<Stage>; judges: JudgeTone[]; labels: RefObject<(HTMLDivElement | null)[]> }) {
  const live = useRef<Live>({
    drain: 0,
    freeze: 0,
    crack: 0,
    judges: 0,
    alarm: 0,
    labels: 0,
    tint: TINT.emerald.clone(),
    hatchY: 9.5,
    hatchV: 0,
    power: [0, 0, 0, 0, 0],
    tone: ["calm", "calm", "calm", "calm", "calm"],
    shake: 0,
    wave: 0,
    aberration: 0,
  });
  return (
    <>
      <color attach="background" args={["#040706"]} />
      <fogExp2 attach="fog" args={["#040706", 0.04]} />
      <ambientLight intensity={0.12} />
      <directionalLight position={[-6, 10, 6]} intensity={1.1} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={1.4} position={[0, 6, 10]} scale={[14, 5, 1]} />
        <Lightformer form="rect" intensity={2.4} position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={[10, 10, 1]} />
        <Lightformer form="rect" intensity={1} position={[-9, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 2, 1]} />
        <Lightformer form="ring" intensity={1.2} color="#10B981" position={[6, 1, 4]} scale={4} />
      </Environment>
      <Rig live={live} stage={stage} />
      <Floor live={live} />
      <Basin live={live} />
      <Liquid live={live} />
      <Hatch live={live} stage={stage} />
      <Shockwave live={live} />
      <Channels live={live} stage={stage} labels={labels} />
      <Pylon stage={stage} />
      <Judges live={live} judges={judges} />
      <Dust />
      <Effects live={live} />
    </>
  );
}

const MAX_CONTEXT_RESTARTS = 3;

export default function PoolScene({ stage, labels, judges }: Props) {
  const rimLabels = useRef<(HTMLDivElement | null)[]>([]);
  const [visible, setVisible] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  // A browser short of GPU memory (many tabs, a laptop on battery) can take the WebGL context away;
  // three.js then stops drawing for good. Each loss remounts the Canvas on a fresh context, a few
  // times at most, so a device that keeps losing it shows the page without the scene, not a loop.
  const [generation, setGeneration] = useState(0);

  // Stop drawing when the tab is hidden; the page itself always shows the scene behind it.
  useEffect(() => {
    const onVis = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  return (
    <div ref={box} className="fixed inset-0 -z-0" aria-hidden>
      {generation <= MAX_CONTEXT_RESTARTS && (
      <Canvas
        key={generation}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener(
            "webglcontextlost",
            (e) => {
              e.preventDefault();
              setTimeout(() => setGeneration((g) => g + 1), 1_000);
            },
            { once: true },
          );
        }}
        frameloop={visible ? "always" : "never"}
        dpr={[1, 1.6]}
        camera={{ fov: 38, near: 0.1, far: 80, position: stage.current?.look.camera ?? [0, 7, 10] }}
        gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      >
        <World stage={stage} judges={judges} labels={rimLabels} />
      </Canvas>
      )}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {labels.map((label, i) => (
          <div
            key={label.persona}
            ref={(el) => {
              rimLabels.current[i] = el;
            }}
            className="absolute top-0 left-0 rounded-full border border-white/10 bg-black/55 px-3 py-1 text-center whitespace-nowrap backdrop-blur-md transition-opacity"
            style={{ transform: "translate(-999px,-999px)", opacity: 0 }}
          >
            <span className="font-mono text-xs font-semibold tracking-wider text-ink uppercase">{label.persona}</span>
            <span
              className={`ml-2 font-mono text-xs ${label.tone === "refused" ? "text-crimson" : label.tone === "sell" ? "text-amber" : label.tone === "buy" ? "text-emerald-hi" : "text-mute"}`}
            >
              {label.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
