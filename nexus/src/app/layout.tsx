import type { Metadata, Viewport } from "next";
import { Big_Shoulders_Stencil, Instrument_Serif, JetBrains_Mono, Unbounded } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// Four faces, self-hosted at build time: a wide display face for the big words, an editorial serif
// for the story, a stencil for alarms, and a mono for every number and hash.
const display = Unbounded({ weight: ["400", "600", "800"], subsets: ["latin"], variable: "--font-unbounded", display: "swap" });
const serif = Instrument_Serif({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], variable: "--font-instrument", display: "swap" });
const stencil = Big_Shoulders_Stencil({ weight: ["700", "900"], subsets: ["latin"], variable: "--font-stencil", display: "swap" });
const mono = JetBrains_Mono({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

// Link previews need absolute image URLs. Vercel sets its production domain at build time; a local
// build points at the dev server.
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "Doomsday · the circuit breaker for AI stampedes",
  description: "When a herd of AI trading agents rushes the same headline, Doomsday freezes the pool on-chain on Hedera, then three AI judges check the story.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#040706",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${serif.variable} ${stencil.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
