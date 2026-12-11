import { relations, sql } from "drizzle-orm";
import { authUsers } from "drizzle-orm/supabase";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgSequence,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Todas las tablas tienen RLS activado y ninguna política: la API pública de
 * Supabase (anon/authenticated) no puede leer ni escribir nada. El sitio accede
 * desde el servidor con Drizzle, y cada Server Action revisa rol y área.
 */
const table = ((...args: Parameters<typeof pgTable>) => {
  const t = pgTable(...args);
  t.enableRLS(); // marca la tabla (muta y devuelve la misma) para que la migración active RLS
  return t;
}) as typeof pgTable;

export const repairOrderCodeSeq = pgSequence("repair_order_code_seq", { startWith: 1 });

export const store = pgEnum("store", ["tech", "moda"]);
export const role = pgEnum("role", ["superadmin", "admin"]);
export const area = pgEnum("area", ["tech", "moda", "servicios"]);
export const orderStatus = pgEnum("order_status", ["recibido", "diagnostico", "reparacion", "listo", "entregado"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/* ───────────── Catálogo ───────────── */

export const categories = table(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    store: store("store").notNull(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("categories_store_slug_idx").on(t.store, t.slug)],
);

export const products = table(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    store: store("store").notNull(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description").notNull().default(""),
    /** Resumen corto que se muestra en la tarjeta ("Tallas S a XL · 3 colores"). */
    meta: text("meta").notNull().default(""),
    /** Precio en pesos, sin decimales. null = precio por definir. */
    basePrice: integer("base_price"),
    visible: boolean("visible").notNull().default(true),
    featured: boolean("featured").notNull().default(false),
    tag: text("tag"),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    ...timestamps,
  },
  (t) => [index("products_store_idx").on(t.store), index("products_category_idx").on(t.categoryId)],
);

export const variants = table(
  "variants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    size: text("size"),
    color: text("color"),
    label: text("label").notNull(),
    /** Si es null se usa el precio base del producto. */
    price: integer("price"),
    stock: integer("stock").notNull().default(0),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(5),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("variants_product_idx").on(t.productId)],
);

export const productImages = table(
  "product_images",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** Ruta dentro del bucket "productos" de Supabase Storage. */
    path: text("path").notNull(),
    url: text("url").notNull(),
    alt: text("alt").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("product_images_product_idx").on(t.productId)],
);

/* ───────────── Servicio técnico ───────────── */

export const services = table("services", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  priceFrom: integer("price_from"),
  /** Texto libre: "1 a 2 días". */
  estimatedDays: text("estimated_days"),
  icon: text("icon").notNull().default("laptop"),
  visible: boolean("visible").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const repairOrders = table(
  "repair_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code")
      .notNull()
      .unique()
      // Al menos 4 dígitos sin recortar los números largos (lpad los recorta: 10000 → "1000").
      .default(sql`('TF-' || regexp_replace('000' || nextval('repair_order_code_seq')::text, '^0*(\\d{4,})$', '\\1'))`),
    serviceId: uuid("service_id").references(() => services.id, { onDelete: "set null" }),
    deviceType: text("device_type").notNull(),
    issue: text("issue").notNull(),
    status: orderStatus("status").notNull().default("recibido"),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [index("repair_orders_status_idx").on(t.status)],
);

export const orderEvents = table("order_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => repairOrders.id, { onDelete: "cascade" }),
  fromStatus: orderStatus("from_status"),
  toStatus: orderStatus("to_status").notNull(),
  byUserId: uuid("by_user_id").references(() => profiles.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ───────────── Equipo y permisos ───────────── */

export const profiles = table("profiles", {
  id: uuid("id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  email: text("email").notNull(),
  role: role("role").notNull().default("admin"),
  ...timestamps,
});

export const userScopes = table(
  "user_scopes",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    area: area("area").notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.area] })],
);

export const auditLog = table(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => profiles.id, { onDelete: "set null" }),
    /** Texto legible que muestra "Historial de cambios". */
    summary: text("summary").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    action: text("action").notNull(),
    before: jsonb("before"),
    after: jsonb("after"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_log_created_idx").on(t.createdAt)],
);

/* ───────────── Newsletter ───────────── */

