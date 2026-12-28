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
};
export default nextConfig;
