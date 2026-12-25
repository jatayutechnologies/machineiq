import mysql from "mysql2/promise";
import { MYSQL_TABLES, buildCreateTableSql, type TableDef } from "./mysql-schema";
import type { MachineIQStore } from "./types";

let pool: mysql.Pool | null = null;
let lastLoadedSnapshot: Map<string, Map<string, string>> | null = null;

export function isMySQLConfigured(): boolean {
  const driver = (process.env.MACHINEIQ_DB_DRIVER || "").toLowerCase();
  if (driver === "mysql") return true;
  if (driver === "json" || driver === "supabase") return false;
  return Boolean(process.env.MYSQL_HOST && process.env.MYSQL_DATABASE);
}

export function getMySQLConfig() {
  return {
    host: process.env.MYSQL_HOST || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "machineiq",
  };
}

export function getMySQLPool(): mysql.Pool {
  if (!pool) {
    const cfg = getMySQLConfig();
    pool = mysql.createPool({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: "utf8mb4",
    });
  }
  return pool;
}

function serializeValue(val: unknown, kind: "string" | "number" | "boolean" | "json"): unknown {
  if (val === undefined || val === null) {
    return kind === "json" ? "{}" : null;
  }
  if (kind === "boolean") return val ? 1 : 0;
  if (kind === "number") {
    const n = Number(val);
    return Number.isFinite(n) ? n : 0;
  }
  if (kind === "json") return JSON.stringify(val);
  return String(val);
}

function deserializeRow(table: TableDef, raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const col of table.columns) {
    const v = raw[col.name];
    if (v === null || v === undefined) {
      if (col.kind === "json") out[col.name] = {};
      else out[col.name] = undefined;
      continue;
    }
    if (col.kind === "boolean") {
      out[col.name] = Boolean(Number(v));
    } else if (col.kind === "number") {
      out[col.name] = Number(v);
    } else if (col.kind === "json") {
      if (typeof v === "string") {
        try {
          out[col.name] = JSON.parse(v);
        } catch {
          out[col.name] = {};
        }
      } else {
        out[col.name] = v;
      }
    } else {
      out[col.name] = String(v);
    }
  }
  return out;
}

function buildSnapshot(store: MachineIQStore): Map<string, Map<string, string>> {
  const snap = new Map<string, Map<string, string>>();
  for (const table of MYSQL_TABLES) {
    const map = new Map<string, string>();
    const rows = (store[table.name] as unknown as Record<string, unknown>[]) || [];
    for (const row of rows) {
      const id = String(row[table.primaryKey] ?? "");
      if (id) map.set(id, JSON.stringify(row));
    }
    snap.set(table.name, map);
  }
  return snap;
}

/**
 * Ensures database tables exist (safe to call on startup against an empty XAMPP database).
 */
export async function ensureMySQLTables(): Promise<void> {
  const cfg = getMySQLConfig();
  const bootstrap = await mysql.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    charset: "utf8mb4",
  });
  await bootstrap.query(
    `CREATE DATABASE IF NOT EXISTS \`${cfg.database.replace(/`/g, "")}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
  );
  await bootstrap.end();

  const db = getMySQLPool();
  for (const table of MYSQL_TABLES) {
    await db.query(buildCreateTableSql(table));
  }
}

/**
 * Loads all 25 normalized tables from MySQL into a typed MachineIQStore.
 * If the organisations table is empty, automatically seeds demo data into MySQL.
 */
export async function loadStoreFromMySQL(
  buildSeed: () => MachineIQStore
): Promise<MachineIQStore> {
  const db = getMySQLPool();

  try {
    const [check] = await db.query("SELECT COUNT(*) as cnt FROM `organisations`");
    const count = Number((check as Record<string, unknown>[])[0]?.cnt ?? 0);
    if (count === 0) {
      const seeded = buildSeed();
      await writeFullStoreToMySQL(seeded);
      lastLoadedSnapshot = buildSnapshot(seeded);
      return seeded;
    }
  } catch {
    // Database or tables don't exist yet — create & seed automatically
    await ensureMySQLTables();
    const seeded = buildSeed();
    await writeFullStoreToMySQL(seeded);
    lastLoadedSnapshot = buildSnapshot(seeded);
    return seeded;
  }

  const result: Partial<MachineIQStore> = {};
  for (const table of MYSQL_TABLES) {
    const [rows] = await db.query(`SELECT * FROM \`${table.name}\``);
    const list = (rows as Record<string, unknown>[]).map((r) => deserializeRow(table, r));
    (result as Record<string, unknown>)[table.name] = list;
  }

  const store = result as MachineIQStore;
  lastLoadedSnapshot = buildSnapshot(store);
  return store;
}

/**
 * Writes every table row inside a transaction (used for initial seeding or CLI reset).
 */
