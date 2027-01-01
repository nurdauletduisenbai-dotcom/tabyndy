import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // The Telegram bot links here: it cannot link to "localhost".
  allowedDevOrigins: ["127.0.0.1"],
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
};

export default nextConfig;
