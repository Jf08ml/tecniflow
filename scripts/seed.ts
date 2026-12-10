/**
 * Carga las categorías y los datos de ejemplo de la Fase 1 (productos y servicios).
 * Se puede correr varias veces: no duplica nada.
 *   npm run db:seed
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { modaCategories, techCategories } from "../src/data/catalog";

const client = postgres(process.env.DATABASE_MIGRATION_URL ?? process.env.DATABASE_URL!, { prepare: false, max: 1 });
const db = drizzle(client, { schema });

type Seed = { category: string; slug: string; name: string; meta: string; tag: string; variants: { sku: string; label: string; size?: string; color?: string; stock: number }[] };

const tech: Seed[] = [
  { category: "accesorios", slug: "cargador-rapido-usb-c", name: "Cargador rápido USB-C", meta: "Carga rápida · Android y iPhone", tag: "Accesorio", variants: [{ sku: "TF-ACC-001", label: "20 W", stock: 18 }] },
  { category: "accesorios", slug: "audifonos-inalambricos", name: "Audífonos inalámbricos", meta: "Bluetooth · estuche de carga", tag: "Accesorio", variants: [{ sku: "TF-ACC-002", label: "Negro", stock: 4 }] },
  { category: "accesorios", slug: "mouse-inalambrico", name: "Mouse inalámbrico", meta: "Silencioso · batería larga", tag: "Accesorio", variants: [{ sku: "TF-ACC-003", label: "Gris", stock: 11 }] },
  { category: "accesorios", slug: "cable-usb-c-trenzado", name: "Cable USB-C trenzado", meta: "1 m · resistente", tag: "Accesorio", variants: [{ sku: "TF-ACC-004", label: "1 m", stock: 25 }] },
  { category: "repuestos", slug: "teclado-para-portatil", name: "Teclado para portátil", meta: "Varias marcas · consulta el tuyo", tag: "Repuesto", variants: [{ sku: "TF-REP-010", label: "Español", stock: 3 }] },
  { category: "repuestos", slug: "bateria-para-portatil", name: "Batería para portátil", meta: "Varias marcas", tag: "Repuesto", variants: [{ sku: "TF-REP-013", label: "Universal", stock: 6 }] },
  { category: "repuestos", slug: "disco-solido-ssd", name: "Disco sólido SSD", meta: "Varias capacidades", tag: "Repuesto", variants: [{ sku: "TF-REP-011", label: "512 GB", stock: 7 }] },
  { category: "repuestos", slug: "joystick-para-control", name: "Joystick para control", meta: "Consolas PlayStation y Xbox", tag: "Repuesto", variants: [{ sku: "TF-REP-012", label: "Universal", stock: 0 }] },
];

const moda: Seed[] = [
  { category: "hoodies", slug: "hoodie-tecniflow", name: "Hoodie TecniFlow", meta: "Tallas S a XL · 3 colores", tag: "Nuevo", variants: [{ sku: "TF-WR-101", label: "M · Negro", size: "M", color: "Negro", stock: 9 }, { sku: "TF-WR-102", label: "L · Azul", size: "L", color: "Azul", stock: 2 }] },
  { category: "camisetas", slug: "camiseta-oversize", name: "Camiseta oversize", meta: "Algodón · 4 colores", tag: "Top ventas", variants: [{ sku: "TF-WR-201", label: "S · Blanco", size: "S", color: "Blanco", stock: 14 }] },
  { category: "joggers", slug: "jogger-urbano", name: "Jogger urbano", meta: "Tallas S a XL", tag: "Nuevo", variants: [{ sku: "TF-WR-301", label: "M · Gris", size: "M", color: "Gris", stock: 6 }] },
  { category: "gorras", slug: "gorra-bordada", name: "Gorra bordada", meta: "Talla única ajustable", tag: "Accesorio", variants: [{ sku: "TF-WR-401", label: "Única", stock: 0 }] },
  { category: "hoodies", slug: "hoodie-cierre-completo", name: "Hoodie cierre completo", meta: "Tallas S a XL", tag: "Hoodie", variants: [{ sku: "TF-WR-103", label: "M · Gris", size: "M", color: "Gris", stock: 8 }] },
  { category: "camisetas", slug: "camiseta-basica", name: "Camiseta básica", meta: "Algodón · blanco y negro", tag: "Básico", variants: [{ sku: "TF-WR-202", label: "L · Negro", size: "L", color: "Negro", stock: 5 }] },
  { category: "joggers", slug: "jogger-cargo", name: "Jogger cargo", meta: "Tallas S a XL", tag: "Jogger", variants: [{ sku: "TF-WR-302", label: "L · Verde", size: "L", color: "Verde", stock: 10 }] },
  { category: "gorras", slug: "gorra-plana", name: "Gorra plana", meta: "Talla única", tag: "Accesorio", variants: [{ sku: "TF-WR-402", label: "Única", stock: 12 }] },
];

const services = [
  { slug: "portatiles-y-pc", name: "Portátiles y PC", description: "Teclados, discos, memoria, pantallas.", icon: "laptop" },
  { slug: "consolas-y-controles", name: "Consolas y controles", description: "Joysticks, puertos, limpieza interna.", icon: "gamepad" },
  { slug: "mantenimiento", name: "Mantenimiento", description: "Limpieza, pasta térmica, revisión general.", icon: "cog" },
  { slug: "software", name: "Software", description: "Formateo, actualizaciones, respaldo de datos.", icon: "code" },
];

async function main() {
  const cats = [
    ...techCategories.map((c, i) => ({ store: "tech" as const, slug: c.slug, name: c.name, sortOrder: i })),
    ...modaCategories.map((c, i) => ({ store: "moda" as const, slug: c.slug, name: c.name, sortOrder: i })),
  ];
  await db.insert(schema.categories).values(cats).onConflictDoNothing();
  const catRows = await db.select().from(schema.categories);
  const catId = (store: "tech" | "moda", slug: string) => catRows.find((c) => c.store === store && c.slug === slug)!.id;

  const withSample = process.argv.includes("--sin-ejemplos") === false;
  if (withSample) {
    for (const [store, list] of [["tech", tech], ["moda", moda]] as const) {
      for (const p of list) {
        const [row] = await db
          .insert(schema.products)
          .values({ store, categoryId: catId(store, p.category), slug: p.slug, name: p.name, meta: p.meta, tag: p.tag })
          .onConflictDoNothing()
          .returning({ id: schema.products.id });
        if (!row) continue; // ya existía
        await db
          .insert(schema.variants)
          .values(p.variants.map((v, i) => ({ productId: row.id, sku: v.sku, label: v.label, size: v.size, color: v.color, stock: v.stock, sortOrder: i })))
          .onConflictDoNothing();
      }
    }
    await db
      .insert(schema.services)
      .values(services.map((s, i) => ({ ...s, sortOrder: i })))
      .onConflictDoNothing();
  }

  console.log(`Listo: ${cats.length} categorías${withSample ? `, ${tech.length + moda.length} productos y ${services.length} servicios de ejemplo` : ""}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => client.end());
