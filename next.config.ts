import type { NextConfig } from "next";

// O navegador fala só com o Next; as chamadas /api/* são repassadas ao backend.
// Assim a API não precisa liberar CORS.
const backendUrl = process.env.BACKEND_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
  },
};

export default nextConfig;
