import { orderSchema, type Order, type Item } from "./order";
import type { Scenario } from "./scenarios";

function pending(item: Item): Item {
  return {
    ...item,
    status: "pending",
    supplierName: null,
    supplierSku: null,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
  };
}

// A read-only preview. Never create an offer absent from the source PDF.
export function preview(order: Order, scenario: Scenario): Order {
  if (scenario === "current") return order;
  if (scenario === "received" || scenario === "selecting") {
    const keep = scenario === "received" ? 0 : Math.floor(order.items.length / 2);
    return orderSchema.parse({
      ...order,
      stage: scenario === "received" ? "received" : "matching",
      paymentStatus: "not_issued",
      invoice: null,
      items: order.items.map((item, index) => (index < keep ? item : pending(item))),
    });
  }

  return orderSchema.parse({
    ...order,
    stage: scenario,
    paymentStatus: scenario === "shipped" ? "paid" : "unpaid",
    items: order.items.map((item) =>
      item.status === "pending" ? { ...item, status: "unavailable" } : item,
    ),
  });
}
