import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";

export function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required for PostgreSQL");
  const sql = postgres(url, { max: 4, idle_timeout: 20, connect_timeout: 5, prepare: false });
  return { db: drizzle(sql), close: () => sql.end() };
}
