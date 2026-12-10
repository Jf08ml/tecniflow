import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  schemaFilter: ["public"],
  // Supabase: se crean las políticas/roles de RLS, pero no se tocan los roles del sistema.
  entities: { roles: { provider: "supabase" } },
  dbCredentials: {
    // Para migraciones usa la conexión directa o el pooler en modo sesión (puerto 5432).
    url: process.env.DATABASE_MIGRATION_URL ?? process.env.DATABASE_URL!,
  },
});
