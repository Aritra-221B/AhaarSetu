/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    // Linting runs as a separate CI step (`npm run lint`) with the repo's flat config.
    ignoreDuringBuilds: true,
  },
};

module.exports = nextConfig;
