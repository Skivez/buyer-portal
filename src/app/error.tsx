"use client";

import styles from "./page.module.css";

export default function OrderError({ reset }: { reset: () => void }) {
  return (
    <main className={`container panel ${styles.message}`}>
      <h1>Не удалось загрузить заявку</h1>
      <p>Данные временно недоступны. Попробуйте обновить их через минуту.</p>
      <button onClick={reset}>Попробовать ещё раз</button>
    </main>
  );
}
