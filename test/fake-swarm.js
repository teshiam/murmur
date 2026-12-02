import SecretStream from '@hyperswarm/secret-stream'
import { Duplex } from 'streamx'
import { EventEmitter } from 'node:events'

/** In-process stand-in for Hyperswarm: same-topic swarms get a real encrypted stream pair. */
export class Hub {
  topics = new Map()
  swarm () {
    const hub = this
    return new class extends EventEmitter {
      conns = new Set()
      join (topic) {
        const k = topic.toString('hex')
        const peers = hub.topics.get(k) || (hub.topics.set(k, new Set()), hub.topics.get(k))
        for (const other of peers) {
          const a = new Duplex({ write (d, cb) { b.push(d); cb() } })
          const b = new Duplex({ write (d, cb) { a.push(d); cb() } })
          const sa = new SecretStream(true, a); const sb = new SecretStream(false, b)
          this.conns.add(sa); other.conns.add(sb)
          this.emit('connection', sa); other.emit('connection', sb)
        }
        peers.add(this)
        return { flushed: async () => {} }
      }
      async destroy () { for (const c of this.conns) c.destroy(); for (const s of hub.topics.values()) s.delete(this) }
    }()
  }
}