export const subscribers = table("subscribers", {
  id: uuid("id").primaryKey().defaultRandom(),
  contact: text("contact").notNull().unique(),
  source: text("source").notNull().default("moda"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ───────────── Pedidos de la tienda (carrito) ───────────── */

export const saleOrderCodeSeq = pgSequence("sale_order_code_seq", { startWith: 1 });

export const saleStatus = pgEnum("sale_status", ["nuevo", "confirmado", "despachado", "entregado", "cancelado"]);
export const delivery = pgEnum("delivery", ["recoger", "domicilio", "nacional"]);

/**
 * El pago se acuerda por WhatsApp. El stock se descuenta al pasar a
 * "confirmado" (stockApplied) y se devuelve si luego se cancela.
 */
export const saleOrders = table(
  "sale_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code")
      .notNull()
      .unique()
      .default(sql`('PD-' || regexp_replace('000' || nextval('sale_order_code_seq')::text, '^0*(\\d{4,})$', '\\1'))`),
    status: saleStatus("status").notNull().default("nuevo"),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone").notNull(),
    delivery: delivery("delivery").notNull(),
    /** Dirección (domicilio o envío nacional). */
    address: text("address"),
    /** Ciudad y departamento (envío nacional). */
    city: text("city"),
    notes: text("notes"),
    /** Suma de los productos al hacer el pedido, en pesos. */
    subtotal: integer("subtotal").notNull(),
    /** Valor del envío que acuerda el negocio. null = por confirmar. */
    shippingCost: integer("shipping_cost"),
    stockApplied: boolean("stock_applied").notNull().default(false),
    ...timestamps,
  },
  (t) => [index("sale_orders_status_idx").on(t.status), index("sale_orders_created_idx").on(t.createdAt)],
);

/** Copia de nombre, opción y precio al momento del pedido: no cambia si luego se edita el producto. */
export const saleOrderItems = table(
  "sale_order_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => saleOrders.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id").references(() => variants.id, { onDelete: "set null" }),
    store: store("store").notNull(),
    productName: text("product_name").notNull(),
    variantLabel: text("variant_label").notNull().default(""),
    sku: text("sku").notNull(),
    unitPrice: integer("unit_price").notNull(),
    qty: integer("qty").notNull(),
  },
  (t) => [index("sale_order_items_order_idx").on(t.orderId)],
);

/* ───────────── Ajustes de la tienda ───────────── */

/** Una sola fila (id "main") con los textos de la web que se editan desde el panel. */
export const storeSettings = table("store_settings", {
  id: text("id").primaryKey().default("main"),
  /** Horario de atención, p. ej. "Lunes a sábado, 8:00 a. m. a 7:00 p. m.". Vacío: se usa el de site.ts. */
  hours: text("hours").notNull().default(""),
  /** Temporada de Moda ("NUEVA COLECCIÓN · …"). Vacío: no se muestra. */
  season: text("season").notNull().default(""),
  /** Nombre del drop de Moda. Vacío: la tarjeta dice "Lo nuevo". */
  dropName: text("drop_name").notNull().default(""),
  ...timestamps,
});

/* ───────────── Relaciones (para db.query … with) ───────────── */

export const categoriesRelations = relations(categories, ({ many }) => ({ products: many(products) }));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  variants: many(variants),
  images: many(productImages),
}));

export const variantsRelations = relations(variants, ({ one }) => ({
  product: one(products, { fields: [variants.productId], references: [products.id] }),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
}));

export const repairOrdersRelations = relations(repairOrders, ({ many }) => ({ events: many(orderEvents) }));

export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(repairOrders, { fields: [orderEvents.orderId], references: [repairOrders.id] }),
  by: one(profiles, { fields: [orderEvents.byUserId], references: [profiles.id] }),
}));

export const profilesRelations =relations(profiles, ({ many }) => ({ scopes: many(userScopes) }));

export const userScopesRelations = relations(userScopes, ({ one }) => ({
  profile: one(profiles, { fields: [userScopes.userId], references: [profiles.id] }),
}));

export const auditLogRelations = relations(auditLog, ({ one }) => ({
  user: one(profiles, { fields: [auditLog.userId], references: [profiles.id] }),
}));

export type Store = (typeof store.enumValues)[number];
export type Role = (typeof role.enumValues)[number];
export type Area = (typeof area.enumValues)[number];
export type OrderStatus = (typeof orderStatus.enumValues)[number];
export type SaleStatus = (typeof saleStatus.enumValues)[number];
export type Delivery = (typeof delivery.enumValues)[number];

export const saleOrdersRelations = relations(saleOrders, ({ many }) => ({ items: many(saleOrderItems) }));

export const saleOrderItemsRelations = relations(saleOrderItems, ({ one }) => ({
  order: one(saleOrders, { fields: [saleOrderItems.orderId], references: [saleOrders.id] }),
  variant: one(variants, { fields: [saleOrderItems.variantId], references: [variants.id] }),
}));
