import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  customType,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  unique,
} from "drizzle-orm/pg-core";
import { payments, stages } from "../../domain/order";

export const stage = pgEnum("processing_stage", stages);
export const payment = pgEnum("payment_status", payments);
export const selection = pgEnum("selection_status", ["pending", "matched", "unavailable"]);
const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

export const buyers = pgTable("buyers", {
  id: text().primaryKey(),
  name: text().notNull(),
  inn: text().notNull(),
  kpp: text().notNull(),
  address: text().notNull(),
  email: text().notNull(),
  isFictional: boolean("is_fictional").notNull().default(false),
});

export const orders = pgTable(
  "orders",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    number: text().notNull(),
    buyerId: text("buyer_id")
      .notNull()
      .references(() => buyers.id),
    stage: stage().notNull(),
    paymentStatus: payment("payment_status").notNull(),
    currency: text().notNull().default("RUB"),
  },
  (t) => [
    unique("buyer_order_number").on(t.buyerId, t.number),
    check("currency_rub", sql`${t.currency} = 'RUB'`),
  ],
);

export const lines = pgTable(
  "order_lines",
  {
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    id: integer("line_number").notNull(),
    clientName: text("client_name").notNull(),
    quantity: integer().notNull(),
    unit: text().notNull(),
    status: selection().notNull(),
    supplierName: text("supplier_name"),
    supplierSku: text("supplier_sku"),
    unitPriceKopecks: bigint("unit_price_kopecks", { mode: "number" }),
    shippingEta: text("shipping_eta"),
  },
  (t) => [
    primaryKey({ columns: [t.orderId, t.id] }),
    check("positive_quantity", sql`${t.quantity} > 0`),
    check(
      "selection_consistent",
      sql`(
    ${t.status} = 'matched' AND ${t.supplierName} IS NOT NULL AND ${t.supplierSku} IS NOT NULL
    AND ${t.unitPriceKopecks} IS NOT NULL AND ${t.unitPriceKopecks} >= 0
  ) OR (
    ${t.status} <> 'matched' AND ${t.supplierName} IS NULL AND ${t.supplierSku} IS NULL
    AND ${t.unitPriceKopecks} IS NULL AND ${t.shippingEta} IS NULL
  )`,
    ),
  ],
);

export const invoices = pgTable(
  "invoices",
  {
    orderId: integer("order_id")
      .primaryKey()
      .references(() => orders.id, { onDelete: "cascade" }),
    number: text().notNull().unique(),
    filename: text().notNull(),
    isTraining: boolean("is_training").notNull().default(false),
    totalKopecks: bigint("total_kopecks", { mode: "number" }).notNull(),
    pdf: bytea().notNull(),
  },
  (t) => [check("valid_invoice", sql`${t.totalKopecks} >= 0 AND octet_length(${t.pdf}) > 0`)],
);
