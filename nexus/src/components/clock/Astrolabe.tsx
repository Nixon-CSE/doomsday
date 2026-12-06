"use client";

/**
 * The Doomsday Clock as a forged-iron astrolabe. A fixed bezel engraved with the four states, three
 * gimbal rings on pivot pins, and an iris over a small gear train at the core. Emerald light comes
 * from behind the rings and through the engraving.
 *
 * The live Clock state drives it:
 * - Dawn: the rings drift wide and slow, and the iris is open.
 * - Dusk: the rings move faster and narrower.
 * - Eclipse: the rings tighten, and the iris nearly shuts.
 * - Midnight: the rings lock flat into the bezel, the iris closes, and the light turns crimson.
 *
 * Everything is procedural: geometry, the engraving texture and the studio light are made here, so
 * nothing is downloaded.
 */
import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { deployment } from "@/lib/hedera";
import type { State } from "@/lib/states";
import { APERTURE } from "@/lib/words";

/** The scene's radius that the engraving texture spans; every part's UVs are planar over it. */
const R_ALL = 2.62;
const TEX = 3072;

/** Where each state sits on the bezel, clockwise from 12: a quarter of the dial, Dawn at 9, Midnight at 12. */
const ANGLE: Record<State, number> = { Dawn: -Math.PI / 2, Dusk: -Math.PI / 3, Eclipse: -Math.PI / 6, Midnight: 0 };

/** How far the gimbals swing, and how fast, per state. Midnight is zero: the rings lock. */
const SWING: Record<State, { amp: number; speed: number }> = {
  Dawn: { amp: 0.78, speed: 0.32 },
  Dusk: { amp: 0.6, speed: 0.55 },
  Eclipse: { amp: 0.32, speed: 0.95 },
  Midnight: { amp: 0, speed: 0.2 },
};

const EMERALD = new THREE.Color("#10b981");
const CRIMSON = new THREE.Color("#ef4444");

// Ring sizes, outermost first: inner radius, outer radius, depth.
const BEZEL = { rIn: 2.05, rOut: 2.5, depth: 0.24 };
const RINGS = [
  { rIn: 1.72, rOut: 1.95, depth: 0.075 },
  { rIn: 1.42, rOut: 1.62, depth: 0.065 },
  { rIn: 1.14, rOut: 1.32, depth: 0.058 },
] as const;

interface Props {
  state: State | undefined;
  /** False while the loader is up: the rings stay apart until the Clock has been read. */
  ready: boolean;
}

// ---------------------------------------------------------------------------------------------
// Geometry

