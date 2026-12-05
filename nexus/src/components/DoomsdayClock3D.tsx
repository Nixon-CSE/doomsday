"use client";

/**
 * The Doomsday Clock as a machined object: a titanium bezel, a brushed dial, hands that stand at the
 * Clock's state (11:45 to 12:00), and at its core an eight-blade steel iris that is the market's gate:
 * wide open at Dawn, half shut at Dusk, cracked for paced exits at Eclipse, slammed shut at Midnight.
 *
 * Around it orbit the five agents. A beam is drawn only for a trade record that arrived on Hedera (or,
 * in a replay, in the saved run): emerald when it filled and enters the core, crimson when the Clock
 * refused it and it ricochets off the iris or the bezel, grey when the pool's slippage floor stopped it.
 *
 * Everything is procedural (no models, no textures to fetch) so it loads with the page. Motion is
 * driven per frame through refs, never through React state.
 */
import { Edges, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { Heading } from "@/lib/frame";
import type { State } from "@/lib/states";
import { APERTURE, DIAL_MINUTE, handAngles } from "@/lib/words";

export interface Beam {
  id: string;
  agent: string;
  tone: "ok" | "refused" | "muted";
}

export interface ClockAgent {
  key: string;
  persona: string;
  name: string;
  heading: Heading;
}

interface Props {
  state: State;
  agents: ClockAgent[];
  /** Trades, newest first. A beam fires for each one this scene hasn't seen yet. */
  beams: Beam[];
  /** Changes when the page switches between live and a replay: what's already on screen doesn't fire. */
  source: string;
}

const C = {
  emerald: new THREE.Color("#10B981"),
  emeraldHi: new THREE.Color("#34D399"),
  amber: new THREE.Color("#F59E0B"),
  crimson: new THREE.Color("#EF4444"),
  steel: new THREE.Color("#8EA39A"),
  dark: new THREE.Color("#0b120f"),
};

const R = { bezelOut: 2.55, bezelIn: 2.12, face: 2.14, hole: 1.05, orbit: 3.35 };
const NODE_Z = 1.05;

const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Concentric brushing, drawn once: the grain a lathe leaves on a watch dial. */
function brushedTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d") as CanvasRenderingContext2D;
  g.fillStyle = "#808080";
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 1400; i++) {
    const r = Math.random() * size * 0.72;
    const v = 96 + Math.floor(Math.random() * 64);
    g.strokeStyle = `rgba(${v},${v},${v},${0.18 + Math.random() * 0.3})`;
    g.lineWidth = 0.6 + Math.random() * 1.2;
    const a = Math.random() * Math.PI * 2;
    g.beginPath();
    g.arc(size / 2, size / 2, r, a, a + 0.6 + Math.random() * 4);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** The core's face: a deep well, brightest at its heart, with the fine rings of a lens. */
function coreTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d") as CanvasRenderingContext2D;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.18, "#d8d8d8");
  grad.addColorStop(0.55, "#4a4a4a");
  grad.addColorStop(0.9, "#101010");
  grad.addColorStop(1, "#000000");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  g.globalCompositeOperation = "multiply";
  for (let r = 10; r < size / 2; r += 7) {
    g.strokeStyle = r % 21 === 3 ? "rgba(0,0,0,0.55)" : "rgba(0,0,0,0.22)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A soft round glow for beam heads and the core, drawn once. */
function glowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d") as CanvasRenderingContext2D;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.55)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

function ringShape(outer: number, inner: number): THREE.Shape {
  const s = new THREE.Shape();
  s.absarc(0, 0, outer, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return s;
}

/** A blade of the iris: a wedge from the centre to past the hole, one edge straight and one curved. */
function bladeShape(): THREE.Shape {
  const L = 1.32;
  const half = THREE.MathUtils.degToRad(27);
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(L * Math.cos(-half), L * Math.sin(-half));
  s.absarc(0, 0, L, -half, half, false);
  s.quadraticCurveTo(L * 0.5, L * 0.08, 0, 0);
  return s;
}

/** A clock hand: tapered, with a counterweight tail. */
function handShape(length: number, width: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.5, -0.28);
  s.lineTo(width * 0.5, -0.28);
  s.lineTo(width * 0.42, 0);
  s.lineTo(width * 0.16, length);
  s.lineTo(0, length + 0.08);
  s.lineTo(-width * 0.16, length);
  s.lineTo(-width * 0.42, 0);
  s.closePath();
  return s;
}

interface Spring {
  x: number;
  v: number;
}

/** One step of a damped spring; `damping` under 2·√stiffness overshoots. Never steps more than 1/30 s. */
function stepSpring(s: Spring, target: number, dt: number, stiffness: number, damping: number) {
  const h = Math.min(dt, 1 / 30);
  s.v += (-stiffness * (s.x - target) - damping * s.v) * h;
  s.x += s.v * h;
}

const BLADES = 8;

function Iris({ state }: { state: State }) {
  const blades = useRef<(THREE.Mesh | null)[]>([]);
  const core = useRef<THREE.MeshStandardMaterial>(null);
  const rim = useRef<THREE.MeshStandardMaterial>(null);
  const glow = useRef<THREE.Sprite>(null);
  const light = useRef<THREE.PointLight>(null);
  const open = useRef<Spring>({ x: APERTURE[state], v: 0 });
  const geometry = useMemo(() => new THREE.ExtrudeGeometry(bladeShape(), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 24 }), []);
  const glowMap = useMemo(glowTexture, []);
  const coreMap = useMemo(coreTexture, []);
  const tint = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const target = APERTURE[state];
    // Midnight slams: a stiff, underdamped spring that overshoots past shut and settles.
    if (state === "Midnight") stepSpring(open.current, target, dt, 320, 13);
    else stepSpring(open.current, target, dt, 40, 12.6);
    const a = Math.max(-0.08, open.current.x);
    blades.current.forEach((m, i) => {
      if (!m) return;
      const theta = (i / BLADES) * Math.PI * 2;
      const r = a * 1.16;
      m.position.set(Math.cos(theta) * r, Math.sin(theta) * r, -0.05 + i * 0.004);
      m.rotation.z = theta + a * 0.55;
    });

    // The core's light, seen through the aperture.
    const pulse = 0.5 + 0.5 * Math.sin(t * (state === "Dusk" ? 3.2 : 2.2));
    if (state === "Dawn") tint.copy(C.emerald);
    else if (state === "Dusk") tint.copy(C.amber);
    else if (state === "Eclipse") tint.copy(C.amber).lerp(C.emerald, pulse);
    else tint.copy(C.crimson);
    // Kept at or under 1 with tone mapping off, so emerald stays emerald instead of clipping to cyan.
    const strength = state === "Midnight" ? 0.12 : state === "Dusk" ? 0.55 + pulse * 0.4 : 0.85 + pulse * 0.15;
    if (core.current) {
      core.current.emissive.copy(tint);
      core.current.emissiveIntensity = strength;
    }
    if (glow.current) {
      (glow.current.material as THREE.SpriteMaterial).color.copy(tint);
      (glow.current.material as THREE.SpriteMaterial).opacity = Math.max(0, a) * 0.28;
    }
    if (light.current) {
      light.current.color.copy(tint);
      light.current.intensity = Math.max(0, a) * 4 + (state === "Midnight" ? 0 : 0.6);
    }
    // The rim around the gate burns crimson at Midnight and amber while it narrows.
    if (rim.current) {
      const rimTint = state === "Midnight" ? C.crimson : state === "Dawn" ? C.emerald : C.amber;
      rim.current.emissive.copy(rimTint);
      rim.current.emissiveIntensity = state === "Midnight" ? 2.4 + Math.sin(t * 6) * 0.4 : state === "Dawn" ? 0.5 : 1.1 + pulse * 0.6;
    }
  });

  return (
    <group>
      {/* The core behind the gate */}
      <mesh position={[0, 0, -0.16]}>
        <circleGeometry args={[1.12, 64]} />
        <meshStandardMaterial ref={core} color="#030504" emissive={C.emerald} emissiveMap={coreMap} emissiveIntensity={0.9} toneMapped={false} />
      </mesh>
      <sprite ref={glow} position={[0, 0, 0.35]} scale={[2.6, 2.6, 1]}>
        <spriteMaterial map={glowMap} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      <pointLight ref={light} position={[0, 0, 0.9]} distance={5} decay={2} />
      {Array.from({ length: BLADES }, (_, i) => (
        <mesh
          // biome-ignore lint/suspicious/noArrayIndexKey: the blades are a fixed set
          key={i}
          ref={(m) => {
            blades.current[i] = m;
          }}
          geometry={geometry}
          rotation-x={0.05}
        >
          <meshStandardMaterial color="#56635d" metalness={0.92} roughness={0.28} />
        </mesh>
      ))}
      {/* The housing the blades slide under, with the rim that glows */}
      <mesh position={[0, 0, 0.04]}>
        <extrudeGeometry args={[ringShape(1.22, R.hole), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 96 }]} />
        <meshStandardMaterial color="#26302c" metalness={0.95} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0, 0.15]}>
        <torusGeometry args={[R.hole + 0.03, 0.012, 8, 128]} />
        <meshStandardMaterial ref={rim} color="#0b0f0d" emissive={C.emerald} emissiveIntensity={0.5} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Hands({ state }: { state: State }) {
  const minute = useRef<THREE.Mesh>(null);
  const hour = useRef<THREE.Mesh>(null);
  const m = useRef<Spring>({ x: handAngles(DIAL_MINUTE[state]).minute, v: 0 });
  const h = useRef<Spring>({ x: handAngles(DIAL_MINUTE[state]).hour, v: 0 });
  const geo = useMemo(() => {
    const opts = { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2 };
    return { minute: new THREE.ExtrudeGeometry(handShape(1.84, 0.16), opts), hour: new THREE.ExtrudeGeometry(handShape(1.22, 0.25), opts) };
  }, []);

  useFrame((_, dt) => {
    const target = handAngles(DIAL_MINUTE[state]);
    // At Midnight the hands lock dead on 12 with a mechanical snap; otherwise they glide.
    const [k, c] = state === "Midnight" ? [260, 15] : [30, 11];
    stepSpring(m.current, target.minute, dt, k, c);
    stepSpring(h.current, target.hour, dt, k, c);
    if (minute.current) minute.current.rotation.z = -m.current.x;
    if (hour.current) hour.current.rotation.z = -h.current.x;
  });

  return (
    <group position={[0, 0, 0.2]}>
      <mesh ref={hour} geometry={geo.hour} position-z={0}>
        <meshStandardMaterial color="#c9d4cf" metalness={0.95} roughness={0.2} />
      </mesh>
      <mesh ref={minute} geometry={geo.minute} position-z={0.06}>
        <meshStandardMaterial color="#e4ebe8" metalness={0.95} roughness={0.16} />
      </mesh>
      <mesh position-z={0.12} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.14, 0.16, 0.1, 48]} />
        <meshStandardMaterial color="#d9e2de" metalness={1} roughness={0.12} />
      </mesh>
    </group>
  );
}

