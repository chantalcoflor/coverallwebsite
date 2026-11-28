import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Local `prisma dev` (DATABASE_POOL_MAX set) can't take many parallel connections:
  // prerender with one worker there. Hosted builds keep the defaults.
  ...(process.env.DATABASE_POOL_MAX
    ? {
        experimental: {
          staticGenerationMinPagesPerWorker: 100_000,
          staticGenerationMaxConcurrency: 4,
        },
      }
    : {}),
  partialPrefetching: true,
  // The PDF order form reads the logo from disk; ship it with the serverless functions.
  outputFileTracingIncludes: { "/**": ["./public/brand/logo-horizontal.png"] },
  // Node-only libraries used in route handlers / server code
  serverExternalPackages: ["@react-pdf/renderer", "pg", "nodemailer"],
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      // Vercel Blob (product/project images uploaded in admin)
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  async redirects() {
    // The dealer program became the agent program.
    return [{ source: "/dealers", destination: "/agents", permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  turbopack: {
    // Pin the project root (a stray lockfile exists in the user's home folder).
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
