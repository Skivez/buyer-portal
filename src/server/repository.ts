import type { Order } from "@/domain/order";
import { demoScope, readDemoInvoice, readDemoOrder } from "./demo";

export type OrderScope = {
  buyerId: string;
  orderNumber: string;
  trainingOnly: boolean;
};

export interface OrderRepository {
  findOrder(scope: OrderScope): Promise<Order | null>;
  findInvoice(scope: OrderScope): Promise<Buffer | null>;
}

function isDemo({ buyerId, orderNumber }: OrderScope) {
  return buyerId === demoScope.buyerId && orderNumber === demoScope.orderNumber;
}

export const fileRepository: OrderRepository = {
  async findOrder(scope) {
    return isDemo(scope) ? readDemoOrder() : null;
  },
  async findInvoice(scope) {
    return isDemo(scope) ? readDemoInvoice() : null;
  },
};
