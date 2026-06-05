import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The PWA manifest is served statically from public/manifest.json.
  // Link it from app/layout.tsx via the Metadata API, e.g.:
  //   export const metadata = { manifest: "/manifest.json" }
  //
  // Note: next-pwa (webpack-based) is intentionally NOT wired up here —
  // Next.js 16 builds with Turbopack by default, and a webpack-injecting
  // plugin would break `next build`. Add a Turbopack-compatible service
  // worker (e.g. Serwist) later if offline support is needed.
};

export default nextConfig;
