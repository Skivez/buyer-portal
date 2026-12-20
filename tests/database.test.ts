import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, expect, it } from "vitest";
import { demoScope, readDemoInvoice, readDemoOrder } from "@/server/demo";
import { postgresRepository } from "@/server/db/repository";
import { seedDemo } from "@/server/db/seed";
import { fileRepository } from "@/server/repository";

const client = new PGlite();
const db = drizzle(client);
const pg = postgresRepository(db);

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "drizzle" });
  expect(await seedDemo(db)).toBe(true);
}, 30_000);
afterAll(async () => {
  await client.close();
});

it("can seed twice without altering existing data", async () => {
  expect(await seedDemo(db)).toBe(false);
});

it("returns the same order and the same PDF through both adapters", async () => {
  const pdf = await readDemoInvoice();
  for (const repository of [fileRepository, pg]) {
    expect(await repository.findOrder(demoScope)).toEqual(readDemoOrder());
    const bytes = await repository.findInvoice(demoScope);
    expect(bytes?.equals(pdf)).toBe(true);
  }
});

it("scopes the document and order to the same buyer", async () => {
  for (const repository of [fileRepository, pg]) {
    for (const scope of [
      { ...demoScope, buyerId: "another" },
      { ...demoScope, orderNumber: "123" },
    ]) {
      expect(await repository.findOrder(scope)).toBeNull();
      expect(await repository.findInvoice(scope)).toBeNull();
    }
  }
});

it("enforces selection consistency in PostgreSQL", async () => {
  await expect(
    client.exec("UPDATE order_lines SET unit_price_kopecks = 0 WHERE line_number = 10"),
  ).rejects.toThrow(/selection_consistent/);
});

it("keeps live invoices outside the public demo", async () => {
  await client.exec("UPDATE invoices SET is_training = false");
  try {
    expect(await pg.findOrder(demoScope)).toBeNull();
    expect(await pg.findInvoice(demoScope)).toBeNull();
  } finally {
    await client.exec("UPDATE invoices SET is_training = true");
  }
});

it("will neither show nor seed a real buyer in demo mode", async () => {
  await client.exec("UPDATE buyers SET is_fictional = false");
  try {
    expect(await pg.findOrder(demoScope)).toBeNull();
    expect(await pg.findInvoice(demoScope)).toBeNull();
    await expect(seedDemo(db)).rejects.toThrow("Cannot seed a real buyer");
  } finally {
    await client.exec("UPDATE buyers SET is_fictional = true");
  }
});

it("does not display an amount inconsistent with the issued PDF", async () => {
  await client.exec("UPDATE invoices SET total_kopecks = total_kopecks + 1");
  try {
    await expect(pg.findOrder(demoScope)).rejects.toThrow("Order and invoice totals disagree");
  } finally {
    await client.exec("UPDATE invoices SET total_kopecks = total_kopecks - 1");
  }
});
