const integers = new Intl.NumberFormat("ru-RU", { useGrouping: "always" });
const decimals = new Intl.NumberFormat("ru-RU", {
  useGrouping: "always",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function money(kopecks: number): string {
  const formatter = kopecks % 100 ? decimals : integers;
  return formatter.format(kopecks / 100) + "\u00A0₽";
}

export function positions(n: number) {
  const last = n % 10;
  if (n % 100 >= 11 && n % 100 <= 14) return "позиций";
  if (last === 1) return "позицию";
  return last >= 2 && last <= 4 ? "позиции" : "позиций";
}

export function shipping(eta: string | null) {
  return eta?.replace(/(\d+)-(\d+)/g, "$1–$2") ?? "Уточняем срок";
}
