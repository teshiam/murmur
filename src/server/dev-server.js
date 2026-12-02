// Bridges a Room to the React UI over a local WebSocket (ws://localhost:8787).
// In a Pear build, replace this with Pear.worker IPC; the UI only sees the Bridge interface.
import { WebSocketServer } from 'ws'
import path from 'node:path'
import { Room } from '../core/room.js'

const args = process.argv.slice(2)
const ni = args.indexOf('--name')
const name = ni >= 0 ? args.splice(ni, 2)[1] : 'anon'
const port = Number(process.env.PORT || 8787)
const room = new Room({ invite: args[0], name, storage: path.join('.murmur', args[0] || 'room-' + name) })
await room.ready()
console.log(`Invite: ${room.invite}\nWebSocket: ws://localhost:${port}`)

const wss = new WebSocketServer({ port, host: '127.0.0.1' })
const broadcast = (o) => wss.clients.forEach((ws) => ws.readyState === 1 && ws.send(JSON.stringify(o)))
const history = []
room.on('message', (m) => { history.push(m); broadcast({ type: 'message', m }) })
room.on('peers', (n) => broadcast({ type: 'peers', n }))
wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'init', invite: room.invite, name, peers: room.connections }))
  ws.on('message', (d) => {
    try { const o = JSON.parse(String(d)); if (o.type === 'send' && o.text) room.send(String(o.text).slice(0, 4000)) } catch {}
  })
  ws.send(JSON.stringify({ type: 'batch', ms: history }))
})
process.on('SIGINT', async () => { await room.close(); process.exit(0) })
