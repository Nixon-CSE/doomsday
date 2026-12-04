import type { NextConfig } from "next";

// Nexus is static: every number on the page is read in the browser from Hedera's public mirror
// node, so there is no server to run and nothing secret to hold.
const config: NextConfig = {
  output: "export",
  reactStrictMode: true,
  poweredByHeader: false,
};

export default config;
