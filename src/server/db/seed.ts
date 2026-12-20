import { totals } from "@/domain/totals";
import { eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { demoScope, readDemoInvoice, readDemoOrder } from "../demo";
import { buyers, invoices, lines, orders } from "./schema";

export async function seedDemo<T extends PgQueryResultHKT>(db: PgDatabase<T>) {
  const order = readDemoOrder();
  const invoice = order.invoice;
  if (!invoice?.isTraining || !order.payer.isFictional) {
    throw new Error("Only fictional orders may be seeded");
  }
  const pdf = await readDemoInvoice();
  const { buyerId } = demoScope;
  return db.transaction(async (tx) => {
    await tx
      .insert(buyers)
      .values({ id: buyerId, ...order.payer })
      .onConflictDoNothing();
    const [buyer] = await tx
      .select({ isFictional: buyers.isFictional })
      .from(buyers)
      .where(eq(buyers.id, buyerId));
    if (!buyer?.isFictional) throw new Error("Cannot seed a real buyer");
    const [created] = await tx
      .insert(orders)
      .values({
        number: order.number,
        buyerId,
        stage: order.stage,
        paymentStatus: order.paymentStatus,
      })
      .onConflictDoNothing()
      .returning({ id: orders.id });
    if (!created) return false;

    await tx.insert(lines).values(
      order.items.map((item) => ({
        orderId: created.id,
        id: item.id,
        clientName: item.clientName,
        quantity: item.quantity,
        unit: item.unit,
        status: item.status,
        supplierName: item.supplierName,
        supplierSku: item.supplierSku,
        unitPriceKopecks: item.unitPriceKopecks,
        shippingEta: item.shippingEta,
      })),
    );
    await tx.insert(invoices).values({
      orderId: created.id,
      ...invoice,
      pdf,
      totalKopecks: totals(order.items).totalKopecks,
    });
    return true;
  });
}
