/**
 * Crea la primera cuenta (Superadmin). Las demás se invitan desde el panel.
 *   npm run admin:crear -- correo@ejemplo.com "Tu nombre"
 * Pide la contraseña en la terminal (no queda en el historial).
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { createInterface } from "node:readline/promises";
import { createClient } from "@supabase/supabase-js";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";

async function askPassword() {
  const fromEnv = process.env.SUPERADMIN_PASSWORD;
  if (fromEnv) return fromEnv;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question("Contraseña (mínimo 10 caracteres): ");
  rl.close();
  return answer;
}

async function main() {
  const [email, ...nameParts] = process.argv.slice(2);
  const name = nameParts.join(" ").trim();
  if (!email || !name) {
    console.error('Uso: npm run admin:crear -- correo@ejemplo.com "Tu nombre"');
    process.exit(1);
  }
  const password = await askPassword();
  if (password.length < 10) {
    console.error("La contraseña debe tener al menos 10 caracteres.");
    process.exit(1);
  }

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.admin.createUser({
    email: email.toLowerCase(),
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (error || !data.user) {
    console.error("No se pudo crear el usuario:", error?.message);
    process.exit(1);
  }

  const client = postgres(process.env.DATABASE_MIGRATION_URL ?? process.env.DATABASE_URL!, { prepare: false, max: 1 });
  try {
    await drizzle(client, { schema })
      .insert(schema.profiles)
      .values({ id: data.user.id, name, email: email.toLowerCase(), role: "superadmin" });
  } catch (e) {
    await supabase.auth.admin.deleteUser(data.user.id);
    throw e;
  } finally {
    await client.end();
  }
  console.log(`Superadmin creado: ${email}. Ya puedes ingresar en /admin/login.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
