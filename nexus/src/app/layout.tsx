import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// Three faces, self-hosted at build time: a high-contrast serif for the big words, Geist for reading,
// and Geist Mono for every number, hash and label read off the chain.
const serif = Instrument_Serif({ weight: "400", style: ["normal", "italic"], subsets: ["latin"], variable: "--font-instrument", display: "swap" });
const sans = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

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
  themeColor: "#060708",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        {children}
        <div className="grain" aria-hidden />
      </body>
    </html>
  );
}
