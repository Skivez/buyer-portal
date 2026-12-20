import type { Item } from "./order";

export function totals(items: readonly Item[]) {
  let totalKopecks = 0;
  let processedCount = 0;
  for (const item of items) {
    if (item.status === "matched") {
      totalKopecks += item.lineTotalKopecks;
      processedCount += 1;
    }
  }
  return { processedCount, totalCount: items.length, totalKopecks };
}
