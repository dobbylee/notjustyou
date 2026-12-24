import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep `next dev` from writing its own sections into the tracked AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
