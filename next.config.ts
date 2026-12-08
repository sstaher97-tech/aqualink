import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // photos are resized in the browser first; Vercel caps a request body at 4.5 MB
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
};
export default nextConfig;
