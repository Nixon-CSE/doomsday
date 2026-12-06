"use client";

import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

export const EMERALD = new THREE.Color("#10b981");
export const CRIMSON = new THREE.Color("#ef4444");

/** Seeded random numbers, so every visit builds the same shapes. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** A soft round falloff, for glows and dust. */
export function falloff(): THREE.CanvasTexture {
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

/** Softboxes for the metal to reflect: a broad key overhead, a strip each side, a low fill, an emerald ring behind. */
export function Studio() {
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
