import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // Developer-maintained built-in feature registry.
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Providers with a pooled runtime URL often require a direct connection
    // for migrations (Neon, Supabase, etc.). Fall back to DATABASE_URL.
    url: process.env.DIRECT_URL || env("DATABASE_URL"),
  },
});
