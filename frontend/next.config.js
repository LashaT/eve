/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['three', '@react-three/fiber', '@react-three/drei'],
  experimental: {
    esmExternals: false
  },
  webpack: (config, { isServer }) => {
    // Handle Three.js module resolution issues
    config.resolve.alias = {
      ...config.resolve.alias,
      'webgl-sdf-generator': false,
      'bidi-js': false
    }
    
    // Ignore missing optional dependencies
    config.resolve.fallback = {
      ...config.resolve.fallback,
      'webgl-sdf-generator': false,
      'bidi-js': false
    }

    // Handle canvas for server-side rendering
    if (isServer) {
      config.externals = [...config.externals, 'canvas']
    }

    return config
  }
};

module.exports = nextConfig;
