import fs from "fs";
import path from "path";
import { buildInitialSeed } from "../src/lib/db";
import { MYSQL_TABLES, buildCreateTableSql } from "../src/lib/mysql-schema";

function sqlEscape(val: unknown, kind: "string" | "number" | "boolean" | "json"): string {
  if (val === undefined || val === null) {
    return kind === "json" ? "'{}'" : "NULL";
  }
  if (kind === "boolean") {
    return val ? "1" : "0";
  }
  if (kind === "number") {
    const n = Number(val);
    return Number.isFinite(n) ? String(n) : "0";
  }
  const str = kind === "json" ? JSON.stringify(val) : String(val);
  const escaped = str
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n");
  return `'${escaped}'`;
}

function main() {
  const seed = buildInitialSeed();
  const outDir = path.join(process.cwd(), "database", "mysql");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "001_machineiq_xampp.sql");

  const parts: string[] = [
    "-- =============================================================================",
    "-- MACHINEIQ — Industrial Intelligence SaaS Platform",
    "-- XAMPP / MariaDB / MySQL Complete Schema + Demo Seed Script",
    "-- Import directly in phpMyAdmin: http://localhost/phpmyadmin",
    "-- =============================================================================",
    "",
    "SET NAMES utf8mb4;",
    "SET FOREIGN_KEY_CHECKS = 0;",
    "SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';",
    "",
    "CREATE DATABASE IF NOT EXISTS `machineiq` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;",
    "USE `machineiq`;",
    "",
    "-- =============================================================================",
    "-- 1. TABLE DEFINITIONS (25 NORMALIZED TABLES)",
    "-- =============================================================================",
    "",
  ];

  for (const table of MYSQL_TABLES) {
    parts.push(`-- Table: ${table.name}`);
    parts.push(buildCreateTableSql(table));
    parts.push("");
  }

  parts.push("-- =============================================================================");
  parts.push("-- 2. SEED DATA (Acme Manufacturing Pvt. Ltd. + Bharat Precision Works Ltd.)");
  parts.push("-- All seeded demo users share password: MachineIQ@2026");
  parts.push("-- =============================================================================");
  parts.push("");

  for (const table of MYSQL_TABLES) {
    const rows = seed[table.name] as unknown as Record<string, unknown>[];
    if (!rows || rows.length === 0) continue;

    parts.push(`-- Seed: ${table.name} (${rows.length} rows)`);
    parts.push(`DELETE FROM \`${table.name}\`;`);

    const colNames = table.columns.map((c) => `\`${c.name}\``).join(", ");
    // Batch inserts in chunks of 40 rows for phpMyAdmin import speed
    for (let i = 0; i < rows.length; i += 40) {
      const chunk = rows.slice(i, i + 40);
      const valueLines = chunk.map((row) => {
        const vals = table.columns.map((col) => sqlEscape(row[col.name], col.kind));
        return `(${vals.join(", ")})`;
      });
      parts.push(`INSERT INTO \`${table.name}\` (${colNames}) VALUES\n${valueLines.join(",\n")};`);
    }
    parts.push("");
  }

  parts.push("SET FOREIGN_KEY_CHECKS = 1;");
  parts.push("-- End of MachineIQ XAMPP/phpMyAdmin SQL Import Script");

  fs.writeFileSync(outPath, parts.join("\n"), "utf8");
  console.log(`Generated ${outPath} (${(fs.statSync(outPath).size / 1024).toFixed(1)} KB)`);
}

main();
