import { useRoom, type Msg } from './store'

/** The only thing the UI knows about the P2P layer. Swap for Pear.worker IPC in a Pear build. */
export interface Bridge { send(text: string): void }

export function connect(url: string = import.meta.env.VITE_WS ?? 'ws://localhost:8787'): Bridge {
  let ws: WebSocket
  const open = () => {
    ws = new WebSocket(url)
    ws.onopen = () => useRoom.getState().setStatus('online')
    ws.onclose = () => { useRoom.getState().setStatus('offline'); setTimeout(open, 2000) }
    ws.onmessage = (e) => {
      const d = JSON.parse(e.data)
      const s = useRoom.getState()
      if (d.type === 'init') s.init(d)
      else if (d.type === 'peers') s.setPeers(d.n)
      else if (d.type === 'message') s.receive([d.m as Msg])
      else if (d.type === 'batch') s.receive(d.ms as Msg[])
    }
  }
  open()
  return { send: (text) => ws.readyState === 1 && ws.send(JSON.stringify({ type: 'send', text })) }
}

/** `?seed=100000` fills the list with fake messages to check scroll performance. */
export function seed(n: number) {
  const t0 = Date.now() - n * 1000
  const ms: Msg[] = Array.from({ length: n }, (_, i) => ({
    id: 's' + i, writer: 'seed', from: i % 3 ? 'Ada' : 'Bo', ts: t0 + i * 1000,
    text: `Seed message ${i + 1}` + (i % 7 === 0 ? ' with a longer line so rows are not all the same height.' : '')
  }))
  const t = performance.now()
  useRoom.getState().receive(ms)
  console.info(`seeded ${n} messages in ${(performance.now() - t).toFixed(0)}ms`)
}
