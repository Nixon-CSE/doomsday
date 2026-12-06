"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Hero } from "@/components/home/Hero";
import { Landing } from "@/components/home/Landing";
import { gsapReady } from "@/components/landing/motion";
import { Header } from "@/components/site/Header";
import { LOADER_MIN_MS, Loader } from "@/components/site/Loader";
import { useLive } from "@/components/site/useLive";

/** If the mirror node doesn't answer, open the page anyway; the readings say what's missing. */
const GIVE_UP_MS = 6_000;
/** Once the Clock is read, the dial holds its state this long before the doors open. */
const HOLD_MS = 550;

/**
 * The landing page. While the first reads come back from Hedera the hero's scene assembles in the middle
 * of the screen under the loader's readings; then it glides aside for the headline, and the page opens.
 */
export default function Home() {
  const live = useLive();
  const [minWait, setMinWait] = useState(true);
  const [gaveUp, setGaveUp] = useState(false);
  const [held, setHeld] = useState(false);
  const lenis = useRef<Lenis>(null);

  useEffect(() => {
    const min = setTimeout(() => setMinWait(false), LOADER_MIN_MS);
    const giveUp = setTimeout(() => setGaveUp(true), GIVE_UP_MS);
    return () => {
      clearTimeout(min);
      clearTimeout(giveUp);
    };
  }, []);

  const read = !!live.clock;
  useEffect(() => {
    if (!read) return;
    const t = setTimeout(() => setHeld(true), HOLD_MS);
    return () => clearTimeout(t);
  }, [read]);

  const booted = !minWait && (held || gaveUp);

  useEffect(() => {
    const gsap = gsapReady();
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const smooth = new Lenis({ lerp: 0.09, smoothWheel: !reduced });
    lenis.current = smooth;
    smooth.stop();
    smooth.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => smooth.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      smooth.destroy();
      lenis.current = null;
    };
  }, []);

  useEffect(() => {
    if (!booted) return;
    lenis.current?.start();
    ScrollTrigger.refresh();
  }, [booted]);

  const lines = [
    { label: "MIRROR NODE", value: "testnet.mirrornode.hedera.com", done: !!live.block || !!live.clock },
    {
      label: "NEWEST BLOCK",
      ...(live.block ? { value: `#${live.block.number.toLocaleString("en-US")} · ${live.took.block} ms` } : {}),
      done: !!live.block,
    },
    {
      label: "CLOCK",
      ...(live.clock ? { value: `state() → ${live.clock.state.toUpperCase()} · ${live.took.clock} ms` } : {}),
      done: !!live.clock,
    },
  ];

  return (
    <>
      <Loader show={!booted} lines={lines} state={live.clock?.state} />
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: booted ? 1 : 0 }} transition={{ duration: 1.2, delay: booted ? 1.6 : 0 }}>
        <Header state={live.clock?.state} block={live.block} />
      </motion.div>
      <main>
        <Hero live={live} ready={booted} progress={lines.filter((l) => l.done).length / lines.length} />
        <Landing live={live} />
      </main>
    </>
  );
}
