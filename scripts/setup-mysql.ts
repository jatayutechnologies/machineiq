import fs from "fs";
import path from "path";
import { buildInitialSeed } from "../src/lib/db";
import { checkMySQLHealth, ensureMySQLTables, writeFullStoreToMySQL } from "../src/lib/mysql";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx <= 0) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim();
    if (!(key in process.env)) process.env[key] = val;
  }
}

async function main() {
  loadEnvLocal();
  process.env.MACHINEIQ_DB_DRIVER = "mysql";
  console.log("MachineIQ — XAMPP MySQL / MariaDB Setup");

  try {
    await ensureMySQLTables();
    const seed = buildInitialSeed();
    await writeFullStoreToMySQL(seed);
    const health = await checkMySQLHealth();
    console.log("SUCCESS:", JSON.stringify(health, null, 2));
    console.log("Open phpMyAdmin at http://localhost/phpmyadmin to inspect all 25 tables.");
    process.exit(0);
  } catch (err) {
    console.error("MySQL setup failed:", err instanceof Error ? err.message : err);
    console.error(
      "Make sure XAMPP MySQL is started on 127.0.0.1:3306, or import database/mysql/001_machineiq_xampp.sql manually in phpMyAdmin."
    );
    process.exit(1);
  }
}

main();
