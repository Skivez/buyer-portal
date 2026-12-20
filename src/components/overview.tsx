import { totals } from "@/domain/totals";
import { Check, Download, FileClock, FileText } from "lucide-react";
import { money, positions } from "@/domain/format";
import { stages, type Order, type Stage } from "@/domain/order";
import s from "./overview.module.css";

const steps: Record<Stage, string> = {
  received: "Принята",
  matching: "Подбор",
  ready: "Предложение",
  shipped: "Отгружена",
};

function Stepper({ stage }: { stage: Stage }) {
  const active = stages.indexOf(stage);
  return (
    <ol className={s.steps} aria-label="Этапы заявки">
      {stages.map((step, i) => {
        const done = i < active || stage === "shipped";
        return (
          <li key={step} data-done={done} aria-current={i === active ? "step" : undefined}>
            <span className={s.dot}>{done && <Check size={14} strokeWidth={3} />}</span>
            <span>
              {steps[step]}
              {step === "matching" && <span className={s.fullStep}> товаров</span>}
              {done && <span className="sr-only">, пройдено</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function description(order: Order) {
  switch (order.stage) {
    case "received":
      return [
        "Заявка принята",
        "Скоро начнём искать товары у поставщиков. От вас пока ничего не требуется.",
      ];
    case "matching": {
      const remaining = order.items.filter((item) => item.status === "pending");
      if (remaining.length === 1 && remaining[0]) {
        return [
          "Подбираем товары",
          `Ищем у поставщиков «${remaining[0].clientName}». От вас пока ничего не требуется.`,
        ];
      }
      return [
        "Подбираем товары",
        "Проверяем цены и наличие у поставщиков. От вас пока ничего не требуется.",
      ];
    }
    case "ready":
      return [
        "Предложение готово",
        "Проверьте товары и сроки отгрузки. Товары, которых нет в наличии, в счёт не включены.",
      ];
    case "shipped":
      return [
        "Заказ отгружен",
        "Все товары из счёта переданы в доставку. Дополнительных действий не требуется.",
      ];
  }
}

function Invoice({ order }: { order: Order }) {
  const { invoice, paymentStatus } = order;
  const { totalKopecks, processedCount } = totals(order.items);
  const partial = order.items.some((i) => i.status === "pending");
  const paid = paymentStatus === "paid";

  if (!invoice) {
    return (
      <section className={`panel ${s.invoice} ${s.noInvoice}`} aria-labelledby="invoice-title">
        <FileClock size={30} strokeWidth={1.6} />
        <h2 id="invoice-title">Счёт ещё не выставлен</h2>
        <p>
          {processedCount > 0 && (
            <>
              Предварительно {money(totalKopecks)} за {processedCount} {positions(processedCount)}
              .{" "}
            </>
          )}
          Здесь появится PDF, когда поставщик подготовит счёт.
        </p>
      </section>
    );
  }

  return (
    <section className={`panel ${s.invoice}`} aria-labelledby="invoice-title">
      <div className={s.top}>
        <h2 id="invoice-title">
          <FileText size={19} />
          Счёт № {invoice.number}
        </h2>
        <span className={s.payment} data-paid={paid}>
          {paid ? "Оплачен" : "Не оплачен"}
        </span>
      </div>
      <div className={s.amount}>
        <strong>{money(totalKopecks)}</strong>
        <span>
          за {processedCount} {positions(processedCount)}
        </span>
      </div>
      <p className={s.note}>
        {partial
          ? "В счёт вошли только подобранные товары. Итог заявки ещё может измениться."
          : paid
            ? "В PDF указан статус на дату выставления счёта, до оплаты."
            : "В сумму включены только подобранные товары."}
      </p>
      <a
        className={s.download}
        href={`/api/orders/${order.number}/invoice`}
        download={invoice.filename}
      >
        <Download size={18} strokeWidth={2.2} />
        Скачать счёт <span>PDF</span>
      </a>
    </section>
  );
}

export function Overview({ order }: { order: Order }) {
  const { processedCount, totalCount } = totals(order.items);
  const [title, detail] = description(order);
  return (
    <div className={s.overview} aria-live="polite">
      <section className={`panel ${s.progress}`} aria-labelledby="progress-title">
        <div className={s.summary}>
          <div className={s.progressTitle}>
            <h2 id="progress-title">{title}</h2>
            <span className={s.count}>
              Подобрано {processedCount} из {totalCount}
            </span>
          </div>
          <p>{detail}</p>
        </div>
        <Stepper stage={order.stage} />
      </section>
      <Invoice order={order} />
    </div>
  );
}
