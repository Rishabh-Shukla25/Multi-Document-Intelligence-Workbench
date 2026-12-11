import { readFile } from "node:fs/promises";
import path from "node:path";
import { pool } from "./db.js";

const sql = await readFile(
  path.join(process.cwd(), "db", "schema.sql"),
  "utf8",
);

try {
  await pool.query(sql);
  const { rows } = await pool.query(
    `SELECT table_schema, table_name FROM information_schema.tables
     WHERE table_name IN ('documents','analyses') ORDER BY table_name`,
  );
  console.log("Migration complete. Tables:", rows);
} catch (err) {
  console.error("Migration failed:", err);
  process.exitCode = 1;
} finally {
  await pool.end();
}
