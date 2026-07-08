import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The engine and content packages ship as TypeScript source (consumed from `src/`),
  // so Next must transpile them. This is also what enforces that they carry no build step.
  transpilePackages: ['@historicism/engine', '@historicism/content'],
  eslint: {
    // The whole monorepo is linted from the root with a single flat config
    // (`npm run lint`); don't run Next's separate ESLint pass during build.
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
