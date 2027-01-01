import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  // The Telegram bot links here: it cannot link to "localhost".
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
