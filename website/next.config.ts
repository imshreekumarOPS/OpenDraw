import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  devIndicators: {
    appIsrStatus: false,
  },
  // Allow all standard private LAN subnets so any device on the local
  // network (iPads, phones, other laptops) can access the dev server.
  // allowedDevOrigins is a TOP-LEVEL key in Next.js 16+ (not inside experimental).
  allowedDevOrigins: [
    '192.168.*.*',
    '10.*.*.*',
    '172.16.*.*',
    '172.17.*.*',
    '172.18.*.*',
    '172.19.*.*',
    '172.20.*.*',
    '172.21.*.*',
    '172.22.*.*',
    '172.23.*.*',
    '172.24.*.*',
    '172.25.*.*',
    '172.26.*.*',
    '172.27.*.*',
    '172.28.*.*',
    '172.29.*.*',
    '172.30.*.*',
    '172.31.*.*',
  ],

  webpack(config) {
    // Force a single instance of yjs and konva across ALL packages that import them.
    // y-websocket, y-indexeddb, react-konva etc. each have their own copy in their
    // node_modules; without this alias webpack bundles multiple copies, which breaks
    // Yjs instanceof checks (CRDT merging silently fails) and triggers the
    // "Yjs was already imported" / "Several Konva instances detected" warnings.
    config.resolve.alias = {
      ...config.resolve.alias,
      yjs: path.resolve('./node_modules/yjs'),
      konva: path.resolve('./node_modules/konva'),
    };
    return config;
  },
};

export default nextConfig;
