import Corestore from 'corestore'
import Hyperswarm from 'hyperswarm'
import Protomux from 'protomux'
import c from 'compact-encoding'
import b4a from 'b4a'
import crypto from 'node:crypto'
import { EventEmitter } from 'node:events'

const PROTOCOL = 'murmur/writer/1'

/**
 * A Room is one chat. Every peer owns one append-only Hypercore ("writer").
 * Peers find each other on a Hyperswarm topic derived from the invite,
 * swap writer keys over a Protomux channel, and replicate each other's cores.
 * The conversation is the merge of all writer logs, ordered by timestamp.
 *
 * Events: 'message' ({id, writer, from, text, ts}), 'peers' (count)
 */
export class Room extends EventEmitter {
  constructor ({ storage, invite, name = 'anon', bootstrap, swarm } = {}) {
    super()
    this.storage = storage
    this.name = name
    this.invite = invite || crypto.randomBytes(32).toString('hex')
    this.bootstrap = bootstrap
    this._swarm = swarm // injectable for tests
    this.writers = new Set()
    this.connections = 0
    this.closed = false
  }

  async ready () {
    this.store = new Corestore(this.storage)
    await this.store.ready()
    this.log = this.store.get({ name: 'log', valueEncoding: 'json' })
    this.known = this.store.get({ name: 'known-writers', valueEncoding: 'json' })
    await Promise.all([this.log.ready(), this.known.ready()])
    this.writerKey = b4a.toString(this.log.key, 'hex')

    this._follow(this.log, this.writerKey)
    this.writers.add(this.writerKey)

    // Offline-first: remember writers from earlier sessions so history keeps syncing.
    for (let i = 0; i < this.known.length; i++) await this._addWriter(await this.known.get(i), false)

    this.swarm = this._swarm || new Hyperswarm({ bootstrap: this.bootstrap })
    this.swarm.on('connection', (conn) => this._onConnection(conn))
    const discovery = this.swarm.join(b4a.from(this.invite, 'hex'), { server: true, client: true })
    await discovery.flushed() // announced, so later joiners can find us
    return this
  }

  _onConnection (conn) {
    this.store.replicate(conn)
    const channel = Protomux.from(conn).createChannel({ protocol: PROTOCOL })
    const msg = channel.addMessage({
      encoding: c.string,
      onmessage: (key) => this._addWriter(key, true).catch(() => {})
    })
    channel.open()
    msg.send(this.writerKey)
    this.connections++
    this.emit('peers', this.connections)
    conn.on('error', () => {})
    conn.on('close', () => { this.connections--; this.emit('peers', this.connections) })
  }

  async _addWriter (key, persist) {
    if (this.closed || this.writers.has(key) || !/^[0-9a-f]{64}$/.test(key)) return
    this.writers.add(key)
    const core = this.store.get({ key: b4a.from(key, 'hex'), valueEncoding: 'json' })
    await core.ready()
    if (persist) await this.known.append(key)
    this._follow(core, key)
  }

  _follow (core, writer) {
    ;(async () => {
      for await (const m of core.createReadStream({ live: true })) {
        this.emit('message', { ...m, writer })
      }
    })().catch(() => {})
  }

  async send (text) {
    const m = { id: crypto.randomUUID(), from: this.name, text, ts: Date.now() }
    await this.log.append(m)
    return m
  }

  async close () {
    this.closed = true
    await this.swarm?.destroy()
    await this.store?.close()
  }
}
