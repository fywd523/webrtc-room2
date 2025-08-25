import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    // This allows the Next.js dev server to accept requests from the
    // Firebase Studio development environment.
    allowedDevOrigins: [
      '*.cluster-gizzoza7hzhfyxzo5d76y3flkw.cloudworkstations.dev',
    ],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },
  // 添加 webpack 配置
  webpack: (config) => {
    // 处理 Handlebars 文件
    config.module.rules.push({
      test: /\.hbs$/,
      use: [
        {
          loader: 'handlebars-loader',
          options: {
            helperDirs: [__dirname + '/src/helpers'],
          },
        },
      ],
    });
    config.externals.push({
      sqlite3: 'commonjs sqlite3',
    });
    return config;
  },
};

export default nextConfig;
