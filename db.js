const Database = require('better-sqlite3')
const fs = require('fs')
const path = require('path')

const DB_FILE = path.join(__dirname, 'shop.db')
const DATA_JSON = path.join(__dirname, 'data.json')

const db = new Database(DB_FILE)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    brand TEXT,
    type TEXT,
    volume INTEGER,
    barcode TEXT,
    costPrice INTEGER DEFAULT 0,
    sellPrice INTEGER DEFAULT 0,
    stock INTEGER DEFAULT 0,
    minStock INTEGER DEFAULT 0,
    createdAt INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS sales (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    createdAt INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS stockins (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    createdAt INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    createdAt INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    createdAt INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    createdAt INTEGER DEFAULT 0
  );
`)

function migrateFromJson() {
  if (!fs.existsSync(DATA_JSON)) return
  const count = db.prepare('SELECT COUNT(*) as c FROM products').get()
  if (count.c > 0) return

  try {
    const raw = JSON.parse(fs.readFileSync(DATA_JSON, 'utf8'))

    const insertProduct = db.prepare(`
      INSERT OR IGNORE INTO products (id,name,brand,type,volume,barcode,costPrice,sellPrice,stock,minStock,createdAt)
      VALUES (@id,@name,@brand,@type,@volume,@barcode,@costPrice,@sellPrice,@stock,@minStock,@createdAt)
    `)

    const migrate = db.transaction(() => {
      for (const p of (raw.products || [])) {
        insertProduct.run({ barcode: '', ...p })
      }
      for (const tbl of ['sales','stockins','expenses','customers','payments']) {
        const stmt = db.prepare(`INSERT OR IGNORE INTO ${tbl} (id,data,createdAt) VALUES (?,?,?)`)
        for (const row of (raw[tbl] || [])) {
          stmt.run(row.id || String(Date.now()), JSON.stringify(row), row.createdAt || Date.now())
        }
      }
    })
    migrate()
    console.log('data.json dan SQLite ga ko\'chirildi')
  } catch(e) {
    console.error('Migration xato:', e.message)
  }
}

migrateFromJson()

function getAllData() {
  const products = db.prepare('SELECT * FROM products ORDER BY createdAt DESC').all()
  const sales = db.prepare('SELECT data FROM sales ORDER BY createdAt DESC').all().map(r => JSON.parse(r.data))
  const stockins = db.prepare('SELECT data FROM stockins ORDER BY createdAt DESC').all().map(r => JSON.parse(r.data))
  const expenses = db.prepare('SELECT data FROM expenses ORDER BY createdAt DESC').all().map(r => JSON.parse(r.data))
  const customers = db.prepare('SELECT data FROM customers ORDER BY createdAt DESC').all().map(r => JSON.parse(r.data))
  const payments = db.prepare('SELECT data FROM payments ORDER BY createdAt DESC').all().map(r => JSON.parse(r.data))
  return { products, sales, stockins, expenses, customers, payments }
}

function setAllData(data) {
  const tx = db.transaction(() => {
    if (data.products) {
      db.prepare('DELETE FROM products').run()
      const ins = db.prepare(`
        INSERT INTO products (id,name,brand,type,volume,barcode,costPrice,sellPrice,stock,minStock,createdAt)
        VALUES (@id,@name,@brand,@type,@volume,@barcode,@costPrice,@sellPrice,@stock,@minStock,@createdAt)
      `)
      for (const p of data.products) ins.run({ barcode: '', ...p })
    }
    for (const tbl of ['sales','stockins','expenses','customers','payments']) {
      if (!data[tbl]) continue
      db.prepare(`DELETE FROM ${tbl}`).run()
      const ins = db.prepare(`INSERT INTO ${tbl} (id,data,createdAt) VALUES (?,?,?)`)
      for (const row of data[tbl]) {
        ins.run(row.id || String(Date.now()), JSON.stringify(row), row.createdAt || Date.now())
      }
    }
  })
  tx()
}

function getProductByBarcode(barcode) {
  return db.prepare('SELECT * FROM products WHERE barcode = ?').get(barcode)
}

module.exports = { db, getAllData, setAllData, getProductByBarcode }
