import Link from "next/link";
import styles from "./page.module.css";

export default function NotFound() {
  return (
    <main className={`container panel ${styles.message}`}>
      <h1>Заявка не найдена</h1>
      <p>Проверьте ссылку или вернитесь к учебной заявке.</p>
      <Link href="/">Открыть кабинет</Link>
    </main>
  );
}
