import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
  }
  // Local `prisma dev` (embedded Postgres) breaks for good after ~30 connections are cut
  // without a proper close (e.g. when Next's dev server drops a render or worker that still
  // holds one). Set DATABASE_POOL_MAX=1 there: connections then close as soon as they are
  // idle, so none is left open to be cut. Hosted Postgres uses the pg defaults.
  const max = Number(process.env.DATABASE_POOL_MAX) || undefined;
  const adapter = new PrismaPg({
    connectionString,
    ...(max ? { max, idleTimeoutMillis: 1 } : {}),
  });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

/** Single Prisma client per process (avoids exhausting connections during HMR). */
export const db: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
