export const scenarios = [
  { id: "received", name: "Заявка принята", hint: "Подбор ещё не начался" },
  { id: "selecting", name: "Идёт подбор", hint: "Предложение в работе" },
  { id: "current", name: "Частичный счёт", hint: "Исходная заявка" },
  { id: "ready", name: "Предложение готово", hint: "Подбор завершён" },
  { id: "shipped", name: "Заказ отгружен", hint: "Оплата получена" },
] as const;
export type Scenario = (typeof scenarios)[number]["id"];

export function parseScenario(value: unknown): Scenario {
  return scenarios.find(({ id }) => id === value)?.id ?? "current";
}
