import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Room } from '../src/core/room.js'
import { Hub } from './fake-swarm.js'

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'murmur-'))
const collect = (room) => { const got = []; room.on('message', (m) => got.push(m.text)); return got }
const until = async (fn, ms = 15000) => {
  const end = Date.now() + ms
  while (Date.now() < end) { if (fn()) return; await new Promise((r) => setTimeout(r, 50)) }
  throw new Error('timeout')
}

test('two peers sync messages, and catch up after being offline', async () => {
  const hub = new Hub()
  const dirA = tmp(); const dirB = tmp()
  const a = new Room({ storage: dirA, name: 'ada', swarm: hub.swarm() })
  const gotA = collect(a)
  await a.ready()
  let b = new Room({ storage: dirB, name: 'bo', invite: a.invite, swarm: hub.swarm() })
  let gotB = collect(b)
  await b.ready()

  await a.send('hello from ada')
  await b.send('hello from bo')
  await until(() => gotA.length >= 2 && gotB.length >= 2)
  assert.deepEqual([...gotA].sort(), ['hello from ada', 'hello from bo'])
  assert.deepEqual([...gotB].sort(), ['hello from ada', 'hello from bo'])

  // Bo goes offline; Ada keeps talking; Bo returns from disk and catches up.
  await b.close()
  await a.send('sent while bo was away')
  b = new Room({ storage: dirB, name: 'bo', invite: a.invite, swarm: hub.swarm() })
  gotB = collect(b)
  await b.ready()
  await until(() => gotB.includes('sent while bo was away'))
  assert.ok(gotB.includes('hello from bo'), 'own history is replayed from disk')

  await a.close(); await b.close()
})
