// Real Hyperswarm over a local DHT testnet. Run with: npm run test:dht
// (Needs working UDP on loopback; some sandboxes/containers block this.)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import createTestnet from 'hyperdht/testnet.js'
import { Room } from '../src/core/room.js'

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'murmur-'))

test('peers find each other over a real DHT', async (t) => {
  const testnet = await createTestnet(3)
  t.after(() => testnet.destroy())
  const a = await new Room({ storage: tmp(), name: 'ada', bootstrap: testnet.bootstrap }).ready()
  const b = await new Room({ storage: tmp(), name: 'bo', invite: a.invite, bootstrap: testnet.bootstrap }).ready()
  const got = []; b.on('message', (m) => got.push(m.text))
  await a.send('over the dht')
  const end = Date.now() + 30000
  while (!got.includes('over the dht') && Date.now() < end) await new Promise((r) => setTimeout(r, 100))
  assert.ok(got.includes('over the dht'))
  await a.close(); await b.close()
})
