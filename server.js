const express = require('express')
const http = require('http')
const WebSocket = require('ws')
const path = require('path')
const { getAllData, setAllData, getProductByBarcode } = require('./db')

const app = express()

const server = http.createServer(app)
const wss = new WebSocket.Server({ noServer: true, path: '/ws' })

server.on('upgrade', (req, socket, head) => {
  if (req.url === '/ws') wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req))
  else socket.destroy()
})

app.use(express.json({ limit: '10mb' }))

// HTML fayllar keshlanmasin
app.use((req, res, next) => {
  if (req.path.endsWith('.html') || req.path === '/' || req.path === '/skaner') {
    res.set('Cache-Control', 'no-store')
  }
  next()
})
app.get('/kirim', (req, res) => {
  res.set('Cache-Control', 'no-store')
  res.sendFile(path.join(__dirname, 'public', 'kirim.html'))
})

app.get('/skaner', (req, res) => {
  res.set('Cache-Control', 'no-store')
  res.sendFile(path.join(__dirname, 'public', 'skaner.html'))
})

app.use(express.static(path.join(__dirname, 'public')))

const clients = new Set()
let clientIdCounter = 0

// Umumiy savat holati — barcha ulangan qurilmalarga umumiy
let currentCart = { items: [], discount: 0, paymentType: 'naqd' }
let currentKirim = []

wss.on('connection', (ws) => {
  ws._id = ++clientIdCounter
  clients.add(ws)
  console.log(`[WS] Ulandi #${ws._id} | Jami: ${clients.size}`)

  // Yangi ulangan qurilmaga hozirgi holatlarni yuborish
  ws.send(JSON.stringify({ type: 'cart_update', cart: currentCart }))
  ws.send(JSON.stringify({ type: 'kirim_update', items: currentKirim }))
  // Mahsulot/sotuv kabi to'liq ma'lumotni serverdan qayta yuklatish (eski keshni qayta saqlab qo'yishning oldini olish)
  ws.send(JSON.stringify({ type: 'data_update' }))

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw)

      if (msg.type === 'scan' || msg.type === 'add_by_id') {
        let sent = 0
        for (const c of clients) {
          if (c !== ws && c.readyState === WebSocket.OPEN) {
            c.send(JSON.stringify(msg))
            sent++
          }
        }
        console.log(`[WS] ${msg.type} broadcast → ${sent} qurilma`)
      }

      if (msg.type === 'cart_update') {
        currentCart = msg.cart
        const sent = broadcast({ type: 'cart_update', cart: currentCart }, ws)
        console.log(`[WS] cart_update | ${currentCart.items.length} ta mahsulot | broadcast → ${sent} qurilma`)
      }

      if (msg.type === 'kirim_scan') {
        const sent = broadcast(msg, ws)
        console.log(`[WS] kirim_scan ${msg.barcode} → ${sent} qurilma`)
      }

      if (msg.type === 'kirim_update') {
        currentKirim = msg.items || []
        const sent = broadcast({ type: 'kirim_update', items: currentKirim }, ws)
        console.log(`[WS] kirim_update | ${currentKirim.length} ta tovar | broadcast → ${sent} qurilma`)
      }
    } catch (e) {
      console.error('[WS] message xato:', e.message)
    }
  })

  ws.on('close', () => {
    clients.delete(ws)
    console.log(`[WS] Uzildi #${ws._id} | Qoldi: ${clients.size}`)
  })
  ws.on('error', (e) => {
    console.error(`[WS] Xato #${ws._id}:`, e.message)
    clients.delete(ws)
  })
})

function broadcast(msg, skipWs = null) {
  let sent = 0
  for (const c of clients) {
    if (c !== skipWs && c.readyState === WebSocket.OPEN) {
      c.send(JSON.stringify(msg))
      sent++
    }
  }
  return sent
}

app.get('/api/health', (req, res) => res.json({ status: 'ok', clients: clients.size }))

app.get('/api/data', (req, res) => {
  res.json(getAllData())
})

app.post('/api/data', (req, res) => {
  try {
    const body = req.body
    if (!body || typeof body !== 'object') {
      return res.status(400).json({ ok: false, error: 'Invalid body' })
    }
    setAllData(body)
    const sent = broadcast({ type: 'data_update' })
    console.log(`[POST] /api/data saqlandi | WS broadcast → ${sent} qurilma`)
    res.json({ ok: true })
  } catch (e) {
    console.error('[POST] /api/data xato:', e.message)
    res.status(500).json({ ok: false, error: e.message })
  }
})

app.get('/api/barcode/:code', (req, res) => {
  const product = getProductByBarcode(req.params.code)
  if (product) res.json({ found: true, product })
  else res.json({ found: false })
})

server.listen(3000, '0.0.0.0', () => {
  console.log('HTTP : http://localhost:3000')
})
