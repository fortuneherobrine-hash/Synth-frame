const express = require("express");
const fs = require("fs");
const fsp = fs.promises;
const path = require("path");
const crypto = require("crypto");

const app = express();
app.use(express.json());

const DB_DIR = path.resolve(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

async function ensureDb() {
  await fsp.mkdir(DB_DIR, { recursive: true });
  try {
    await fsp.access(DB_FILE);
  } catch {
    await fsp.writeFile(DB_FILE, JSON.stringify({ items: [] }, null, 2), "utf8");
  }
}

async function readDb() {
  await ensureDb();
  const raw = await fsp.readFile(DB_FILE, "utf8");
  return JSON.parse(raw || "{}");
}

async function writeDb(obj) {
  await fsp.writeFile(DB_FILE, JSON.stringify(obj, null, 2), "utf8");
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/items", async (req, res) => {
  const db = await readDb();
  res.json(db.items || []);
});

app.post("/api/items", async (req, res) => {
  const payload = req.body || {};
  if (!payload.title) return res.status(400).json({ error: "title required" });

  const db = await readDb();
  const item = {
    id: crypto.randomUUID(),
    title: payload.title,
    description: payload.description || "",
    createdAt: new Date().toISOString()
  };
  db.items.push(item);
  await writeDb(db);
  res.status(201).json(item);
});

module.exports = app;