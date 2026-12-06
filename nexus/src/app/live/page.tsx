import type { Metadata } from "next";
import { Experience } from "@/components/landing/Experience";

export const metadata: Metadata = {
  title: "Live · Doomsday",
  description: "The Doomsday Clock, the five agents and the three judges, read live from Hedera testnet, with replays of recorded drills.",
};

export default function LivePage() {
  return <Experience part="live" />;
}
