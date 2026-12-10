/**
 * Carga las categorías y los datos de ejemplo (productos y servicios).
 *   npm run db:seed                      crea lo que falte; no duplica ni modifica nada
 *   npm run db:seed -- --sin-ejemplos    solo categorías
 *   npm run db:seed -- --actualizar      además reescribe precio, descripción y variantes
 *                                        de los productos y servicios de ejemplo (por slug)
 *
 * Fotos: pon una imagen por producto en scripts/fotos-ejemplo/<slug>.jpg (o .png/.webp).
 * Se suben al bucket "productos" solo a los productos que aún no tienen fotos.
 *
 * Los precios son referencias del mercado colombiano (COP, dic. 2026): revísalos en el panel.
 */
import { config } from "dotenv";
config({ path: ".env.local" });

import { existsSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { and, eq, inArray, notInArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { modaCategories, techCategories } from "../src/data/catalog";

const client = postgres(process.env.DATABASE_MIGRATION_URL ?? process.env.DATABASE_URL!, { prepare: false, max: 1 });
const db = drizzle(client, { schema });

type Variant = { sku: string; label: string; size?: string; color?: string; stock: number; price?: number };
type Seed = {
  category: string;
  slug: string;
  name: string;
  meta: string;
  tag: string;
  price: number;
  description: string;
  seoDescription: string;
  featured?: boolean;
  variants: Variant[];
};

/** Tallas × colores de una prenda, con SKU consecutivo. */
function sizes(prefix: string, colors: string[], list: string[], stock: (i: number) => number): Variant[] {
  const out: Variant[] = [];
  for (const color of colors)
    for (const size of list) {
      const i = out.length;
      out.push({ sku: `${prefix}-${String(i + 1).padStart(2, "0")}`, label: `${size} · ${color}`, size, color, stock: stock(i) });
    }
  return out;
}

const tech: Seed[] = [
  {
    category: "accesorios",
    slug: "cargador-rapido-usb-c",
    name: "Cargador rápido USB-C",
    meta: "Carga rápida · Android y iPhone",
    tag: "Accesorio",
    price: 49900,
    featured: true,
    description:
      "Cargador de pared USB-C con carga rápida Power Delivery. Lleva un celular compatible del 0 al 50 % en unos 30 minutos. Funciona con iPhone (desde el 8), Android y audífonos. Protección contra sobrecarga, cortocircuito y temperatura.",
    seoDescription: "Cargador rápido USB-C 20 W para iPhone y Android, con protección contra sobrecarga.",
    variants: [
      { sku: "TF-ACC-001", label: "20 W", stock: 18 },
      { sku: "TF-ACC-005", label: "35 W · doble puerto", stock: 6, price: 79900 },
    ],
  },
  {
    category: "accesorios",
    slug: "audifonos-inalambricos",
    name: "Audífonos inalámbricos",
    meta: "Bluetooth 5.3 · estuche de carga",
    tag: "Accesorio",
    price: 89900,
    featured: true,
    description:
      "Audífonos in-ear Bluetooth 5.3 con estuche de carga. Hasta 5 horas de música por carga y 20 horas con el estuche. Controles táctiles, micrófono para llamadas y resistencia al sudor (IPX4).",
    seoDescription: "Audífonos inalámbricos Bluetooth 5.3 con estuche de carga y micrófono.",
    variants: [
      { sku: "TF-ACC-002", label: "Negro", color: "Negro", stock: 4 },
      { sku: "TF-ACC-006", label: "Blanco", color: "Blanco", stock: 7 },
    ],
  },
  {
    category: "accesorios",
    slug: "mouse-inalambrico",
    name: "Mouse inalámbrico",
    meta: "Silencioso · batería larga",
    tag: "Accesorio",
    price: 39900,
    description:
      "Mouse inalámbrico de 2,4 GHz con receptor USB nano. Clics silenciosos, sensor de 1600 DPI ajustable y hasta 12 meses de uso con una pila AA. Forma cómoda para diestros y zurdos.",
    seoDescription: "Mouse inalámbrico silencioso con receptor USB y batería de larga duración.",
    variants: [
      { sku: "TF-ACC-003", label: "Gris", color: "Gris", stock: 11 },
      { sku: "TF-ACC-007", label: "Negro", color: "Negro", stock: 9 },
    ],
  },
  {
    category: "accesorios",
    slug: "cable-usb-c-trenzado",
    name: "Cable USB-C trenzado",
    meta: "Carga rápida 60 W · resistente",
    tag: "Accesorio",
    price: 24900,
    description:
      "Cable USB-C a USB-C con recubrimiento de nailon trenzado y puntas reforzadas que soportan más de 10.000 dobleces. Carga rápida hasta 60 W y transferencia de datos. Sirve para celulares, tabletas y portátiles USB-C.",
    seoDescription: "Cable USB-C trenzado de carga rápida 60 W, resistente a dobleces.",
    variants: [
      { sku: "TF-ACC-004", label: "1 m", stock: 25 },
      { sku: "TF-ACC-008", label: "2 m", stock: 12, price: 32900 },
    ],
  },
  {
    category: "repuestos",
    slug: "teclado-para-portatil",
    name: "Teclado para portátil",
    meta: "Varias marcas · consulta el tuyo",
    tag: "Repuesto",
    price: 129900,
    description:
      "Teclado de reemplazo en español (con Ñ) para portátiles HP, Lenovo, Asus, Acer y Dell. Antes de comprar, escríbenos la referencia de tu equipo y confirmamos el modelo exacto. Instalación en el taller disponible.",
    seoDescription: "Teclado de reemplazo en español para portátil HP, Lenovo, Asus, Acer y Dell. Instalación disponible.",
    variants: [{ sku: "TF-REP-010", label: "Español", stock: 3 }],
  },
  {
    category: "repuestos",
    slug: "bateria-para-portatil",
    name: "Batería para portátil",
    meta: "Varias marcas · garantía",
    tag: "Repuesto",
    price: 189900,
    description:
      "Batería de reemplazo para portátiles de las principales marcas. Recupera la autonomía de tu equipo cuando ya no sostiene la carga o se apaga al desconectarlo. Confirmamos la compatibilidad con la referencia de tu portátil antes de la venta.",
    seoDescription: "Batería de reemplazo para portátil con garantía. Confirmamos compatibilidad con tu modelo.",
    variants: [{ sku: "TF-REP-013", label: "Según modelo", stock: 6 }],
  },
  {
    category: "repuestos",
    slug: "disco-solido-ssd",
    name: "Disco sólido SSD",
    meta: "256 GB a 1 TB · instalación disponible",
    tag: "Repuesto",
    price: 279900,
    featured: true,
    description:
      "Disco de estado sólido para darle una segunda vida a tu portátil o PC: arranca en segundos y abre programas mucho más rápido que un disco mecánico. Formato 2,5\" SATA o M.2 NVMe según tu equipo. Podemos instalarlo y pasar tus archivos y sistema.",
    seoDescription: "Disco sólido SSD de 256 GB, 512 GB o 1 TB para portátil y PC. Instalación y migración de datos.",
    variants: [
      { sku: "TF-REP-014", label: "256 GB", stock: 5, price: 189900 },
      { sku: "TF-REP-011", label: "512 GB", stock: 7 },
      { sku: "TF-REP-015", label: "1 TB", stock: 2, price: 459900 },
    ],
  },
  {
    category: "repuestos",
    slug: "joystick-para-control",
    name: "Joystick para control",
    meta: "PlayStation y Xbox · drift",
    tag: "Repuesto",
    price: 34900,
    description:
      "Palanca analógica de reemplazo para controles de PlayStation 4, PlayStation 5 y Xbox. Soluciona el drift (cuando el personaje se mueve solo). Te recomendamos la instalación en el taller: requiere soldadura.",
    seoDescription: "Joystick analógico de repuesto para control PS4, PS5 y Xbox. Soluciona el drift.",
    variants: [{ sku: "TF-REP-012", label: "Universal", stock: 0 }],
  },
];

const moda: Seed[] = [
  {
    category: "hoodies",
    slug: "hoodie-tecniflow",
    name: "Hoodie TecniFlow",
    meta: "Tallas S a XL · 3 colores",
    tag: "Nuevo",
    price: 129900,
    featured: true,
    description:
      "Hoodie de algodón perchado de 320 g, suave por dentro y de horma relajada. Capucha forrada, bolsillo canguro y logo TecniFlow bordado en el pecho. Puños y pretina en rib para que conserve la forma.",
    seoDescription: "Hoodie TecniFlow de algodón perchado, capucha forrada y logo bordado. Tallas S a XL.",
    variants: sizes("TF-WR-1", ["Negro", "Azul", "Gris"], ["S", "M", "L", "XL"], (i) => [4, 9, 7, 3][i % 4]),
  },
  {
    category: "camisetas",
    slug: "camiseta-oversize",
    name: "Camiseta oversize",
    meta: "Algodón 100 % · 4 colores",
    tag: "Top ventas",
    price: 69900,
    featured: true,
    description:
      "Camiseta de corte oversize en algodón peinado de 220 g: hombro caído, cuello en rib y largo extra. Tela gruesa que no transparenta y se mantiene después de muchas lavadas.",
    seoDescription: "Camiseta oversize de algodón peinado 220 g, hombro caído. Tallas S a XL en 4 colores.",
    variants: sizes("TF-WR-2", ["Blanco", "Negro", "Beige", "Verde"], ["S", "M", "L", "XL"], (i) => [8, 14, 10, 5][i % 4]),
  },
  {
    category: "joggers",
    slug: "jogger-urbano",
    name: "Jogger urbano",
    meta: "Tallas S a XL · bota ajustada",
    tag: "Nuevo",
    price: 99900,
    description:
      "Jogger en french terry de algodón con pretina elástica, cordón ajustable y bota en rib. Bolsillos laterales y bolsillo trasero con cremallera. Cómodo para el día a día y con un corte que se ve bien.",
    seoDescription: "Jogger urbano de algodón french terry con bota ajustada y bolsillo con cremallera.",
    variants: sizes("TF-WR-3", ["Gris", "Negro"], ["S", "M", "L", "XL"], (i) => [3, 6, 5, 2][i % 4]),
  },
  {
    category: "gorras",
    slug: "gorra-bordada",
    name: "Gorra bordada",
    meta: "Talla única ajustable",
    tag: "Accesorio",
    price: 59900,
    description:
      "Gorra de seis paneles en drill de algodón con visera curva y logo bordado en relieve. Correa trasera con hebilla metálica para ajustar la talla.",
    seoDescription: "Gorra bordada de algodón con visera curva y correa ajustable. Talla única.",
    variants: [
      { sku: "TF-WR-401", label: "Única · Negro", color: "Negro", stock: 0 },
      { sku: "TF-WR-403", label: "Única · Beige", color: "Beige", stock: 6 },
    ],
  },
  {
    category: "hoodies",
    slug: "hoodie-cierre-completo",
    name: "Hoodie cierre completo",
    meta: "Tallas S a XL · cremallera metálica",
    tag: "Hoodie",
    price: 139900,
    description:
      "Hoodie con cremallera completa metálica, algodón perchado de 320 g y capucha con cordón. Dos bolsillos laterales. Ideal como chaqueta liviana para la noche o el aire acondicionado.",
    seoDescription: "Hoodie con cierre completo metálico, algodón perchado y capucha. Tallas S a XL.",
    variants: sizes("TF-WR-5", ["Gris", "Negro"], ["S", "M", "L", "XL"], (i) => [2, 8, 6, 3][i % 4]),
  },
  {
    category: "camisetas",
    slug: "camiseta-basica",
    name: "Camiseta básica",
    meta: "Algodón · blanco y negro",
    tag: "Básico",
    price: 45900,
    description:
      "La camiseta que combina con todo: corte regular, cuello redondo y algodón de 180 g suave al tacto. Disponible en blanco y negro.",
    seoDescription: "Camiseta básica de algodón, corte regular y cuello redondo. Blanco y negro, tallas S a XL.",
    variants: sizes("TF-WR-6", ["Negro", "Blanco"], ["S", "M", "L", "XL"], (i) => [6, 10, 5, 4][i % 4]),
  },
  {
    category: "joggers",
    slug: "jogger-cargo",
    name: "Jogger cargo",
    meta: "Tallas S a XL · 6 bolsillos",
    tag: "Jogger",
    price: 119900,
    description:
      "Jogger cargo en dril de algodón con algo de elasticidad. Seis bolsillos, dos de ellos laterales con solapa, pretina elástica con cordón y bota ajustable con cordón.",
    seoDescription: "Jogger cargo de dril con 6 bolsillos, pretina elástica y bota ajustable. Tallas S a XL.",
    variants: sizes("TF-WR-7", ["Verde", "Negro", "Beige"], ["S", "M", "L", "XL"], (i) => [2, 5, 10, 3][i % 4]),
  },
  {
    category: "gorras",
    slug: "gorra-plana",
    name: "Gorra plana",
    meta: "Talla única · snapback",
    tag: "Accesorio",
    price: 64900,
    description: "Gorra de visera plana estilo snapback, frente estructurado y ajuste trasero de broches. Logo bordado al frente.",
    seoDescription: "Gorra de visera plana snapback con logo bordado. Talla única ajustable.",
    variants: [
      { sku: "TF-WR-402", label: "Única · Negro", color: "Negro", stock: 12 },
      { sku: "TF-WR-404", label: "Única · Azul", color: "Azul", stock: 5 },
    ],
  },
];

const services = [
  {
    slug: "portatiles-y-pc",
    name: "Portátiles y PC",
    description: "Cambio de teclado, pantalla, disco, memoria, batería y bisagras. Diagnóstico antes de reparar.",
    icon: "laptop",
    priceFrom: 60000,
    estimatedDays: "1 a 3 días",
  },
  {
    slug: "consolas-y-controles",
    name: "Consolas y controles",
    description: "Joysticks con drift, puertos HDMI y de carga, botones y limpieza interna de PlayStation, Xbox y Switch.",
    icon: "gamepad",
    priceFrom: 50000,
    estimatedDays: "1 a 2 días",
  },
  {
    slug: "mantenimiento",
    name: "Mantenimiento",
    description: "Limpieza interna, cambio de pasta térmica y revisión de temperaturas para que tu equipo no se caliente.",
    icon: "cog",
    priceFrom: 90000,
    estimatedDays: "El mismo día",
  },
  {
    slug: "software",
    name: "Software",
    description: "Formateo, instalación de Windows y programas, eliminación de virus y respaldo de tus archivos.",
    icon: "code",
    priceFrom: 70000,
    estimatedDays: "1 día",
  },
];

/* ───────────── Fotos ───────────── */

const PHOTOS_DIR = join(__dirname, "fotos-ejemplo");
const BUCKET = "productos";
const mime: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

function findPhoto(slug: string) {
  for (const ext of Object.keys(mime)) {
    const file = join(PHOTOS_DIR, `${slug}.${ext}`);
    if (existsSync(file)) return { file, ext };
  }
  return null;
}

async function uploadPhotos(products: { id: string; slug: string; name: string }[]) {
  if (!existsSync(PHOTOS_DIR)) return 0;
  const withImages = await db
    .select({ productId: schema.productImages.productId })
    .from(schema.productImages)
    .where(inArray(schema.productImages.productId, products.map((p) => p.id)));
  const done = new Set(withImages.map((r) => r.productId));
  const storage = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage.from(BUCKET);

  let uploaded = 0;
  for (const p of products) {
    if (done.has(p.id)) continue;
    const photo = findPhoto(p.slug);
    if (!photo) continue;
    const path = `${p.id}/${randomUUID()}.${photo.ext}`;
    const { error } = await storage.upload(path, readFileSync(photo.file), { contentType: mime[photo.ext], upsert: false });
    if (error) throw new Error(`No se pudo subir la foto de ${p.slug}: ${error.message}`);
    const { data } = storage.getPublicUrl(path);
    await db.insert(schema.productImages).values({ productId: p.id, path, url: data.publicUrl, alt: p.name, sortOrder: 0 });
    uploaded++;
  }
  return uploaded;
}

/* ───────────── Carga ───────────── */

async function main() {
  const cats = [
    ...techCategories.map((c, i) => ({ store: "tech" as const, slug: c.slug, name: c.name, sortOrder: i })),
    ...modaCategories.map((c, i) => ({ store: "moda" as const, slug: c.slug, name: c.name, sortOrder: i })),
  ];
  await db.insert(schema.categories).values(cats).onConflictDoNothing();
  const catRows = await db.select().from(schema.categories);
  const catId = (store: "tech" | "moda", slug: string) => catRows.find((c) => c.store === store && c.slug === slug)!.id;

  if (process.argv.includes("--sin-ejemplos")) {
    console.log(`Listo: ${cats.length} categorías.`);
    return;
  }
  const update = process.argv.includes("--actualizar");
  let created = 0;
  let updated = 0;

  for (const [store, list] of [["tech", tech], ["moda", moda]] as const) {
    for (const p of list) {
      const fields = {
        categoryId: catId(store, p.category),
        name: p.name,
        meta: p.meta,
        tag: p.tag,
        basePrice: p.price,
        description: p.description,
        seoDescription: p.seoDescription,
        featured: p.featured ?? false,
      };
      const [row] = await db
        .insert(schema.products)
        .values({ store, slug: p.slug, ...fields })
        .onConflictDoNothing()
        .returning({ id: schema.products.id });

      let productId = row?.id;
      if (row) created++;
      else {
        const [existing] = await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.slug, p.slug));
        productId = existing?.id;
        if (productId && update) {
          await db.update(schema.products).set(fields).where(eq(schema.products.id, productId));
          updated++;
        }
      }
      if (!productId || (!row && !update)) continue;

      // Variantes: crea las que falten; con --actualizar también corrige etiqueta y precio de las existentes
      // y borra las que ya no están en la lista (SKU de versiones anteriores de los ejemplos).
      if (update)
        await db
          .delete(schema.variants)
          .where(and(eq(schema.variants.productId, productId), notInArray(schema.variants.sku, p.variants.map((v) => v.sku))));
      for (const [i, v] of p.variants.entries()) {
        const values = { label: v.label, size: v.size ?? null, color: v.color ?? null, price: v.price ?? null, sortOrder: i };
        const [inserted] = await db
          .insert(schema.variants)
          .values({ productId, sku: v.sku, stock: v.stock, ...values })
          .onConflictDoNothing()
          .returning({ id: schema.variants.id });
        if (!inserted && update)
          await db
            .update(schema.variants)
            .set(values)
            .where(and(eq(schema.variants.sku, v.sku), eq(schema.variants.productId, productId)));
      }
    }
  }

  for (const [i, s] of services.entries()) {
    const [row] = await db
      .insert(schema.services)
      .values({ ...s, sortOrder: i })
      .onConflictDoNothing()
      .returning({ id: schema.services.id });
    if (!row && update) {
      const { slug, ...rest } = s;
      await db.update(schema.services).set(rest).where(eq(schema.services.slug, slug));
    }
  }

  const sample = await db
    .select({ id: schema.products.id, slug: schema.products.slug, name: schema.products.name })
    .from(schema.products)
    .where(inArray(schema.products.slug, [...tech, ...moda].map((p) => p.slug)));
  const photos = await uploadPhotos(sample);

  console.log(
    `Listo: ${cats.length} categorías · ${created} productos nuevos` +
      (update ? ` · ${updated} productos y ${services.length} servicios actualizados` : "") +
      ` · ${photos} fotos subidas.`,
  );
  if (!existsSync(PHOTOS_DIR)) console.log("Sin carpeta scripts/fotos-ejemplo: no se subieron fotos.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => client.end());