/** UVs as a flat projection over R_ALL, so one engraving texture lines up across every part. */
function planarUv(g: THREE.BufferGeometry) {
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / R_ALL / 2 + 0.5;
    uv[i * 2 + 1] = p.getY(i) / R_ALL / 2 + 0.5;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** A flat ring with rounded edges, facing +z: the cross-section is revolved, so the edges catch light. */
function washer(rIn: number, rOut: number, depth: number, round = Math.min(0.02, depth / 3), segments = 256) {
  const h = depth / 2;
  const pts: THREE.Vector2[] = [];
  const arc = (cx: number, cy: number, a0: number, a1: number) => {
    for (let i = 0; i <= 5; i++) {
      const a = a0 + ((a1 - a0) * i) / 5;
      pts.push(new THREE.Vector2(cx + round * Math.cos(a), cy + round * Math.sin(a)));
    }
  };
  arc(rIn + round, -h + round, Math.PI, 1.5 * Math.PI);
  arc(rOut - round, -h + round, 1.5 * Math.PI, 2 * Math.PI);
  arc(rOut - round, h - round, 0, 0.5 * Math.PI);
  arc(rIn + round, h - round, 0.5 * Math.PI, Math.PI);
  pts.push(pts[0]!.clone());
  const g = new THREE.LatheGeometry(pts, segments);
  g.rotateX(Math.PI / 2);
  return planarUv(g);
}

/** A spur gear with spoked windows, extruded and bevelled. */
function gear(teeth: number, rRoot: number, rTip: number, hub: number, spokes: number) {
  const s = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const at = (r: number, t: number) => [r * Math.cos(a + step * t), r * Math.sin(a + step * t)] as const;
    const p0 = at(rRoot, 0);
    if (i === 0) s.moveTo(...p0);
    else s.lineTo(...p0);
    s.lineTo(...at(rTip, 0.22));
    s.lineTo(...at(rTip, 0.48));
    s.lineTo(...at(rRoot, 0.7));
  }
  s.closePath();
  const axle = new THREE.Path();
  axle.absarc(0, 0, hub * 0.45, 0, Math.PI * 2, true);
  s.holes.push(axle);
  if (spokes > 0) {
    const r1 = hub;
    const r2 = rRoot - (rTip - rRoot) * 1.4;
    const gap = 0.22 / spokes + 0.12;
    for (let k = 0; k < spokes; k++) {
      const a0 = (k / spokes) * Math.PI * 2 + gap;
      const a1 = ((k + 1) / spokes) * Math.PI * 2 - gap;
      const w = new THREE.Path();
      w.absarc(0, 0, r2, a0, a1, false);
      w.absarc(0, 0, r1, a1, a0, true);
      w.closePath();
      s.holes.push(w);
    }
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2, curveSegments: 8 });
  g.translate(0, 0, -0.0225);
  return g;
}

/** One iris blade, pivot at the origin, its point reaching just past the centre at (pivot, 0). */
function irisBlade(pivot: number, blades: number) {
  const fan = (Math.PI * 2) / blades;
  // The next blade's pivot, seen from this one: the blade covers the wedge between them and the centre.
  const nx = pivot - pivot * Math.cos(fan);
  const ny = pivot * Math.sin(fan);
  const s = new THREE.Shape();
  s.moveTo(0, -0.035);
  s.quadraticCurveTo(pivot * 0.55, -0.06, pivot + 0.07, 0.01);
  s.quadraticCurveTo(pivot * 0.62, ny * 0.75, nx + 0.03, ny + 0.06);
  s.quadraticCurveTo(-0.04, ny * 0.5, 0, -0.035);
  return new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.004, bevelSegments: 2, curveSegments: 18 });
}

// ---------------------------------------------------------------------------------------------
// Textures, drawn once on canvas

function useMonoFamily() {
  const [family, setFamily] = useState<string>();
  useEffect(() => {
    const css = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim() || "monospace";
    let live = true;
    void document.fonts.load(`600 48px ${css}`).finally(() => live && setFamily(css));
    return () => {
      live = false;
    };
  }, []);
  return family;
}

interface Pen {
  ctx: CanvasRenderingContext2D;
  /** Canvas pixels per scene unit. */
  k: number;
  c: number;
  family: string;
}

