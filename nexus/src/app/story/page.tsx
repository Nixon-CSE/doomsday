import type { Metadata } from "next";
import { Experience } from "@/components/landing/Experience";

export const metadata: Metadata = {
  title: "The story · Doomsday",
  description: "One stampede, replayed from a saved drill on Hedera testnet: the headline, the herd, Midnight, the judges, the other chain, and the proof.",
};

export default function StoryPage() {
  return <Experience part="story" />;
}
