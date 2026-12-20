import { preview } from "@/domain/preview";
import { totals } from "@/domain/totals";
import { describe, expect, it } from "vitest";
import { money, shipping } from "@/domain/format";
import { orderSchema } from "@/domain/order";
import { parseScenario, scenarios } from "@/domain/scenarios";
import { readDemoOrder } from "@/server/demo";

describe("buyer order", () => {
  const order = readDemoOrder();
  it("uses only the selected lines and preserves a missing price", () => {
    expect(totals(order.items)).toEqual({
      processedCount: 9,
      totalCount: 10,
      totalKopecks: 13_178_600,
    });
    expect(order.items.at(-1)).toMatchObject({
      status: "pending",
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      quantity: 4,
    });
  });
  it("rejects inconsistent totals, duplicate ids and missing prices represented as zero", () => {
    const first = order.items[0]!;
    const last = order.items.at(-1)!;
    for (const items of [
      [{ ...first, lineTotalKopecks: 1 }, last],
      [first, first, last],
      [first, { ...last, unitPriceKopecks: 0 }],
      [first, { ...last, supplierName: "Ошибочный товар" }],
    ]) {
      expect(orderSchema.safeParse({ ...order, items }).success).toBe(false);
    }
  });
  it("keeps payment independent of selection", () => {
    expect(orderSchema.parse({ ...order, paymentStatus: "paid" }).stage).toBe("matching");
    expect(orderSchema.safeParse({ ...order, invoice: null }).success).toBe(false);
  });
  it("does not round away kopecks or imply a shipping date", () => {
    expect(money(13_178_600).replace(/\s/g, " ")).toBe("131 786 ₽");
    expect(money(105).replace(/\s/g, " ")).toBe("1,05 ₽");
    expect(shipping(null)).toBe("Уточняем срок");
    expect(shipping("2-3 рабочих дня после оплаты")).toBe("2–3 рабочих дня после оплаты");
  });
  it("only offers the PDF when the selection matches its nine lines", () => {
    for (const scenario of scenarios) {
      const shown = preview(order, scenario.id);
      if (shown.invoice) {
        expect(shown.items.filter((item) => item.status === "matched")).toEqual(
          order.items.slice(0, 9),
        );
      } else {
        expect(shown.paymentStatus).toBe("not_issued");
      }
    }
    expect(preview(order, "received").items.every((i) => i.status === "pending")).toBe(true);
    expect(preview(order, "shipped").paymentStatus).toBe("paid");
    expect(parseScenario(["ready"])).toBe("current");
    expect(parseScenario("unknown")).toBe("current");
    expect(order).toEqual(readDemoOrder());
  });
});
