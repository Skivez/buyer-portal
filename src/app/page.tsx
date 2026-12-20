import { preview } from "@/domain/preview";
import { notFound } from "next/navigation";
import { parseScenario } from "@/domain/scenarios";
import { getPublicOrder } from "@/server/buyer";
import { Header, OrderHeading } from "@/components/header";
import { Overview } from "@/components/overview";
import { Products } from "@/components/products";
import styles from "./page.module.css";

export default async function OrderPage({ searchParams }: PageProps<"/">) {
  const scenario = parseScenario((await searchParams).scenario);
  const source = await getPublicOrder();
  if (!source) notFound();
  const order = preview(source, scenario);

  return (
    <>
      <Header payer={order.payer} />
      <main className="container">
        <OrderHeading number={order.number} scenario={scenario} />
        <Overview order={order} />
        <Products key={scenario} items={order.items} stage={order.stage} />
      </main>
      <footer className={`container ${styles.footer}`}>
        Учебный кабинет. Реквизиты вымышлены, счёт не предназначен для оплаты.
      </footer>
    </>
  );
}
