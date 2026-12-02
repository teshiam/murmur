import { describe, expect, it } from 'vitest'
import { merge, type Msg } from './store'

const m = (id: string, ts: number, writer = 'w1'): Msg => ({ id, writer, from: 'x', text: id, ts })

describe('merge', () => {
  it('drops duplicates', () => {
    const a = merge([], {}, [m('1', 1)])
    const b = merge(a.messages, a.seen, [m('1', 1), m('2', 2)])
    expect(b.messages.map((x) => x.id)).toEqual(['1', '2'])
  })
  it('keeps timestamp order when a peer syncs older history', () => {
    const a = merge([], {}, [m('late', 10)])
    const b = merge(a.messages, a.seen, [m('early', 5, 'w2')])
    expect(b.messages.map((x) => x.id)).toEqual(['early', 'late'])
  })
  it('treats same id from different writers as distinct', () => {
    const a = merge([], {}, [m('1', 1, 'w1'), m('1', 2, 'w2')])
    expect(a.messages).toHaveLength(2)
  })
})
