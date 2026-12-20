"use client";

import { totals } from "@/domain/totals";
import { ArrowRight, Clock3, PackageX, Search, SearchX, X } from "lucide-react";
import { useRef, useState } from "react";
import { money, positions, shipping } from "@/domain/format";
import type { Item, Stage } from "@/domain/order";
import s from "./products.module.css";

type Filter = "all" | Item["status"];

const filters: Record<Filter, string> = {
  all: "Все",
  matched: "Подобраны",
  pending: "В подборе",
  unavailable: "Нет в наличии",
};

function normalize(text: string) {
  return text
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[×х]/g, "x")
    .replace(/[\s\-\/.,]+/g, "");
}

function Shipping({ eta }: { eta: string | null }) {
  const label = shipping(eta);
  const split = label.indexOf(" после ");
  if (split === -1) return label;
  return (
    <>
      {label.slice(0, split)}
      <span className={s.after}>{label.slice(split)}</span>
    </>
  );
}

function Product({ item, stage }: { item: Item; stage: Stage }) {
  const pending = item.status === "pending";
  const pendingLabel = stage === "received" ? "Ожидает подбора" : "В подборе";
  return (
    <tr className={s.item} data-state={item.status}>
      <td className={s.number}>
        <span className={s.mobile}>Позиция </span>
        {item.id}
      </td>
      <td className={s.request}>
        <span className={s.mobile}>Вы запросили</span>
        {item.clientName}
      </td>
      <td className={s.offer}>
        <ArrowRight className={s.arrow} size={16} aria-hidden="true" />
        {item.status === "matched" ? (
          <>
            <span className={s.mobile}>Предложение поставщика</span>
            {item.supplierName}
            <span className={s.sku}>Арт. {item.supplierSku}</span>
          </>
        ) : (
          <span className={s.unmatched}>
            {pending ? <Clock3 size={15} /> : <PackageX size={15} />}
            {pending ? pendingLabel : "Нет в наличии"}
          </span>
        )}
      </td>
      <td className={s.quantity}>
        <span className={s.mobile}>Кол-во</span>
        {item.quantity} {item.unit}
      </td>
      {item.status === "matched" ? (
        <>
          <td className={s.price}>
            <span className={s.mobile}>Цена за ед.</span>
            {money(item.unitPriceKopecks)}
          </td>
          <td className={s.sum}>
            <span className={s.mobile}>Сумма</span>
            {money(item.lineTotalKopecks)}
          </td>
          <td className={s.shipping}>
            <span className={s.mobile}>Отгрузка </span>
            <Shipping eta={item.shippingEta} />
          </td>
        </>
      ) : (
        <td colSpan={3} className={s.unknown}>
          {pending ? "Цена и срок отгрузки появятся после подбора" : "Товар не включён в счёт"}
        </td>
      )}
    </tr>
  );
}

export function Products({ items, stage }: { items: Item[]; stage: Stage }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const { processedCount, totalCount, totalKopecks } = totals(items);
  const pending = items.filter((item) => item.status === "pending").length;
  const counts = {
    all: totalCount,
    matched: processedCount,
    pending,
    unavailable: totalCount - processedCount - pending,
  };
  const query = normalize(search);
  const visible = items.filter(
    (item) =>
      (filter === "all" || item.status === filter) &&
      [item.clientName, item.supplierName, item.supplierSku].some(
        (text) => text && normalize(text).includes(query),
      ),
  );

  function clearSearch() {
    setSearch("");
    searchInput.current?.focus();
  }

  function reset() {
    setFilter("all");
    clearSearch();
  }

  return (
    <section className={`panel ${s.products}`} aria-labelledby="products-heading">
      <div className={s.toolbar}>
        <h2 id="products-heading">Состав заявки</h2>
        <div className={s.filters} role="group" aria-label="Статус подбора">
          {(Object.keys(filters) as Filter[]).map(
            (id) =>
              (id === "all" || (counts[id] > 0 && counts[id] < totalCount)) && (
                <button key={id} onClick={() => setFilter(id)} aria-pressed={id === filter}>
                  {filters[id]} <span>{counts[id]}</span>
                </button>
              ),
          )}
        </div>
        <div className={s.search} role="search">
          <Search size={17} />
          <input
            ref={searchInput}
            type="text"
            inputMode="search"
            placeholder="Найти товар"
            aria-label="Поиск по названию или артикулу"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button aria-label="Очистить поиск" onClick={clearSearch}>
              <X size={17} />
            </button>
          )}
        </div>
      </div>
      <span className="sr-only" role="status">
        Найдено {visible.length} из {totalCount}
      </span>
      {visible.length > 0 ? (
        <table className={s.table} aria-labelledby="products-heading">
          <thead>
            <tr>
              <th scope="col" className={s.number}>
                №
              </th>
              <th scope="col" className={s.request}>
                Вы запросили
              </th>
              <th scope="col" className={s.offer}>
                Предложение поставщика
              </th>
              <th scope="col" className={s.quantity}>
                Кол-во
              </th>
              <th scope="col" className={s.price}>
                Цена за ед.
              </th>
              <th scope="col" className={s.sum}>
                Сумма
              </th>
              <th scope="col" className={s.shipping}>
                Отгрузка
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((item) => (
              <Product key={item.id} item={item} stage={stage} />
            ))}
          </tbody>
        </table>
      ) : (
        <div className={s.empty}>
          <SearchX size={28} />
          <h3>Товары не найдены</h3>
          <p>Проверьте название, артикул или фильтр.</p>
          <button onClick={reset}>Сбросить поиск и фильтр</button>
        </div>
      )}
      {processedCount > 0 && (
        <div className={s.totals}>
          <div>
            <span>Итого по заявке</span>
            <p>
              За {processedCount} {positions(processedCount)}
              {pending > 0 && " · без товаров в подборе"}
            </p>
          </div>
          <strong>{money(totalKopecks)}</strong>
        </div>
      )}
    </section>
  );
}
