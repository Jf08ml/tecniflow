CREATE TYPE "public"."delivery" AS ENUM('recoger', 'domicilio', 'nacional');--> statement-breakpoint
CREATE TYPE "public"."sale_status" AS ENUM('nuevo', 'confirmado', 'despachado', 'entregado', 'cancelado');--> statement-breakpoint
CREATE SEQUENCE "public"."sale_order_code_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "sale_order_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"variant_id" uuid,
	"store" "store" NOT NULL,
	"product_name" text NOT NULL,
	"variant_label" text DEFAULT '' NOT NULL,
	"sku" text NOT NULL,
	"unit_price" integer NOT NULL,
	"qty" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sale_order_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sale_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text DEFAULT ('PD-' || regexp_replace('000' || nextval('sale_order_code_seq')::text, '^0*(\d{4,})$', '\1')) NOT NULL,
	"status" "sale_status" DEFAULT 'nuevo' NOT NULL,
	"customer_name" text NOT NULL,
	"customer_phone" text NOT NULL,
	"delivery" "delivery" NOT NULL,
	"address" text,
	"city" text,
	"notes" text,
	"subtotal" integer NOT NULL,
	"shipping_cost" integer,
	"stock_applied" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sale_orders_code_unique" UNIQUE("code")
);
--> statement-breakpoint
ALTER TABLE "sale_orders" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sale_order_items" ADD CONSTRAINT "sale_order_items_order_id_sale_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."sale_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale_order_items" ADD CONSTRAINT "sale_order_items_variant_id_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."variants"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sale_order_items_order_idx" ON "sale_order_items" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "sale_orders_status_idx" ON "sale_orders" USING btree ("status");--> statement-breakpoint
CREATE INDEX "sale_orders_created_idx" ON "sale_orders" USING btree ("created_at");