export async function writeFullStoreToMySQL(store: MachineIQStore): Promise<void> {
  const db = getMySQLPool();
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query("SET FOREIGN_KEY_CHECKS = 0");

    for (const table of MYSQL_TABLES) {
      const rows = (store[table.name] as unknown as Record<string, unknown>[]) || [];
      await conn.query(`DELETE FROM \`${table.name}\``);
      if (rows.length === 0) continue;

      const cols = table.columns.map((c) => `\`${c.name}\``).join(", ");
      const placeholders = `(${table.columns.map(() => "?").join(", ")})`;

      for (let i = 0; i < rows.length; i += 50) {
        const chunk = rows.slice(i, i + 50);
        const sql = `INSERT INTO \`${table.name}\` (${cols}) VALUES ${chunk.map(() => placeholders).join(", ")}`;
        const values: unknown[] = [];
        for (const row of chunk) {
          for (const col of table.columns) {
            values.push(serializeValue(row[col.name], col.kind));
          }
        }
        await conn.query(sql, values);
      }
    }

    await conn.query("SET FOREIGN_KEY_CHECKS = 1");
    await conn.commit();
    lastLoadedSnapshot = buildSnapshot(store);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Persists only changed/inserted/deleted rows to MySQL inside a transaction,
 * so UI actions immediately update real rows visible in phpMyAdmin.
 */
export async function syncStoreDiffToMySQL(store: MachineIQStore): Promise<void> {
  if (!lastLoadedSnapshot) {
    await writeFullStoreToMySQL(store);
    return;
  }

  const nextSnap = buildSnapshot(store);
  const db = getMySQLPool();
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    for (const table of MYSQL_TABLES) {
      const prevMap = lastLoadedSnapshot.get(table.name) ?? new Map<string, string>();
      const currMap = nextSnap.get(table.name) ?? new Map<string, string>();
      const rows = (store[table.name] as unknown as Record<string, unknown>[]) || [];

      // Delete removed rows
      const removedIds: string[] = [];
      for (const oldId of prevMap.keys()) {
        if (!currMap.has(oldId)) removedIds.push(oldId);
      }
      if (removedIds.length > 0) {
        const marks = removedIds.map(() => "?").join(", ");
        await conn.query(
          `DELETE FROM \`${table.name}\` WHERE \`${table.primaryKey}\` IN (${marks})`,
          removedIds
        );
      }

      // Upsert created/modified rows
      const cols = table.columns.map((c) => `\`${c.name}\``).join(", ");
      const updates = table.columns
        .filter((c) => c.name !== table.primaryKey)
        .map((c) => `\`${c.name}\` = VALUES(\`${c.name}\`)`)
        .join(", ");
      const marks = table.columns.map(() => "?").join(", ");

      for (const row of rows) {
        const id = String(row[table.primaryKey] ?? "");
        if (!id) continue;
        const currJson = currMap.get(id);
        if (prevMap.get(id) === currJson) continue;

        const values = table.columns.map((c) => serializeValue(row[c.name], c.kind));
        await conn.query(
          `INSERT INTO \`${table.name}\` (${cols}) VALUES (${marks}) ON DUPLICATE KEY UPDATE ${updates}`,
          values
        );
      }
    }

    await conn.commit();
    lastLoadedSnapshot = nextSnap;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function checkMySQLHealth() {
  const cfg = getMySQLConfig();
  if (!isMySQLConfigured()) {
    return {
      driver: process.env.MACHINEIQ_DB_DRIVER || "json",
      connected: true,
      message: "Running in local JSON persistence mode (set MACHINEIQ_DB_DRIVER=mysql for XAMPP MySQL).",
    };
  }

  try {
    const db = getMySQLPool();
    const [verRows] = await db.query("SELECT VERSION() as version, DATABASE() as db_name");
    const info = (verRows as Record<string, string>[])[0];
    const [tblRows] = await db.query(
      "SELECT COUNT(*) as table_count FROM information_schema.tables WHERE table_schema = ?",
      [cfg.database]
    );
    const tableCount = Number((tblRows as Record<string, unknown>[])[0]?.table_count ?? 0);

    return {
      driver: "mysql",
      connected: true,
      host: `${cfg.host}:${cfg.port}`,
      database: info?.db_name || cfg.database,
      version: info?.version || "unknown",
      tables: tableCount,
      phpMyAdminUrl: "http://localhost/phpmyadmin",
    };
  } catch (err) {
    return {
      driver: "mysql",
      connected: false,
      host: `${cfg.host}:${cfg.port}`,
      database: cfg.database,
      error: err instanceof Error ? err.message : "Unable to connect to MySQL",
      hint: "Open XAMPP Control Panel and make sure Apache & MySQL are Started (green).",
    };
  }
}
