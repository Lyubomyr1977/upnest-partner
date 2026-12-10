import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    // Car photos may come from Google Drive / Sheets links later; add hosts here.
    remotePatterns: [],
  },
};

export default nextConfig;