function Case({ state }: { state: State }) {
  const brushed = useMemo(brushedTexture, []);
  const twelve = useRef<THREE.MeshStandardMaterial>(null);
  const bezelGeo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(ringShape(R.bezelOut, R.bezelIn), { depth: 0.26, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 5, curveSegments: 128 });
    return g;
  }, []);
  // The bezel's caps take the shape's own coordinates as UVs: map them onto the brushed disc.
  const bezelMap = useMemo(() => {
    const t = brushed.clone();
    t.repeat.set(1 / (2 * R.bezelOut), 1 / (2 * R.bezelOut));
    t.offset.set(0.5, 0.5);
    t.needsUpdate = true;
    return t;
  }, [brushed]);
  const ticks = useRef<THREE.InstancedMesh>(null);
  const knurl = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const o = new THREE.Object3D();
    if (ticks.current) {
      let n = 0;
      for (let i = 0; i < 60; i++) {
        if (i % 5 === 0) continue;
        const a = (i / 60) * Math.PI * 2;
        o.position.set(Math.sin(a) * 1.98, Math.cos(a) * 1.98, 0.09);
        o.rotation.set(0, 0, -a);
        o.updateMatrix();
        ticks.current.setMatrixAt(n++, o.matrix);
      }
      ticks.current.instanceMatrix.needsUpdate = true;
    }
    if (knurl.current) {
      for (let i = 0; i < 120; i++) {
        const a = (i / 120) * Math.PI * 2;
        o.position.set(Math.sin(a) * (R.bezelOut + 0.07), Math.cos(a) * (R.bezelOut + 0.07), 0.13);
        o.rotation.set(0, 0, -a);
        o.updateMatrix();
        knurl.current.setMatrixAt(i, o.matrix);
      }
      knurl.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  useFrame(({ clock }) => {
    if (!twelve.current) return;
    twelve.current.emissiveIntensity = state === "Midnight" ? 2.2 + Math.sin(clock.elapsedTime * 6) * 0.5 : 0;
  });

  return (
    <group>
      {/* Case back */}
      <mesh position={[0, 0, -0.42]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[R.bezelOut + 0.02, R.bezelOut - 0.1, 0.42, 128]} />
        <meshStandardMaterial color="#1d2522" metalness={0.9} roughness={0.42} />
      </mesh>
      {/* Bezel */}
      <mesh geometry={bezelGeo} position={[0, 0, -0.06]}>
        <meshStandardMaterial color="#b9c5bf" metalness={0.9} roughness={0.22} roughnessMap={bezelMap} />
      </mesh>
      <instancedMesh ref={knurl} args={[undefined, undefined, 120]}>
        <boxGeometry args={[0.035, 0.05, 0.3]} />
        <meshStandardMaterial color="#7d8a84" metalness={0.95} roughness={0.3} />
      </instancedMesh>
      {/* Dial */}
      <mesh position={[0, 0, 0.06]}>
        <ringGeometry args={[1.2, R.face, 128, 1]} />
        <meshStandardMaterial color="#121b17" metalness={0.75} roughness={0.42} roughnessMap={brushed} />
      </mesh>
      <instancedMesh ref={ticks} args={[undefined, undefined, 48]}>
        <boxGeometry args={[0.018, 0.1, 0.02]} />
        <meshStandardMaterial color="#8EA39A" metalness={0.8} roughness={0.35} />
      </instancedMesh>
      {/* Hour markers, raised; twelve is doubled and burns at Midnight */}
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const quarter = i % 3 === 0;
        if (i === 0) {
          return (
            <group key="xii" position={[0, 1.7, 0.12]}>
              {[-0.075, 0.075].map((x) => (
                <mesh key={x} position={[x, 0, 0]}>
                  <boxGeometry args={[0.085, 0.4, 0.09]} />
                  <meshStandardMaterial ref={x < 0 ? twelve : undefined} color="#e6ece9" metalness={0.92} roughness={0.18} emissive={C.crimson} emissiveIntensity={0} />
                </mesh>
              ))}
            </group>
          );
        }
        return (
          <mesh key={a} position={[Math.sin(a) * 1.72, Math.cos(a) * 1.72, 0.12]} rotation-z={-a}>
            <boxGeometry args={[quarter ? 0.1 : 0.07, quarter ? 0.36 : 0.26, 0.08]} />
            <meshStandardMaterial color="#d3dcd8" metalness={0.92} roughness={0.2} />
          </mesh>
        );
      })}
    </group>
  );
}

