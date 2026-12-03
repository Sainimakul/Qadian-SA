const constituencyId = process.env.NEXT_PUBLIC_CONSTITUENCY_ID || "qadian";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  allowedDevOrigins: ['192.168.0.2'],
  typescript: {
    ignoreBuildErrors: true,
  },
  distDir: `.next-${constituencyId}`,
};

export default nextConfig;
