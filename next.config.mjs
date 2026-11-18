/** @type {import('next').NextConfig} */
const API_ORIGIN = process.env.API_ORIGIN ?? 'http://localhost:8000';

const nextConfig = {
  poweredByHeader: false,
  // Lets a second dev server (e.g. mocks off) run without clobbering .next
  distDir: process.env.NEXT_DIST_DIR || '.next',
  async rewrites() {
    // Dev only: proxy /api to FastAPI so cookies stay same-origin.
    // In prod Caddy does this.
    if (process.env.NEXT_PUBLIC_USE_MOCKS === '1') return [];
    return [{ source: '/api/:path*', destination: `${API_ORIGIN}/api/:path*` }];
  },
};

export default nextConfig;
