"use client";

/**
 * Scroll-driven text motion, set up once per section from data attributes, so the markup says what
 * moves and the motion code stays in one place:
 *   data-split="lines"             each line rises out of its own mask
 *   data-split="chars" | "words"   letters rise into place / words lift out of a blur
 *   data-scramble                  the text decodes from noise, like a wire coming in
 *   data-count="59.11" data-dp="2" a number rolls up from zero
 *   data-rise                      fades and lifts in
 */
import gsap from "gsap";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { type RefObject, useLayoutEffect } from "react";

let registered = false;
export function gsapReady() {
  if (!registered && typeof window !== "undefined") {
    gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);
    registered = true;
  }
  return gsap;
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useReveal(root: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run when the words change
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || reduced()) return;
    gsapReady();
    const ctx = gsap.context(() => {
      const at = (target: Element, start = "top 82%") => ({ trigger: target, start, toggleActions: "play none none reverse" });

      for (const node of el.querySelectorAll<HTMLElement>("[data-split='lines']")) {
        const split = SplitText.create(node, { type: "lines", mask: "lines" });
        gsap.from(split.lines, { yPercent: 105, duration: 1.15, ease: "expo.out", stagger: 0.09, scrollTrigger: at(node) });
      }
      for (const node of el.querySelectorAll<HTMLElement>("[data-split]:not([data-split='lines'])")) {
        const by = node.dataset.split === "chars" ? "chars" : "words";
        const split = SplitText.create(node, { type: by === "chars" ? "lines,chars" : "words", mask: by === "chars" ? "lines" : undefined });
        gsap.from(by === "chars" ? split.chars : split.words, {
          yPercent: by === "chars" ? 115 : 40,
          opacity: by === "chars" ? 1 : 0,
          filter: by === "chars" ? "none" : "blur(8px)",
          rotate: by === "chars" ? 4 : 0,
          duration: by === "chars" ? 0.9 : 0.8,
          ease: "expo.out",
          stagger: by === "chars" ? 0.018 : 0.035,
          scrollTrigger: at(node),
        });
      }
      for (const node of el.querySelectorAll<HTMLElement>("[data-scramble]")) {
        const text = node.textContent ?? "";
        gsap.set(node, { scrambleText: { text: "", chars: "" } });
        gsap.to(node, { duration: 2.2, scrambleText: { text, chars: "█▓▒░<>/#01", revealDelay: 0.25, speed: 0.6 }, ease: "none", scrollTrigger: at(node, "top 78%") });
      }
      for (const node of el.querySelectorAll<HTMLElement>("[data-count]")) {
        const to = Number(node.dataset.count);
        const dp = Number(node.dataset.dp ?? 0);
        const value = { n: 0 };
        gsap.to(value, {
          n: to,
          duration: 1.8,
          ease: "power3.out",
          scrollTrigger: at(node),
          onUpdate: () => {
            node.textContent = value.n.toFixed(dp);
          },
        });
      }
      for (const node of el.querySelectorAll<HTMLElement>("[data-rise]")) {
        gsap.from(node, { y: 28, opacity: 0, duration: 1, ease: "expo.out", delay: Number(node.dataset.rise || 0), scrollTrigger: at(node) });
      }
    }, el);
    return () => ctx.revert();
  }, deps);
}
