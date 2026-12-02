import { create } from 'zustand'

export type Msg = { id: string; writer: string; from: string; text: string; ts: number }
export type Status = 'connecting' | 'online' | 'offline'

type State = {
  messages: Msg[]
  seen: Record<string, true>
  invite: string
  name: string
  peers: number
  status: Status
  receive: (ms: Msg[]) => void
  init: (p: { invite: string; name: string; peers: number }) => void
  setPeers: (n: number) => void
  setStatus: (s: Status) => void
}

const order = (a: Msg, b: Msg) => a.ts - b.ts || (a.id < b.id ? -1 : 1)

/** Merge incoming messages: drop duplicates, keep timestamp order. */
export function merge(messages: Msg[], seen: Record<string, true>, incoming: Msg[]) {
  const fresh: Msg[] = []
  const nextSeen = { ...seen }
  for (const m of incoming) {
    const k = m.writer + m.id
    if (nextSeen[k]) continue
    nextSeen[k] = true
    fresh.push(m)
  }
  if (!fresh.length) return { messages, seen }
  fresh.sort(order)
  const last = messages[messages.length - 1]
  const merged = !last || order(last, fresh[0]) <= 0 ? [...messages, ...fresh] : [...messages, ...fresh].sort(order)
  return { messages: merged, seen: nextSeen }
}

export const useRoom = create<State>((set) => ({
  messages: [], seen: {}, invite: '', name: '', peers: 0, status: 'connecting',
  receive: (ms) => set((s) => merge(s.messages, s.seen, ms)),
  init: (p) => set({ ...p, status: 'online' }),
  setPeers: (peers) => set({ peers }),
  setStatus: (status) => set({ status })
}))