interface NodeHandle {
  group: THREE.Group | null;
  angle: number;
}

type Labels = RefObject<(HTMLDivElement | null)[]>;

function Agents({ agents, state, nodes, labels }: { agents: ClockAgent[]; state: State; nodes: RefObject<NodeHandle[]>; labels: Labels }) {
  const at = useMemo(() => new THREE.Vector3(), []);
  const mid = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock, camera, size }, dt) => {
    const t = clock.elapsedTime;
    agents.forEach((agent, i) => {
      const n = nodes.current[i];
      if (!n?.group) return;
      const active = agent.heading !== "idle";
      // A calm drift; agents in a herd run faster while the Clock is still open, and everything slows at Midnight.
      const speed = state === "Midnight" ? 0.012 : state === "Dusk" && active ? 0.16 : active ? 0.08 : 0.035;
      n.angle += speed * Math.min(dt, 0.05);
      const a = n.angle;
      n.group.position.set(Math.cos(a) * R.orbit, Math.sin(a) * R.orbit * 0.92, NODE_Z + Math.sin(t * 0.8 + i) * 0.08);
      const gem = n.group.children[0];
      if (gem) gem.rotation.set(t * 0.4 + i, t * (active ? 1.6 : 0.5), 0);
      // The label is plain DOM over the canvas, moved under its node every frame.
      const label = labels.current[i];
      if (label && n.group.parent) {
        // Set on the far side of the node from the clock's centre, so it never crosses the bezel.
        at.setFromMatrixPosition(n.group.matrixWorld).project(camera);
        mid.setFromMatrixPosition(n.group.parent.matrixWorld).project(camera);
        const x = ((at.x + 1) / 2) * size.width;
        const y = ((1 - at.y) / 2) * size.height;
        const dx = x - ((mid.x + 1) / 2) * size.width;
        const dy = y - ((1 - mid.y) / 2) * size.height;
        const len = Math.hypot(dx, dy) || 1;
        label.style.transform = `translate(${x + (dx / len) * 44}px, ${y + (dy / len) * 34}px) translate(-50%, -50%)`;
      }
    });
  });

  return (
    <>
      {agents.map((agent, i) => {
        const edge = agent.heading === "idle" ? "#8EA39A" : state === "Midnight" ? "#EF4444" : agent.heading === "sell" ? "#F59E0B" : "#34D399";
        return (
          <group
            key={agent.key}
            ref={(g) => {
              const slot = nodes.current[i] ?? { group: null, angle: Math.PI / 2 + (i * Math.PI * 2) / 5 };
              slot.group = g;
              nodes.current[i] = slot;
            }}
          >
            <mesh scale={agent.heading === "idle" ? 0.26 : 0.31}>
              <octahedronGeometry args={[1, 0]} />
              <meshStandardMaterial color="#141c19" metalness={1} roughness={0.16} emissive={edge} emissiveIntensity={agent.heading === "idle" ? 0 : 0.18} />
              <Edges threshold={1} color={edge} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

const POOL = 14;
const SPARKS = 320;

interface Flight {
  live: boolean;
  from: THREE.Vector3;
  to: THREE.Vector3;
  dir: THREE.Vector3;
  bounce: THREE.Vector3;
  tone: Beam["tone"];
  /** Seconds since launch. */
  t: number;
  hit: boolean;
  travel: number;
  stopsAt: number;
}

/** Beams from agents to the gate, and the sparks where the Clock refuses one. */
function Beams({ beams, source, state, nodes, onImpact }: { beams: Beam[]; source: string; state: State; nodes: RefObject<NodeHandle[]>; onImpact: (strength: number) => void }) {
  const glowMap = useMemo(glowTexture, []);
  const seen = useRef<{ source: string; ids: Set<string> } | null>(null);
  const queue = useRef<Beam[]>([]);
  const flights = useRef<Flight[]>(
    Array.from({ length: POOL }, () => ({ live: false, from: new THREE.Vector3(), to: new THREE.Vector3(), dir: new THREE.Vector3(), bounce: new THREE.Vector3(), tone: "ok", t: 0, hit: false, travel: 0.7, stopsAt: 1 })),
  );
  const shafts = useRef<(THREE.Mesh | null)[]>([]);
  const heads = useRef<(THREE.Sprite | null)[]>([]);
  const sparks = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
    return { geometry, vel: new Float32Array(SPARKS * 3), life: new Float32Array(SPARKS), next: 0 };
  }, []);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), head: new THREE.Vector3(), tail: new THREE.Vector3(), axis: new THREE.Vector3(), q: new THREE.Quaternion() }), []);

  // New trades become queued launches; what was on screen when the source changed stays quiet.
  useEffect(() => {
    if (!seen.current || seen.current.source !== source) {
      seen.current = { source, ids: new Set(beams.map((b) => b.id)) };
      queue.current = [];
      return;
    }
    for (const b of [...beams].reverse()) {
      if (seen.current.ids.has(b.id)) continue;
      seen.current.ids.add(b.id);
      queue.current.push(b);
    }
  }, [beams, source]);

  const burst = (at: THREE.Vector3, dir: THREE.Vector3, color: THREE.Color, n: number) => {
    const pos = sparks.geometry.getAttribute("position") as THREE.BufferAttribute;
    const col = sparks.geometry.getAttribute("color") as THREE.BufferAttribute;
    for (let k = 0; k < n; k++) {
      const i = sparks.next;
      sparks.next = (sparks.next + 1) % SPARKS;
      pos.setXYZ(i, at.x, at.y, at.z);
      const spread = 1.4;
      sparks.vel[i * 3] = dir.x * 2.4 + (Math.random() - 0.5) * spread * 2;
      sparks.vel[i * 3 + 1] = dir.y * 2.4 + (Math.random() - 0.5) * spread * 2;
      sparks.vel[i * 3 + 2] = Math.abs(dir.z * 2.4) + Math.random() * spread;
      sparks.life[i] = 0.5 + Math.random() * 0.45;
      const c = color.clone().lerp(C.amber, Math.random() * 0.5);
      col.setXYZ(i, c.r, c.g, c.b);
    }
  };

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    // Launch at most one queued beam per frame, so a burst of records reads as a volley.
    const next = queue.current[0];
    const slot = flights.current.find((f) => !f.live);
    if (next && slot) {
      queue.current.shift();
      const index = ["alpha", "beta", "gamma", "delta", "epsilon"].indexOf(next.agent);
      const node = nodes.current[index]?.group;
      if (node) {
        slot.live = true;
        slot.tone = next.tone;
        slot.t = 0;
        slot.hit = false;
        slot.from.copy(node.position);
        // Filled trades enter the core; refused ones stop where the gate is: the shut iris at
        // Midnight, the bezel otherwise (the Clock caps or blocks the risk-increasing side).
        const core = tmp.a.set(0, 0, -0.1);
        slot.dir.copy(core).sub(slot.from).normalize();
        const full = slot.from.distanceTo(core);
        const stopRadius = next.tone === "ok" ? 0 : next.tone === "muted" ? 2.9 : state === "Midnight" ? 0.42 : R.bezelOut - 0.1;
        slot.stopsAt = next.tone === "ok" ? full : full * (1 - stopRadius / Math.hypot(slot.from.x, slot.from.y));
        slot.travel = 0.75;
        slot.to.copy(slot.from).addScaledVector(slot.dir, slot.stopsAt);
        // The ricochet: mirrored off the surface it hit (the dial's plane), thrown outward.
        const normal = tmp.b.set(0, 0, 1);
        slot.bounce.copy(slot.dir).addScaledVector(normal, -2 * slot.dir.dot(normal)).normalize();
      }
    }

    flights.current.forEach((f, i) => {
      const shaft = shafts.current[i];
      const head = heads.current[i];
      if (!shaft || !head) return;
      if (!f.live) {
        shaft.visible = false;
        head.visible = false;
        return;
      }
      f.t += dt;
      const color = f.tone === "ok" ? C.emeraldHi : f.tone === "refused" ? C.crimson : C.steel;
      const k = Math.min(1, f.t / f.travel);
      const eased = 1 - (1 - k) ** 3;
      const headPos = tmp.head;
      const tailPos = tmp.tail;
      let fade = 1;
      if (k < 1) {
        headPos.copy(f.from).addScaledVector(f.dir, f.stopsAt * eased);
        tailPos.copy(f.from).addScaledVector(f.dir, Math.max(0, f.stopsAt * eased - 1.4));
      } else {
        const after = f.t - f.travel;
        if (!f.hit) {
          // The moment of impact.
          f.hit = true;
          if (f.tone === "ok") onImpact(1);
          else if (f.tone === "refused") {
            burst(f.to, f.bounce, color, 26);
            onImpact(-1);
          }
        }
        if (f.tone === "refused") {
          // Ricochet off the gate and fade.
          headPos.copy(f.to).addScaledVector(f.bounce, after * 3.2);
          tailPos.copy(f.to).addScaledVector(f.bounce, Math.max(0, after * 3.2 - 0.6));
          fade = Math.max(0, 1 - after / 0.45);
        } else {
          headPos.copy(f.to);
          tailPos.copy(f.to).addScaledVector(f.dir, -Math.max(0, 1.4 - after * 5));
          fade = Math.max(0, 1 - after / 0.3);
        }
        if (fade <= 0) {
          f.live = false;
          shaft.visible = false;
          head.visible = false;
          return;
        }
      }
      const len = Math.max(0.001, headPos.distanceTo(tailPos));
      shaft.visible = true;
      shaft.position.copy(headPos).add(tailPos).multiplyScalar(0.5);
      tmp.q.setFromUnitVectors(up, tmp.axis.copy(headPos).sub(tailPos).normalize());
      shaft.quaternion.copy(tmp.q);
      shaft.scale.set(1, len, 1);
      const sm = shaft.material as THREE.MeshBasicMaterial;
      sm.color.copy(color);
      sm.opacity = 0.85 * fade;
      head.visible = true;
      head.position.copy(headPos);
      const hm = head.material as THREE.SpriteMaterial;
      hm.color.copy(color);
      hm.opacity = fade;
    });

    // Sparks: fly, drag, fade.
    const pos = sparks.geometry.getAttribute("position") as THREE.BufferAttribute;
    const col = sparks.geometry.getAttribute("color") as THREE.BufferAttribute;
    const { life, vel } = sparks;
    const drag = Math.exp(-dt * 3);
    for (let i = 0; i < SPARKS; i++) {
      const left = (life[i] as number) - dt;
      if (left + dt <= 0) continue;
      life[i] = left;
      const vx = (vel[i * 3] as number) * drag;
      const vy = (vel[i * 3 + 1] as number) * drag - dt * 1.2;
      const vz = (vel[i * 3 + 2] as number) * drag;
      vel.set([vx, vy, vz], i * 3);
      pos.setXYZ(i, pos.getX(i) + vx * dt, pos.getY(i) + vy * dt, pos.getZ(i) + vz * dt);
      // Additive, so black is gone: cool toward it, and blank out when spent.
      const cool = left <= 0 ? 0 : Math.exp(-dt * 2.6);
      col.setXYZ(i, col.getX(i) * cool, col.getY(i) * cool, col.getZ(i) * cool);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
  });

  return (
    <group>
      {flights.current.map((_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a fixed pool
        <group key={i}>
          <mesh
            ref={(m) => {
              shafts.current[i] = m;
            }}
            visible={false}
          >
            <cylinderGeometry args={[0.022, 0.022, 1, 8, 1, true]} />
            <meshBasicMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
          <sprite
            ref={(s) => {
              heads.current[i] = s;
            }}
            scale={[0.42, 0.42, 1]}
            visible={false}
          >
            <spriteMaterial map={glowMap} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        </group>
      ))}
      <points geometry={sparks.geometry}>
        <pointsMaterial size={0.07} vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} sizeAttenuation />
      </points>
    </group>
  );
}

