import type { NextConfig } from "next";

// The demos run in locked frames. These keep them on this site's own files even if one is opened by itself.
const demoLimits = "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; connect-src 'self' data: blob:; form-action 'none'; base-uri 'none'; frame-src 'self' data: blob:; frame-ancestors 'self'; sandbox allow-scripts allow-forms allow-popups allow-modals";

const nextConfig: NextConfig = {
  reactCompiler: true,
  allowedDevOrigins: ["127.0.0.1"],
  async headers() {
    return [{ source: "/demos/:path*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }, { key: "Content-Security-Policy", value: demoLimits }, { key: "X-Content-Type-Options", value: "nosniff" }] }];
  },
};

export default nextConfig;
