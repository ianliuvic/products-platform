import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import express from "express";
import pg from "pg";

const { Pool } = pg;
const port = Number(process.env.PORT || 3000);
const storageDir = process.env.STORAGE_DIR || "/app/storage";
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const pool = new Pool({ connectionString: databaseUrl, max: 10 });
const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "10mb" }));

async function initialize() {
  await fs.mkdir(path.join(storageDir, "uploads"), { recursive: true });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      style_no TEXT,
      data JSONB NOT NULL DEFAULT '{}'::jsonb,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS products_style_no_idx ON products (style_no);
  `);
}

async function checkStorage() {
  const probe = path.join(storageDir, `.health-${crypto.randomUUID()}`);
  await fs.writeFile(probe, "ok", "utf8");
  await fs.unlink(probe);
}

app.get("/", (_req, res) => {
  res.json({
    service: "products-platform",
    status: "ready",
    message: "Product platform scaffold is running; catalog content is currently empty.",
  });
});

app.get("/api/health", async (_req, res) => {
  try {
    await Promise.all([pool.query("SELECT 1"), checkStorage()]);
    res.json({ ok: true, database: "connected", storage: "writable" });
  } catch (error) {
    res.status(503).json({ ok: false, error: error.message });
  }
});

app.get("/api/products", async (_req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT id, style_no AS \"styleNo\", data, active, created_at AS \"createdAt\", updated_at AS \"updatedAt\" FROM products WHERE active = TRUE ORDER BY created_at DESC"
    );
    res.json({ total: result.rowCount, items: result.rows });
  } catch (error) {
    next(error);
  }
});

app.get("/api/products/:id", async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT id, style_no AS \"styleNo\", data, active, created_at AS \"createdAt\", updated_at AS \"updatedAt\" FROM products WHERE id = $1",
      [req.params.id]
    );
    if (!result.rowCount) return res.status(404).json({ error: "Product not found" });
    res.json({ product: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Internal server error" });
});

await initialize();
const server = app.listen(port, "0.0.0.0", () => {
  console.log(`products-platform listening on ${port}`);
});

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);