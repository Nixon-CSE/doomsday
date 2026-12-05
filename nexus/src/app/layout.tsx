import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

// Link previews need absolute image URLs. Vercel sets its production domain at build time; a local
// build points at the dev server.
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "Doomsday Nexus",
  description: "The Doomsday Clock for AI stampedes, live on Hedera testnet: herd detection, on-chain halts and the Tribunal's verdicts.",
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
