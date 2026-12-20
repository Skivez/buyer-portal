import { totals } from "@/domain/totals";
import { readFile } from "node:fs/promises";
import path from "node:path";
import source from "../../data/demo/order.json";
import { orderSchema } from "@/domain/order";

export const demoScope = {
  buyerId: "demo-buyer",
  orderNumber: source.number,
  trainingOnly: true,
};

export function readDemoOrder() {
  const order = orderSchema.parse({ ...source, stage: "matching" });
  const result = totals(order.items);
  if (
    result.processedCount !== source.processedCount ||
    result.totalCount !== source.totalCount ||
    result.totalKopecks !== source.totalKopecks
  ) {
    throw new Error("Demo item totals disagree with the source order");
  }
  return order;
}

export function readDemoInvoice() {
  // A fixed server path, never constructed from a URL or a database value.
  return readFile(path.join(process.cwd(), "data/demo/invoice-demo.pdf"));
}
