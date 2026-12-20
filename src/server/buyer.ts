import "server-only";
import { connect } from "./db/connect";
import { postgresRepository } from "./db/repository";
import { demoScope } from "./demo";
import { fileRepository, type OrderRepository } from "./repository";

let database: OrderRepository | undefined;

function repository() {
  switch (process.env.DATA_SOURCE ?? "demo") {
    case "demo":
      return fileRepository;
    case "postgres":
      return (database ??= postgresRepository(connect().db));
    default:
      throw new Error("Set DATA_SOURCE to demo or postgres");
  }
}

// The public demo has one server-defined identity, even in PostgreSQL mode.
// Replace this boundary with an authenticated buyer session for real accounts.
export async function getPublicOrder(number = demoScope.orderNumber) {
  if (number !== demoScope.orderNumber) return null;
  const order = await repository().findOrder(demoScope);
  if (!order?.payer.isFictional || (order.invoice && !order.invoice.isTraining)) return null;
  return order;
}

export async function getPublicInvoice(number: string) {
  const order = await getPublicOrder(number);
  if (!order?.invoice) return null;
  const bytes = await repository().findInvoice(demoScope);
  if (!bytes?.length) return null;
  return { filename: order.invoice.filename, bytes };
}
