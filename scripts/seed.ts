import { loadEnvConfig } from "@next/env";
import { connect } from "../src/server/db/connect";
import { seedDemo } from "../src/server/db/seed";

async function main() {
  loadEnvConfig(process.cwd());
  const { db, close } = connect();
  try {
    console.log((await seedDemo(db)) ? "Demo order created" : "Demo order already exists");
  } finally {
    await close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Could not seed database");
  process.exitCode = 1;
});
