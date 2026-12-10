import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type DB = PostgresJsDatabase<typeof schema>;

/**
 * Una sola conexión por proceso (en desarrollo el módulo se recarga, así que se
 * guarda en globalThis). `prepare: false` es necesario con el pooler de Supabase
 * en modo transacción (puerto 6543).
 */
const globalForDb = globalThis as unknown as { tfDb?: DB };

function getDb(): DB {
  if (globalForDb.tfDb) return globalForDb.tfDb;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL en .env.local");
  const instance = drizzle(postgres(url, { prepare: false, max: 5 }), { schema });
  globalForDb.tfDb = instance;
  return instance;
}

/** Se conecta la primera vez que se usa, no al importar el módulo. */
export const db = new Proxy({} as DB, {
  get: (_, prop) => Reflect.get(getDb(), prop),
});

export { schema };
