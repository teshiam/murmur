#!/usr/bin/env node
// Terminal client: node src/core/cli.js [invite] [--name Ada]
import readline from 'node:readline'
import path from 'node:path'
import { Room } from './room.js'

const args = process.argv.slice(2)
const ni = args.indexOf('--name')
const name = ni >= 0 ? args.splice(ni, 2)[1] : 'anon'
const room = new Room({ invite: args[0], name, storage: path.join('.murmur', args[0] || 'new-' + Date.now()) })
await room.ready()
console.log(`Invite: ${room.invite}\nShare it; others run: npm run cli -- ${room.invite} --name <you>\n`)
const seen = new Set()
room.on('message', (m) => {
  const k = m.writer + m.id
  if (seen.has(k)) return
  seen.add(k)
  console.log(`[${new Date(m.ts).toLocaleTimeString()}] ${m.from}: ${m.text}`)
})
room.on('peers', (n) => console.log(`(${n} peer connection${n === 1 ? '' : 's'})`))
readline.createInterface({ input: process.stdin }).on('line', (l) => l.trim() && room.send(l.trim()))
process.on('SIGINT', async () => { await room.close(); process.exit(0) })
