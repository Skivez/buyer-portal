import { totals } from "./totals";
import { z } from "zod";

export const stages = ["received", "matching", "ready", "shipped"] as const;
export const payments = ["not_issued", "unpaid", "paid"] as const;

const text = z.string().trim().min(1);
const kopecks = z.int().nonnegative();

const request = z.object({
  id: z.int().positive(),
  clientName: text,
  quantity: z.int().positive(),
  unit: text,
});

const matched = request.extend({
  status: z.literal("matched"),
  supplierName: text,
  supplierSku: text,
  unitPriceKopecks: kopecks,
  lineTotalKopecks: kopecks,
  shippingEta: text.nullable(),
});

const unpriced = request.extend({
  status: z.enum(["pending", "unavailable"]),
  supplierName: z.null(),
  supplierSku: z.null(),
  unitPriceKopecks: z.null(),
  lineTotalKopecks: z.null(),
  shippingEta: z.null(),
});

const item = z.discriminatedUnion("status", [matched, unpriced]);
const payer = z.object({
  name: text,
  inn: z.string().regex(/^\d{10}(\d{2})?$/),
  kpp: z.string().regex(/^\d{9}$/),
  address: text,
  email: z.email(),
  isFictional: z.boolean(),
});
const invoice = z.object({
  number: z.string().regex(/^[A-Za-z0-9-]+$/),
  filename: z.string().regex(/^[\w-]+\.pdf$/),
  isTraining: z.boolean(),
});

export type Item = z.infer<typeof item>;
export type MatchedItem = z.infer<typeof matched>;
export type Stage = (typeof stages)[number];

export const orderSchema = z
  .object({
    number: z.string().regex(/^\d+$/),
    stage: z.enum(stages),
    paymentStatus: z.enum(payments),
    currency: z.literal("RUB"),
    payer,
    invoice: invoice.nullable(),
    items: z.array(item).min(1),
  })
  .superRefine((order, ctx) => {
    const ids = new Set<number>();
    for (const [index, item] of order.items.entries()) {
      if (ids.has(item.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", index, "id"],
          message: "Duplicate line number",
        });
      }
      ids.add(item.id);
      if (
        item.status === "matched" &&
        item.unitPriceKopecks * item.quantity !== item.lineTotalKopecks
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["items", index, "lineTotalKopecks"],
          message: "Incorrect line amount",
        });
      }
    }

    const total = totals(order.items);
    if (!Number.isSafeInteger(total.totalKopecks)) {
      ctx.addIssue({ code: "custom", message: "Order total exceeds safe integer range" });
    }
    if (
      (order.invoice === null) !== (order.paymentStatus === "not_issued") ||
      (order.invoice && !total.processedCount)
    ) {
      ctx.addIssue({ code: "custom", message: "Invoice and payment status disagree" });
    }
    const pending = order.items.some((i) => i.status === "pending");
    if (
      (order.stage === "received" && order.items.some((i) => i.status !== "pending")) ||
      (order.stage === "matching" && !pending) ||
      (["ready", "shipped"].includes(order.stage) && pending)
    ) {
      ctx.addIssue({ code: "custom", message: "Stage and selection progress disagree" });
    }
  });

export type Order = z.infer<typeof orderSchema>;
