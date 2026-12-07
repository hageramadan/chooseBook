import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    unoptimized: false,
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'admin.ekhtarktabak.com',
        port: '',
        pathname: '/storage/**',
      },
      {
        protocol: 'https',
        hostname: 'admin.ekhtarktabak.com',
        port: '',
        pathname: '/storage/**',
      },
      {
        protocol: 'https',
        hostname: 'admin.ekhtarktabak.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'admin.ekhtarktabak.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'http', // في حالة استخدام http للتطوير المحلي
        hostname: 'localhost',
        port: '',
        pathname: '/**',
      },
    ],
    qualities: [75, 90], // إضافة جودة 90 إلى القائمة المسموحة
    domains: [], // أضف أي domains تحتاجها هنا
  },
};

export default nextConfig;


