"use client";

import * as Dialog from "@radix-ui/react-dialog";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Building2, Check, ChevronDown, Copy, SlidersHorizontal, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { Order } from "@/domain/order";
import { type Scenario, scenarios } from "@/domain/scenarios";
import s from "./header.module.css";

type Payer = Order["payer"];

function BuyerDetails({ payer }: { payer: Payer }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger className={s.buyer}>
        <span className={s.avatar}>
          <Building2 size={19} />
        </span>
        <span className={s.buyerName}>
          {payer.name}{" "}
          <small>
            Реквизиты<span className="sr-only"> покупателя</span>
          </small>
        </span>
        <ChevronDown size={16} />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={s.overlay} />
        <Dialog.Content className={s.dialog}>
          <Dialog.Title className={s.dialogTitle}>Реквизиты покупателя</Dialog.Title>
          <Dialog.Close className={s.close} aria-label="Закрыть реквизиты">
            <X size={20} />
          </Dialog.Close>
          <Dialog.Description className={s.description}>Покупатель и плательщик</Dialog.Description>
          <p className={s.company}>{payer.name}</p>
          <dl className={s.details}>
            <div>
              <dt>ИНН</dt>
              <dd>{payer.inn}</dd>
            </div>
            <div>
              <dt>КПП</dt>
              <dd>{payer.kpp}</dd>
            </div>
            <div>
              <dt>Адрес</dt>
              <dd>{payer.address}</dd>
            </div>
            <div>
              <dt>Эл. почта</dt>
              <dd>{payer.email}</dd>
            </div>
          </dl>
          {payer.isFictional && (
            <p className={s.warning}>Учебные реквизиты. Не используйте их для оплаты.</p>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Header({ payer }: { payer: Payer }) {
  return (
    <header className={s.header}>
      <div className={`container ${s.bar}`}>
        <div className={s.logo}>
          <svg width="35" height="35" viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
            <path d="M20 1 36 10 29.5 13.7 13.5 4.7zM4 10 10.1 6.6 26.2 15.6 20 19zM3 13 18.5 21.7V39L3 30.2z" />
            <path d="M21.5 21.7 37 13V30.2L21.5 39z" fill="#1245bb" />
          </svg>
          Снабли
        </div>
        <span className={s.section}>Кабинет покупателя</span>
        <BuyerDetails payer={payer} />
      </div>
    </header>
  );
}

function CopyNumber({ number }: { number: string }) {
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 1800);
    return () => clearTimeout(id);
  }, [notice]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(number);
      setNotice("Номер скопирован");
    } catch {
      setNotice("Не удалось скопировать");
    }
  }

  return (
    <button
      className={s.copy}
      aria-label="Скопировать номер заявки"
      onClick={copy}
      title="Скопировать номер заявки"
    >
      {notice === "Номер скопирован" ? <Check size={18} /> : <Copy size={18} />}
      <span role="status" className={s.notice}>
        {notice}
      </span>
    </button>
  );
}

function ScenarioMenu({ scenario }: { scenario: Scenario }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  function change(id: string) {
    startTransition(() => {
      router.replace(id === "current" ? "/" : `/?scenario=${id}`, { scroll: false });
    });
  }
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className={s.demo} aria-label="Демо-сценарии" aria-busy={isPending}>
        <SlidersHorizontal size={16} />
        <span>
          Демо<span className={s.longLabel}>-сценарии</span>
        </span>
        <ChevronDown size={15} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className={s.menu} sideOffset={8} align="end" collisionPadding={12}>
          <Menu.Label className={s.menuTitle}>Сценарии демо</Menu.Label>
          <Menu.RadioGroup value={scenario} onValueChange={change}>
            {scenarios.map(({ id, name, hint }) => (
              <Menu.RadioItem key={id} value={id} className={s.option}>
                <span>
                  {name}
                  <small>{hint}</small>
                </span>
                <Menu.ItemIndicator>
                  <Check size={18} />
                </Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function OrderHeading({ number, scenario }: { number: string; scenario: Scenario }) {
  return (
    <div className={s.heading}>
      <h1>Заявка № {number}</h1>
      <CopyNumber number={number} />
      <ScenarioMenu scenario={scenario} />
    </div>
  );
}
