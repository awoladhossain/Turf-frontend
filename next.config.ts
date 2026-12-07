import type { NextConfig } from 'next';

// Public HTTPS door to the Docker API on this PC. Vercel proxies /api here so
// the browser stays on the Vercel host and the login cookie remains first-party.
// This quick-tunnel address changes every time cloudflared restarts.
const apiProxyTarget = (
  process.env.API_PROXY_TARGET || 'https://reveal-administrator-explained-bar.trycloudflare.com'
).replace(/\/$/, '');

const nextConfig: NextConfig = {
  /* config options here */
  output: 'standalone',
  allowedDevOrigins: ['192.168.0.107', 'localhost:3000'],
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${apiProxyTarget}/api/:path*`,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
};

export default nextConfig;