function Scene({ state, agents, beams, source, labels }: Props & { labels: Labels }) {
  const rig = useRef<THREE.Group>(null);
  const nodes = useRef<NodeHandle[]>([]);
  const shake = useRef(0);
  const jolt = useRef(0);
  const last = useRef<State>(state);
  const calm = useMemo(reduceMotion, []);

  useEffect(() => {
    // The strike: a short shake of the whole machine as the iris slams.
    if (state === "Midnight" && last.current !== "Midnight" && !calm) shake.current = 1;
    last.current = state;
  }, [state, calm]);

  useFrame(({ clock }, dt) => {
    const g = rig.current;
    if (!g) return;
    const t = clock.elapsedTime;
    shake.current *= Math.exp(-dt * 4.5);
    jolt.current *= Math.exp(-dt * 9);
    const s = shake.current * 0.07 + jolt.current * 0.025;
    // A slow float, so the steel catches the light; still when the viewer asks for less motion.
    const float = calm ? 0 : 1;
    g.position.set(Math.sin(t * 47) * s, Math.cos(t * 61) * s + Math.sin(t * 0.6) * 0.05 * float, 0);
    g.rotation.set(-0.1 + Math.sin(t * 0.35) * 0.03 * float, 0.16 + Math.sin(t * 0.27) * 0.05 * float, Math.sin(t * 53) * s * 0.4);
  });

  return (
    <>
      <ambientLight intensity={0.16} />
      <directionalLight position={[3.5, 5, 6]} intensity={1.3} />
      <pointLight position={[-5, 2.5, -1.5]} color="#10B981" intensity={18} distance={14} />
      <pointLight position={[5, -3, 1]} color="#34D399" intensity={4} distance={12} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={1.6} position={[0, 1.5, 9]} scale={[9, 4, 1]} />
        <Lightformer form="rect" intensity={2.6} position={[0, 4, 3]} scale={[10, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[8, 1.5, 1]} />
        <Lightformer form="rect" intensity={0.9} position={[5, -1, 2]} rotation-y={-Math.PI / 2} scale={[8, 1, 1]} />
        <Lightformer form="ring" intensity={1.4} color="#10B981" position={[0, -3, 4]} scale={3} />
        <Lightformer form="rect" intensity={0.5} color="#8EA39A" position={[0, 0, -6]} scale={[12, 12, 1]} />
      </Environment>
      <group position-y={0.32}>
      <group ref={rig}>
        <Case state={state} />
        <Iris state={state} />
        <Hands state={state} />
        <Agents agents={agents} state={state} nodes={nodes} labels={labels} />
        <Beams
          beams={beams}
          source={source}
          state={state}
          nodes={nodes}
          onImpact={(strength) => {
            if (!calm && strength < 0) jolt.current = 1;
          }}
        />
      </group>
      </group>
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        rotateSpeed={0.45}
        minPolarAngle={Math.PI / 2 - 0.35}
        maxPolarAngle={Math.PI / 2 + 0.25}
        minAzimuthAngle={-0.5}
        maxAzimuthAngle={0.5}
      />
    </>
  );
}

export default function DoomsdayClock3D(props: Props) {
  const box = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const [visible, setVisible] = useState(true);

  // Draw only while on screen: the panels below scroll at full speed, and a laptop stays cool.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting), { threshold: 0.02 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={box} className="absolute inset-0">
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ position: [0, 0, 14.2], fov: 36, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        aria-label={`The Doomsday Clock at ${props.state}`}
      >
        <Scene {...props} labels={labels} />
      </Canvas>
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {props.agents.map((agent, i) => (
          <div
            key={agent.key}
            ref={(el) => {
              labels.current[i] = el;
            }}
            className="absolute top-0 left-0 whitespace-nowrap text-center font-mono text-xs leading-tight will-change-transform"
            style={{ transform: "translate(-999px, -999px)" }}
          >
            <div className="font-semibold tracking-wide text-ink uppercase">{agent.persona}</div>
            <div className={agent.heading === "idle" ? "text-mute" : props.state === "Midnight" ? "text-crimson" : agent.heading === "sell" ? "text-amber" : "text-emerald-hi"}>
              {agent.name} · {agent.heading === "idle" ? "idle" : agent.heading === "sell" ? "selling" : "buying"}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