/** Letters along an arc, centred on `at` (radians clockwise from 12). Bottom arcs read left to right, upright. */
function arcText(pen: Pen, text: string, r: number, at: number, size: number, track: number, bottom = false) {
  const { ctx, k, c, family } = pen;
  ctx.font = `600 ${size * k}px ${family}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const widths = [...text].map((ch) => ctx.measureText(ch).width + track * k);
  const total = widths.reduce((a, b) => a + b, 0) / k;
  let a = bottom ? at + total / (2 * r) : at - total / (2 * r);
  [...text].forEach((ch, i) => {
    const w = widths[i]! / k / r;
    const mid = bottom ? a - w / 2 : a + w / 2;
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(bottom ? mid - Math.PI : mid);
    ctx.fillText(ch, 0, (bottom ? 1 : -1) * r * k);
    ctx.restore();
    a = bottom ? a - w : a + w;
  });
}

/** A phrase repeated round a whole ring, spaced to close up evenly. */
function ringText(pen: Pen, phrase: string, r: number, size: number) {
  const { ctx, k, family } = pen;
  ctx.font = `600 ${size * k}px ${family}`;
  const unit = ctx.measureText(phrase).width / k;
  const n = Math.max(1, Math.floor((Math.PI * 2 * r) / (unit * 1.04)));
  const spare = (Math.PI * 2 * r - n * unit) / (n * phrase.length);
  arcText(pen, phrase.repeat(n), r, 0, size, spare);
}

function ticks(pen: Pen, count: number, r0: number, r1: number, width: number) {
  const { ctx, k, c } = pen;
  ctx.lineWidth = width * k;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const s = Math.sin(a);
    const co = -Math.cos(a);
    ctx.moveTo(c + s * r0 * k, c + co * r0 * k);
    ctx.lineTo(c + s * r1 * k, c + co * r1 * k);
  }
  ctx.stroke();
}

function circle(pen: Pen, r: number, width: number) {
  const { ctx, k, c } = pen;
  ctx.lineWidth = width * k;
  ctx.beginPath();
  ctx.arc(c, c, r * k, 0, Math.PI * 2);
  ctx.stroke();
}

/** White where the metal is cut: the bezel's dial, each ring's legend, and the rosette on the movement plate. */
function engraving(family: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d")!;
  const pen: Pen = { ctx, k: TEX / 2 / R_ALL, c: TEX / 2, family };
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, TEX, TEX);
  ctx.fillStyle = ctx.strokeStyle = "#fff";

  // Bezel: a fine dial of 240 marks, minutes, fives, two border cuts, and the states on the top-left quarter.
  ticks(pen, 240, 2.415, 2.455, 0.0045);
  ticks(pen, 60, 2.38, 2.455, 0.007);
  ticks(pen, 12, 2.335, 2.455, 0.012);
  circle(pen, 2.47, 0.004);
  circle(pen, 2.1, 0.004);
  circle(pen, 2.325, 0.003);
  // The quarter to Midnight, hatched.
  for (let i = 0; i <= 90; i++) {
    const a = -Math.PI / 2 + (i / 90) * (Math.PI / 2);
    const { ctx: x, k, c } = pen;
    x.lineWidth = 0.004 * k;
    x.beginPath();
    x.moveTo(c + Math.sin(a) * 2.29 * k, c - Math.cos(a) * 2.29 * k);
    x.lineTo(c + Math.sin(a + 0.012) * 2.315 * k, c - Math.cos(a + 0.012) * 2.315 * k);
    x.stroke();
  }
  for (const [state, a] of Object.entries(ANGLE)) arcText(pen, state.toUpperCase(), 2.2, a, 0.085, 0.03);
  arcText(pen, "DOOMSDAY  ·  THE CIRCUIT BREAKER FOR AI STAMPEDES  ·  HEDERA TESTNET", 2.2, Math.PI, 0.05, 0.012, true);
  arcText(pen, "ONE HEADLINE · ONE HERD · ONE CLOCK", 2.2, Math.PI / 4, 0.05, 0.012);

  // The rings' legends, with graduations on their edges.
  ringText(pen, "ONE HEADLINE  ·  ONE HERD  ·  ONE CLOCK  ·  ", 1.835, 0.07);
  ticks(pen, 120, 1.905, 1.93, 0.004);
  ticks(pen, 120, 1.74, 1.765, 0.004);
  ringText(pen, "DAWN  ·  DUSK  ·  ECLIPSE  ·  MIDNIGHT  ·  ", 1.52, 0.064);
  ticks(pen, 72, 1.59, 1.605, 0.004);
  ringText(pen, `CLOCK ${deployment.clock}  ·  HEDERA TESTNET  ·  `, 1.23, 0.046);
  ticks(pen, 96, 1.155, 1.17, 0.0035);

  // The movement plate and the iris housing: a guilloché rosette.
  ctx.save();
  ctx.beginPath();
  ctx.arc(pen.c, pen.c, 1.02 * pen.k, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 0.0024 * pen.k;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(pen.c + Math.sin(a) * 0.38 * pen.k, pen.c - Math.cos(a) * 0.38 * pen.k, 0.56 * pen.k, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/** Spun metal: fine concentric grain, so reflections break up the way they do on a turned part. */
function spun(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "rgb(150,150,150)";
  ctx.fillRect(0, 0, size, size);
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 2600; i++) {
    const v = 110 + rand() * 110;
    ctx.strokeStyle = `rgba(${v},${v},${v},${0.25 + rand() * 0.35})`;
    ctx.lineWidth = 0.5 + rand() * 1.4;
    ctx.beginPath();
    const r = rand() * size * 0.5;
    const a = rand() * Math.PI * 2;
    ctx.arc(size / 2, size / 2, r, a, a + 0.4 + rand() * 4);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

/** A soft round falloff, for the light behind the rings and for dust. */
function falloff(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,0.4)");
  g.addColorStop(0.5, "rgba(255,255,255,0.06)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

// ---------------------------------------------------------------------------------------------
// The machine

const ease = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * Math.max(0, t)));
const damp = THREE.MathUtils.damp;

interface Live {
  state: State;
  ready: boolean;
  readyAt: number;
  amp: number;
  speed: number;
  phase: number;
  iris: number;
  heat: number;
  hand: number;
  shake: number;
  locked: boolean;
  color: THREE.Color;
}

function Machine({ live, family }: { live: RefObject<Live>; family: string }) {
  const parts = useMemo(() => {
    const cut = engraving(family);
    const grain = spun();
    const glow = falloff();
    const iron = (color: string, roughness: number, glowing: number) =>
      new THREE.MeshPhysicalMaterial({
        color,
        metalness: 1,
        roughness,
        roughnessMap: grain,
        bumpMap: cut,
        bumpScale: -1.6,
        emissive: EMERALD.clone(),
        emissiveMap: cut,
        emissiveIntensity: glowing,
        clearcoat: 0.35,
        clearcoatRoughness: 0.35,
        envMapIntensity: 1.15,
      });
    return {
      cut,
      glow,
      bezelMat: iron("#2c3134", 0.72, 0.5),
      ringMat: iron("#3b4246", 0.6, 0.55),
      plateMat: iron("#22272a", 0.8, 0.18),
      steel: new THREE.MeshPhysicalMaterial({ color: "#8d979b", metalness: 1, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
      blued: new THREE.MeshPhysicalMaterial({ color: "#3a4850", metalness: 1, roughness: 0.34, roughnessMap: grain, clearcoat: 1, clearcoatRoughness: 0.15 }),
      gearMat: new THREE.MeshPhysicalMaterial({ color: "#4a5154", metalness: 1, roughness: 0.38, roughnessMap: grain }),
      bezel: washer(BEZEL.rIn, BEZEL.rOut, BEZEL.depth, 0.035, 320),
      rings: RINGS.map((r) => washer(r.rIn, r.rOut, r.depth)),
      housing: washer(0.5, 0.66, 0.1, 0.025, 160),
      plate: planarUv(new THREE.CylinderGeometry(1.02, 1.02, 0.04, 160).rotateX(Math.PI / 2)),
      bigGear: gear(30, 0.52, 0.58, 0.16, 5),
      smallGear: gear(11, 0.18, 0.235, 0.07, 0),
      blade: irisBlade(0.5, 9),
      pin: new THREE.CylinderGeometry(0.026, 0.026, 1, 24),
      collar: new THREE.CylinderGeometry(0.05, 0.05, 0.03, 32),
      knurl: new THREE.BoxGeometry(0.022, 0.07, 0.2),
      index: (() => {
        const s = new THREE.Shape();
        s.moveTo(0, -0.17);
        s.lineTo(0.085, 0.02);
        s.quadraticCurveTo(0.07, 0.09, 0, 0.1);
        s.quadraticCurveTo(-0.07, 0.09, -0.085, 0.02);
        s.closePath();
        return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 3 });
      })(),
      // The lit sector of the bezel for each state: same UVs as the bezel, so only its engraving shows.
      sectors: Object.fromEntries(
        (Object.entries(ANGLE) as [State, number][]).map(([s, a]) => {
          const g = planarUv(new THREE.RingGeometry(2.085, 2.475, 96, 1, Math.PI / 2 - a - 0.24, 0.48));
          const m = new THREE.MeshBasicMaterial({ color: EMERALD.clone(), alphaMap: cut, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
          return [s, { g, m }];
        }),
      ) as Record<State, { g: THREE.BufferGeometry; m: THREE.MeshBasicMaterial }>,
      orb: new THREE.MeshBasicMaterial({ color: EMERALD.clone().multiplyScalar(3), toneMapped: false }),
      orbGlow: new THREE.MeshBasicMaterial({ map: glow, color: EMERALD.clone(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      // A glass dome over the core: it catches the softboxes, so the light reads as behind glass.
      glass: new THREE.MeshPhysicalMaterial({ color: "#ffffff", metalness: 0, roughness: 0.05, transmission: 1, thickness: 0.25, ior: 1.45, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 }),
      dome: new THREE.SphereGeometry(0.56, 64, 24, 0, Math.PI * 2, 0, Math.PI / 3.2).rotateX(Math.PI / 2),
      haloMat: new THREE.MeshBasicMaterial({ map: glow, color: EMERALD.clone(), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      gem: new THREE.MeshBasicMaterial({ color: EMERALD.clone().multiplyScalar(6), toneMapped: false }),
    };
  }, [family]);

  useEffect(
    () => () => {
      for (const v of Object.values(parts)) {
        if (v instanceof THREE.BufferGeometry || v instanceof THREE.Material || v instanceof THREE.Texture) v.dispose();
      }
      for (const g of parts.rings) g.dispose();
      for (const { g, m } of Object.values(parts.sectors)) {
        g.dispose();
        m.dispose();
      }
    },
    [parts],
  );

  const root = useRef<THREE.Group>(null);
  const gimbals = [useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const ringMeshes = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
  const hand = useRef<THREE.Group>(null);
  const blades = useRef<(THREE.Group | null)[]>([]);
  const big = useRef<THREE.Mesh>(null);
  const smalls = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
  const core = useRef<THREE.PointLight>(null);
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
    const target = l.ready ? SWING[l.state] : { amp: 1.05, speed: 0.18 };
    l.amp = damp(l.amp, target.amp, l.state === "Midnight" ? 2.4 : 1.2, dt);
    l.speed = damp(l.speed, target.speed, 1.2, dt);
    l.phase += dt * l.speed;
    l.iris = damp(l.iris, l.ready ? APERTURE[l.state] : 0, 2, dt);
    l.hand = damp(l.hand, ANGLE[l.state], 3, dt);
    const midnight = l.state === "Midnight";
    l.heat = damp(l.heat, midnight ? 1 : 0, 2.2, dt);
    l.color.copy(EMERALD).lerp(CRIMSON, l.heat);
    // Changing colour, the light browns out and comes back, so it never sits on the muddy mix between.
    const dip = 1 - 0.9 * Math.sin(Math.PI * l.heat);
    // The clunk when the rings lock.
    if (midnight && !l.locked && l.amp < 0.03) {
      l.locked = true;
      l.shake = 1;
    }
    if (!midnight) l.locked = false;
    l.shake = damp(l.shake, 0, 4, dt);

    // Assembly once the Clock has been read: each ring flies in from further out, outermost first.
    const since = l.ready ? t - l.readyAt : -1;
    const power = ease(since / 1.6);

    const p = pointer.current;
    p.x = damp(p.x, p.tx, 2.5, dt);
    p.y = damp(p.y, p.ty, 2.5, dt);
    const scrolled = Math.min(1.2, window.scrollY / window.innerHeight);

    const g = root.current;
    if (g) {
      const wide = viewport.aspect > 1.15;
      const fit = Math.min(1, (viewport.width * (wide ? 0.55 : 0.95)) / 5.6);
      g.scale.setScalar(fit * (0.92 + 0.08 * power));
      g.position.x = (wide ? viewport.width * 0.22 : 0) + Math.sin(t * 9) * 0.02 * l.shake;
      g.position.y = (wide ? 0 : viewport.height * 0.12) + scrolled * 1.6 + Math.sin(t * 0.6) * 0.04;
      g.rotation.x = -0.12 + p.y * 0.22 + scrolled * 0.55;
      g.rotation.y = -0.32 + p.x * 0.3 - scrolled * 0.25;
      g.rotation.z = Math.sin(t * 0.21) * 0.02;
    }
    camera.lookAt(0, 0, 0);

    const swing = [
      [0.9, 0.3],
      [1.17, 1.7],
      [1.43, 2.9],
    ] as const;
    gimbals.forEach((ref, i) => {
      const gm = ref.current;
      if (!gm) return;
      const [f, off] = swing[i]!;
      const a = l.amp * (0.82 + i * 0.1) * Math.sin(l.phase * f + off);
      if (i === 1) gm.rotation.y = a;
      else gm.rotation.x = a;
      const arrive = ease((since - 0.15 * i) / 1.3);
      const mesh = ringMeshes[i]?.current;
      if (mesh) mesh.scale.setScalar(0.7 + 0.3 * arrive);
    });

    if (hand.current) hand.current.rotation.z = -l.hand;
    blades.current.forEach((b) => {
      if (b) b.rotation.z = 0.08 + l.iris * 0.58;
    });
    const turn = t * (midnight ? 0.02 : 0.16) * (0.4 + l.speed);
    if (big.current) big.current.rotation.z = turn;
    smalls.forEach((ref, i) => {
      if (ref.current) ref.current.rotation.z = (-turn * 30) / 11 + i * 0.3;
    });

    // Light: the engraving glows with the Clock's colour, brighter as power comes up.
    const pulse = 0.85 + 0.15 * Math.sin(t * (midnight ? 3.2 : 1.4));
    for (const m of [parts.bezelMat, parts.ringMat]) {
      m.emissive.copy(l.color);
      m.emissiveIntensity = power * (0.45 + 0.4 * l.heat) * pulse * dip;
    }
    parts.plateMat.emissive.copy(l.color);
    parts.plateMat.emissiveIntensity = power * 0.08 * dip;
    parts.orb.color.copy(l.color).multiplyScalar((1.5 + 2.5 * power * pulse) * dip);
    parts.orbGlow.color.copy(l.color).multiplyScalar((0.6 + 1.6 * power * pulse) * dip);
    parts.gem.color.copy(l.color).multiplyScalar((3 + 4 * power) * dip);
    parts.haloMat.color.copy(l.color);
    parts.haloMat.opacity = (0.1 + 0.28 * power) * (0.9 + 0.1 * pulse) * dip;
    for (const [s, { m }] of Object.entries(parts.sectors) as [State, { m: THREE.MeshBasicMaterial }][]) {
      m.color.copy(l.color).multiplyScalar(2.6 * dip);
      m.opacity = damp(m.opacity, s === l.state && l.ready ? power * pulse : 0, 3, dt);
    }
    if (core.current) {
      core.current.color.copy(l.color);
      core.current.intensity = power * (4 + 3 * (1 - l.iris * 0.5)) * pulse * dip;
    }
    for (const r of rims) {
      if (r.current) {
        r.current.color.copy(l.color);
        r.current.intensity = 9 * power * dip;
      }
    }
  });

  const pin = (from: number, to: number, axis: "x" | "y", side: 1 | -1, key: string) => {
    const len = to - from;
    const mid = side * (from + len / 2);
    return (
      <group key={key}>
        <mesh geometry={parts.pin} material={parts.steel} position={axis === "x" ? [mid, 0, 0] : [0, mid, 0]} rotation={axis === "x" ? [0, 0, Math.PI / 2] : [0, 0, 0]} scale={[1, len, 1]} />
        <mesh
          geometry={parts.collar}
          material={parts.steel}
          position={axis === "x" ? [side * to, 0, 0] : [0, side * to, 0]}
          rotation={axis === "x" ? [0, 0, Math.PI / 2] : [0, 0, 0]}
        />
      </group>
    );
  };

  return (
    <group ref={root}>
      {/* The light the rings stand in front of; it shows through every gap. */}
      <mesh position={[0, 0, -2.4]} material={parts.haloMat}>
        <planeGeometry args={[7.5, 7.5]} />
      </mesh>
      <pointLight ref={rims[0]} position={[-3.2, 2.6, -2.2]} distance={9} decay={1.6} />
      <pointLight ref={rims[1]} position={[3, -2.4, -2]} distance={9} decay={1.6} />
      <pointLight ref={core} position={[0, 0, 0.6]} distance={5} decay={1.8} />

      {/* The bezel: fixed, engraved, knurled round its edge. */}
      <mesh geometry={parts.bezel} material={parts.bezelMat} />
      <Knurl geometry={parts.knurl} material={parts.steel} />
      {(Object.keys(ANGLE) as State[]).map((s) => (
        <mesh key={s} geometry={parts.sectors[s].g} material={parts.sectors[s].m} position={[0, 0, BEZEL.depth / 2 + 0.002]} />
      ))}
      <group ref={hand}>
        <group position={[0, BEZEL.rOut + 0.2, -0.025]}>
          <mesh geometry={parts.index} material={parts.steel} />
          <mesh position={[0, 0.02, 0.075]} material={parts.gem}>
            <sphereGeometry args={[0.03, 24, 24]} />
          </mesh>
        </group>
      </group>
      {pin(RINGS[0].rOut - 0.01, BEZEL.rIn + 0.04, "x", 1, "b1")}
      {pin(RINGS[0].rOut - 0.01, BEZEL.rIn + 0.04, "x", -1, "b2")}

      {/* Three gimbals, each pinned inside the last. */}
      <group ref={gimbals[0]}>
        <mesh ref={ringMeshes[0]} geometry={parts.rings[0]} material={parts.ringMat} />
        {pin(RINGS[1].rOut - 0.01, RINGS[0].rIn + 0.03, "y", 1, "r1")}
        {pin(RINGS[1].rOut - 0.01, RINGS[0].rIn + 0.03, "y", -1, "r2")}
        <group ref={gimbals[1]}>
          <mesh ref={ringMeshes[1]} geometry={parts.rings[1]} material={parts.ringMat} />
          {pin(RINGS[2].rOut - 0.01, RINGS[1].rIn + 0.03, "x", 1, "r3")}
          {pin(RINGS[2].rOut - 0.01, RINGS[1].rIn + 0.03, "x", -1, "r4")}
          <group ref={gimbals[2]}>
            <mesh ref={ringMeshes[2]} geometry={parts.rings[2]} material={parts.ringMat} />
          </group>
        </group>
      </group>

      {/* The core: an iris over the light, a gear train behind it, all on an engraved plate. */}
      <mesh geometry={parts.plate} material={parts.plateMat} position={[0, 0, -0.5]} />
      <mesh ref={big} geometry={parts.bigGear} material={parts.gearMat} position={[0, 0, -0.38]} />
      {[0.55, 3.75].map((a, i) => (
        <mesh key={a} ref={smalls[i]} geometry={parts.smallGear} material={parts.gearMat} position={[Math.cos(a) * 0.745, Math.sin(a) * 0.745, -0.38]} />
      ))}
      <mesh position={[0, 0, -0.2]} material={parts.orb}>
        <sphereGeometry args={[0.14, 32, 32]} />
      </mesh>
      <mesh position={[0, 0, -0.08]} material={parts.orbGlow}>
        <planeGeometry args={[1.5, 1.5]} />
      </mesh>
      <mesh geometry={parts.dome} material={parts.glass} position={[0, 0, -0.42]} />
      <mesh geometry={parts.housing} material={parts.bezelMat} position={[0, 0, 0.02]} />
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.006 * i - 0.03]} rotation={[0, 0, a + Math.PI]}>
            <group
              ref={(el) => {
                blades.current[i] = el;
              }}
            >
              <mesh geometry={parts.blade} material={parts.blued} rotation={[0.07, -0.05, 0]} />
            </group>
          </group>
        );
      })}
    </group>
  );
}

/** Knurling round the bezel's outer edge: 180 small cuts, one draw call. */
function Knurl({ geometry, material }: { geometry: THREE.BufferGeometry; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = 180;
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      o.position.set(Math.cos(a) * (BEZEL.rOut + 0.012), Math.sin(a) * (BEZEL.rOut + 0.012), 0);
      o.rotation.set(0, 0, a - Math.PI / 2);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[geometry, material, count]} />;
}

/** Fine dust drifting in the light. */
function Dust() {
  const ref = useRef<THREE.Points>(null);
  const { geometry, material } = useMemo(() => {
    const n = 420;
    const pos = new Float32Array(n * 3);
    let seed = 11;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < n; i++) {
      const r = 1.2 + rand() * 4.2;
      const a = rand() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (rand() - 0.5) * 6;
      pos[i * 3 + 2] = Math.sin(a) * r - 1.5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ size: 0.022, color: "#7fe7c1", map: falloff(), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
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

function Studio() {
  // Softboxes for the metal to reflect: a broad key overhead, a strip each side, a low fill.
  return (
    <Environment resolution={512} frames={1}>
      <Lightformer form="rect" intensity={2.2} position={[0, 5, 4]} rotation-x={-Math.PI / 3} scale={[10, 3, 1]} />
      <Lightformer form="rect" intensity={1.4} position={[-6, 0.5, 2]} rotation-y={Math.PI / 2.4} scale={[1.2, 8, 1]} />
      <Lightformer form="rect" intensity={0.9} position={[6, 1, 1]} rotation-y={-Math.PI / 2.4} scale={[1.2, 8, 1]} />
      <Lightformer form="rect" intensity={0.35} position={[0, -5, 3]} rotation-x={Math.PI / 3} scale={[10, 2, 1]} />
      <Lightformer form="ring" intensity={0.8} color="#34d399" position={[0, 0, -6]} scale={5} />
    </Environment>
  );
}

function Scene({ state, ready, family }: Props & { family: string }) {
  const live = useRef<Live>({
    state: state ?? "Dawn",
    ready,
    readyAt: 0,
    amp: 1.05,
    speed: 0.18,
    phase: 0,
    iris: 0,
    heat: 0,
    hand: ANGLE.Dawn,
    shake: 0,
    locked: false,
    color: EMERALD.clone(),
  });
  useFrame(({ clock }) => {
    const l = live.current;
    if (state) l.state = state;
    if (ready && !l.ready) l.readyAt = clock.elapsedTime;
    l.ready = ready;
  });
  return (
    <>
      <color attach="background" args={["#060708"]} />
      <ambientLight intensity={0.08} />
      <directionalLight position={[-4, 6, 6]} intensity={0.9} />
      <Studio />
      <Machine live={live} family={family} />
      <Dust />
      <EffectComposer multisampling={4}>
        <Bloom mipmapBlur intensity={1.05} luminanceThreshold={0.9} luminanceSmoothing={0.25} radius={0.78} />
        <ToneMapping mode={ToneMappingMode.AGX} />
      </EffectComposer>
    </>
  );
}

export default function Astrolabe({ state, ready }: Props) {
  const family = useMonoFamily();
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
      {family && (
        <Canvas
          flat
          frameloop={onScreen && visible ? "always" : "never"}
          dpr={[1, 1.75]}
          camera={{ fov: 30, near: 0.1, far: 60, position: [0, 0, 10.5] }}
          gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
        >
          <Scene state={state} ready={ready} family={family} />
        </Canvas>
      )}
    </div>
  );
}
