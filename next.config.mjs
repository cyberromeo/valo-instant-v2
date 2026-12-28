/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  images: {
    qualities: [70, 75],
    remotePatterns: [{ protocol: "https", hostname: "media.valorant-api.com" }],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2592000,
  },
  outputFileTracingRoot: process.cwd(),
  // Node 22+ loads the module-sync export via firebase-admin/auth → jwks-rsa.
  // Next 15 traces only the CommonJS entry, which breaks a cold serverless start.
  outputFileTracingIncludes: {
    "/api/riot/lookup": ["./node_modules/lru-cache/dist/esm/**/*.js", "./node_modules/lru-cache/dist/esm/package.json"],
  },
};
export default nextConfig;
