import type { Metadata, Viewport } from "next";
import { Antonio, Cinzel, Inter_Tight, Michroma } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// The brand's three faces (brand/README.md), self-hosted at build time, plus a plain sans for reading.
const michroma = Michroma({ weight: "400", subsets: ["latin"], variable: "--font-mark", display: "swap" });
const cinzel = Cinzel({ weight: ["400", "500", "600"], subsets: ["latin"], variable: "--font-display", display: "swap" });
const antonio = Antonio({ weight: ["300", "400", "600"], subsets: ["latin"], variable: "--font-label", display: "swap" });
const interTight = Inter_Tight({ weight: ["300", "400", "500"], subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "Doomsday Nexus",
  description: "The Doomsday Clock for AI stampedes, live on Hedera testnet: herd detection, on-chain halts and the Tribunal's verdicts.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#020604",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${michroma.variable} ${cinzel.variable} ${antonio.variable} ${interTight.variable}`}>
      <body>{children}</body>
    </html>
  );
}
