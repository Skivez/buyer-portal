import { totals } from "@/domain/totals";
import { and, eq, isNull, or } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { orderSchema } from "@/domain/order";
import type { OrderRepository, OrderScope } from "../repository";
import { buyers, invoices, lines, orders } from "./schema";

function belongsTo({ buyerId, orderNumber, trainingOnly }: OrderScope) {
  return and(
    eq(orders.buyerId, buyerId),
    eq(orders.number, orderNumber),
    trainingOnly ? eq(buyers.isFictional, true) : undefined,
    trainingOnly ? or(isNull(invoices.orderId), eq(invoices.isTraining, true)) : undefined,
  );
}

export function postgresRepository<T extends PgQueryResultHKT>(db: PgDatabase<T>): OrderRepository {
  return {
    async findOrder(scope) {
      // Read one consistent snapshot, without copying PDF bytes into each row.
      const rows = await db
        .select({
          order: orders,
          payer: buyers,
          item: lines,
          invoice: {
            number: invoices.number,
            filename: invoices.filename,
            isTraining: invoices.isTraining,
            totalKopecks: invoices.totalKopecks,
          },
        })
        .from(orders)
        .innerJoin(buyers, eq(orders.buyerId, buyers.id))
        .innerJoin(lines, eq(orders.id, lines.orderId))
        .leftJoin(invoices, eq(orders.id, invoices.orderId))
        .where(belongsTo(scope))
        .orderBy(lines.id);

      const first = rows[0];
      if (!first) return null;
      const order = orderSchema.parse({
        ...first.order,
        payer: first.payer,
        invoice: first.invoice,
        items: rows.map(({ item }) => ({
          ...item,
          lineTotalKopecks:
            item.unitPriceKopecks === null ? null : item.quantity * item.unitPriceKopecks,
        })),
      });
      if (first.invoice && totals(order.items).totalKopecks !== first.invoice.totalKopecks) {
        throw new Error("Order and invoice totals disagree");
      }
      return order;
    },
    async findInvoice(scope) {
      const [row] = await db
        .select({ pdf: invoices.pdf })
        .from(orders)
        .innerJoin(buyers, eq(orders.buyerId, buyers.id))
        .innerJoin(invoices, eq(orders.id, invoices.orderId))
        .where(belongsTo(scope))
        .limit(1);
      return row ? Buffer.from(row.pdf) : null;
    },
  };
}
