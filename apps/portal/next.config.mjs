/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@kixu/shared"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "img.gamepix.com" },
      { protocol: "https", hostname: "img.gamemonetize.com" },
      { protocol: "https", hostname: "img.gamedistribution.com" },
    ],
  },
};

export default nextConfig;
