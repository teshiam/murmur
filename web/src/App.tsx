import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useRoom } from './store'
import type { Bridge } from './bridge'

const time = (ts: number) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

export function App({ bridge }: { bridge: Bridge }) {
  const { messages, invite, name, peers, status } = useRoom()
  const [draft, setDraft] = useState('')
  const [copied, setCopied] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const stick = useRef(true)

  const v = useVirtualizer({
    count: messages.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => 52,
    overscan: 12
  })

  useLayoutEffect(() => {
    if (stick.current && messages.length) v.scrollToIndex(messages.length - 1, { align: 'end' })
  }, [messages.length, v])

  useEffect(() => {
    const el = scroller.current!
    const onScroll = () => { stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80 }
    el.addEventListener('scroll', onScroll)
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  const send = () => {
    const text = draft.trim()
    if (!text) return
    bridge.send(text); setDraft(''); stick.current = true
  }
  const copy = async () => { await navigator.clipboard.writeText(invite); setCopied(true); setTimeout(() => setCopied(false), 1500) }

  return (
    <div className="app">
      <header>
        <h1>Murmur</h1>
        <div className="meta">
          <span className={`dot ${status}`} aria-hidden />
          <span>{status === 'online' ? (peers ? `${peers} connected` : 'Waiting for peers') : status === 'offline' ? 'App backend not reachable' : 'Starting'}</span>
          {invite && <button onClick={copy}>{copied ? 'Copied' : 'Copy invite'}</button>}
        </div>
      </header>

      <div className="list" ref={scroller}>
        {!messages.length && (
          <p className="empty">No messages yet. Copy the invite, send it to a friend, and start talking. Nothing passes through a server.</p>
        )}
        <div style={{ height: v.getTotalSize(), position: 'relative' }}>
          {v.getVirtualItems().map((row) => {
            const m = messages[row.index]
            const mine = m.from === name
            return (
              <div key={row.key} data-index={row.index} ref={v.measureElement} className={`row ${mine ? 'mine' : ''}`}
                style={{ transform: `translateY(${row.start}px)` }}>
                <div className="bubble">
                  <span className="who">{mine ? 'You' : m.from}<time>{time(m.ts)}</time></span>
                  <p>{m.text}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send() }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a message" aria-label="Message" maxLength={4000} />
        <button type="submit" disabled={!draft.trim()}>Send</button>
      </form>
    </div>
  )
}
