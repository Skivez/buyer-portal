CREATE TYPE "public"."payment_status" AS ENUM('not_issued', 'unpaid', 'paid');--> statement-breakpoint
CREATE TYPE "public"."selection_status" AS ENUM('pending', 'matched', 'unavailable');--> statement-breakpoint
CREATE TYPE "public"."processing_stage" AS ENUM('received', 'matching', 'ready', 'shipped');--> statement-breakpoint
CREATE TABLE "buyers" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"inn" text NOT NULL,
	"kpp" text NOT NULL,
	"address" text NOT NULL,
	"email" text NOT NULL,
	"is_fictional" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"order_id" integer PRIMARY KEY NOT NULL,
	"number" text NOT NULL,
	"filename" text NOT NULL,
	"is_training" boolean DEFAULT false NOT NULL,
	"total_kopecks" bigint NOT NULL,
	"pdf" "bytea" NOT NULL,
	CONSTRAINT "invoices_number_unique" UNIQUE("number"),
	CONSTRAINT "valid_invoice" CHECK ("invoices"."total_kopecks" >= 0 AND octet_length("invoices"."pdf") > 0)
);
--> statement-breakpoint
CREATE TABLE "order_lines" (
	"order_id" integer NOT NULL,
	"line_number" integer NOT NULL,
	"client_name" text NOT NULL,
	"quantity" integer NOT NULL,
	"unit" text NOT NULL,
	"status" "selection_status" NOT NULL,
	"supplier_name" text,
	"supplier_sku" text,
	"unit_price_kopecks" bigint,
	"shipping_eta" text,
	CONSTRAINT "order_lines_order_id_line_number_pk" PRIMARY KEY("order_id","line_number"),
	CONSTRAINT "positive_quantity" CHECK ("order_lines"."quantity" > 0),
	CONSTRAINT "selection_consistent" CHECK ((
    "order_lines"."status" = 'matched' AND "order_lines"."supplier_name" IS NOT NULL AND "order_lines"."supplier_sku" IS NOT NULL
    AND "order_lines"."unit_price_kopecks" IS NOT NULL AND "order_lines"."unit_price_kopecks" >= 0
  ) OR (
    "order_lines"."status" <> 'matched' AND "order_lines"."supplier_name" IS NULL AND "order_lines"."supplier_sku" IS NULL
    AND "order_lines"."unit_price_kopecks" IS NULL AND "order_lines"."shipping_eta" IS NULL
  ))
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "orders_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"number" text NOT NULL,
	"buyer_id" text NOT NULL,
	"stage" "processing_stage" NOT NULL,
	"payment_status" "payment_status" NOT NULL,
	"currency" text DEFAULT 'RUB' NOT NULL,
	CONSTRAINT "buyer_order_number" UNIQUE("buyer_id","number"),
	CONSTRAINT "currency_rub" CHECK ("orders"."currency" = 'RUB')
);
--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_lines" ADD CONSTRAINT "order_lines_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_buyer_id_buyers_id_fk" FOREIGN KEY ("buyer_id") REFERENCES "public"."buyers"("id") ON DELETE no action ON UPDATE no action;