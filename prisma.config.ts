import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a direct (non-pooled) connection. On Neon the integration
    // sets DATABASE_URL_UNPOOLED; locally it is unset and DATABASE_URL is used.
    url: process.env.DATABASE_URL_UNPOOLED || env("DATABASE_URL"),
  },
});
