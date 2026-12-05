import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    loader: 'custom',
    loaderFile: './lib/cloudinary-loader.ts',
    imageSizes: [64, 96, 128, 192, 256, 320],
    deviceSizes: [480, 640, 828, 1080],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

export default nextConfig;
