import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import source from "../data/demo/order.json";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(source.number);
});

test("shows each request next to its offer, prices, shipment and payer", async ({ page }) => {
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(source.items.length);
  for (const [i, item] of source.items.entries()) {
    const row = rows.nth(i);
    await expect(row).toContainText(item.clientName);
    await expect(row).toContainText(`${item.quantity} ${item.unit}`);
    if (item.supplierName) {
      await expect(row).toContainText(item.supplierName);
      await expect(row).toContainText(item.supplierSku!);
      for (const [column, value] of [
        [4, item.unitPriceKopecks],
        [5, item.lineTotalKopecks],
      ] as const) {
        const price = (value! / 100).toLocaleString("ru-RU") + " ₽";
        await expect(row.locator("td").nth(column)).toContainText(price);
      }
      const eta = item.shippingEta!.replace("-", "–");
      const shipping = row.locator("td").last();
      await expect(shipping).toContainText(eta);
      await expect(shipping).toContainText(eta, { useInnerText: true });
    } else {
      await expect(row).toContainText("В подборе");
      await expect(row).not.toContainText("₽");
    }
  }
  await expect(page.getByText("131 786 ₽", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Не оплачен", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Реквизиты покупателя/ }).click();
  const dialog = page.getByRole("dialog");
  for (const text of [
    source.payer.name,
    source.payer.inn,
    source.payer.kpp,
    source.payer.address,
    source.payer.email,
  ]) {
    await expect(dialog.getByText(text, { exact: true })).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: /Реквизиты покупателя/ })).toBeFocused();
});

test("downloads the original invoice and rejects an unknown order", async ({ page, request }) => {
  const pending = page.waitForEvent("download");
  await page.getByRole("link", { name: /Скачать счёт/ }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe("invoice-demo.pdf");
  const content = await readFile(await download.path());
  expect(content.equals(await readFile("data/demo/invoice-demo.pdf"))).toBe(true);
  const response = await request.get("/api/orders/853933/invoice");
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect(response.headers()["cache-control"]).toContain("no-store");
  expect((await request.get("/api/orders/1000/invoice")).status()).toBe(404);
  expect((await request.get("/materials/invoice-demo.pdf")).status()).toBe(404);
});

test("filters and searches both names and SKU without changing the order total", async ({
  page,
}) => {
  const search = page.getByRole("textbox", { name: /Поиск/ });
  const rows = page.locator("tbody tr");
  await page.getByRole("button", { name: /В подборе/ }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("Тройник DN160/110");
  await search.fill("Sinikon");
  await expect(page.getByText("Товары не найдены")).toBeVisible();
  await page.getByRole("button", { name: /Сбросить/ }).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");
  await expect(rows).toHaveCount(10);
  for (const term of ["Sinikon", "Ду110, 3", "demo001", "110x3.2"]) {
    await search.fill(term);
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("DEMO-001");
  }
  await page.getByRole("button", { name: "Очистить поиск" }).click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");
  await page.getByRole("button", { name: /Подобраны/ }).click();
  await expect(rows).toHaveCount(9);
  await expect(page.getByText("131 786 ₽", { exact: true }).first()).toBeVisible();
});

test("previews the complete workflow without mutating the original order", async ({ page }) => {
  for (const [name, title, payment, rowLabel, unmatched, stage] of [
    ["Заявка принята", "Заявка принята", "Счёт ещё не выставлен", "Ожидает подбора", 10, 0],
    ["Идёт подбор", "Подбираем товары", "Счёт ещё не выставлен", "В подборе", 5, 1],
    ["Предложение готово", "Предложение готово", "Не оплачен", "Нет в наличии", 1, 2],
    ["Заказ отгружен", "Заказ отгружен", "Оплачен", "Нет в наличии", 1, 3],
    ["Частичный счёт", "Подбираем товары", "Не оплачен", "В подборе", 1, 1],
  ] as const) {
    await page.getByRole("button", { name: "Демо-сценарии" }).click();
    await page.getByRole("menuitemradio", { name: new RegExp(name) }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.getByText(payment, { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /Скачать счёт/ })).toHaveCount(
      payment.startsWith("Счёт") ? 0 : 1,
    );
    const steps = page.getByRole("list", { name: "Этапы заявки" }).getByRole("listitem");
    await expect(steps.nth(stage)).toHaveAttribute("aria-current", "step");
    await expect(page.locator('[aria-current="step"]')).toHaveCount(1);
    await expect(page.locator("tbody tr").filter({ hasText: rowLabel })).toHaveCount(unmatched);
    await expect(page.locator("tbody tr").filter({ hasText: "₽" })).toHaveCount(10 - unmatched);
    if (unmatched === 10) await expect(page.locator("main")).not.toContainText("₽");
    else
      await expect(page.locator("main")).toContainText(unmatched === 5 ? "60 614 ₽" : "131 786 ₽");
  }
  await page.reload();
  await expect(page.getByText("Подобрано 9 из 10", { exact: true })).toBeVisible();
});

test("can switch scenarios by keyboard and clears the previous selection", async ({ page }) => {
  await page.getByRole("button", { name: /В подборе/ }).click();
  await page.getByRole("textbox").fill("Тройник");
  const menu = page.getByRole("button", { name: "Демо-сценарии" });
  await menu.press("Enter");
  const options = page.getByRole("menuitemradio");
  await expect(options.first()).toBeFocused();
  await page.keyboard.press("End");
  await expect(options.last()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Заказ отгружен" })).toBeVisible();
  await expect(menu).toBeFocused();
  await expect(page.getByRole("textbox")).toHaveValue("");
  await expect(page.locator("tbody tr")).toHaveCount(10);
  await expect(page.getByRole("button", { name: /Нет в наличии/ })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Оплачен", { exact: true })).toBeVisible();
});

test("is readable without horizontal page scrolling", async ({ page }) => {
  for (const width of [320, 360, 390, 600, 768, 921, 960, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.body.scrollWidth), String(width)).toBe(width);
    const clipped = await page
      .locator("td, th, h1, h2, button, .panel")
      .evaluateAll((nodes) =>
        nodes
          .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 2)
          .map((n) => n.textContent),
      );
    expect(clipped, String(width)).toEqual([]);
  }
});

test("supports copying the application number", async ({ page }) => {
  // Use an isolated clipboard so local test runs preserve the developer's clipboard.
  await page.evaluate(() => {
    let value = "";
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          value = text;
        },
        readText: async () => value,
      },
    });
  });
  await page.getByRole("button", { name: "Скопировать номер заявки" }).click();
  await expect(page.getByText("Номер скопирован")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(source.number);
});

test("meets automated accessibility checks on the page, menu and dialog", async ({ page }) => {
  async function check() {
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations.map(({ id, nodes }) => [id, nodes.map((n) => n.target)])).toEqual([]);
  }
  await check();
  await page.getByRole("button", { name: "Демо-сценарии" }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await check();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Реквизиты покупателя/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await check();
});
