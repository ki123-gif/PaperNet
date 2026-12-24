import { test, expect } from 'vitest'
import {
  bits,
  compareMove,
  ids,
  init,
  pool,
  puzzle,
  recipients,
  reduce,
  shortest,
  solved,
  transition,
  type Puzzle,
} from '../src/engine'
import { accepted, blankTracking, track } from '../src/tracking'
import { cell, detect, inspectFrame } from '../src/vision'
test('all starting configs and independent Hamming distance oracle', () => {
  for (const [n, targets, expected] of [
    [3, [1, 2, 4], [6, 18, 0]],
    [5, [24], [2, 10, 20]],
  ] as const) {
    const counts = [0, 0, 0]
    for (const t of targets)
      for (const k of ids(2 ** n)) {
        const p: Puzzle = {
          kind: n === 5 ? 'team' : 'learn',
          source: 0,
          target: bits(n, t),
          start: bits(n, k),
          count: 2,
        }
        const path = shortest(p, p.start)!,
          d = (k ^ t).toString(2).replace(/0/g, '').length
        expect(path.length).toBe(Math.min(d, n - d))
        counts[path.length]++
        expect(
          solved(
            p,
            path.reduce((c, a) => transition(p, c, a)!, p.start),
          ),
        ).toBe(true)
        for (const i of ids(n))
          expect(recipients(p.start, i)).toEqual(
            ids(n).filter((j) => j !== i && ((k >> j) & 1) === ((k >> i) & 1)),
          )
      }
    expect(counts).toEqual(expected)
  }
})
test('seeds cover the entire unsolved deck without duplicates', () => {
  expect(pool('learn')).toHaveLength(18)
  for (const [k, size] of [
    ['learn', 18],
    ['team', 20],
  ] as const) {
    const deck = ids(size).map((n) => puzzle(k, n, 22))
    expect(new Set(deck.map((c) => c.target.join('') + c.start.join(''))).size).toBe(size)
    expect(deck[0]).toEqual(puzzle(k, size, 22))
  }
})
test('temporary VLAN required during swap, unreachable if removed', () => {
  const p = puzzle('swap')
  expect(transition(p, p.start, { port: 0, to: 1 })).toBeNull()
  expect(shortest(p, p.start)).toHaveLength(3)
  expect(shortest({ ...p, count: 2 }, p.start)).toBeNull()
})
test('input locked while broadcasting and same group is not enough', () => {
  let g = init(puzzle('learn'))
  g = reduce(g, { type: 'predict', guess: [1] })
  const move = { type: 'move' as const, action: { port: 1, to: 0 } }
  expect(reduce(g, move)).toBe(g)
  g = reduce(reduce(g, { type: 'skip' }), { type: 'edit' })
  g = reduce(g, move)
  expect(reduce(g, move).moves).toBe(1)
  expect(reduce(g, { type: 'verify' }).phase).toBe('edit')
  g = reduce(g, { type: 'move', action: { port: 2, to: 1 } })
  g = reduce(g, { type: 'verify' })
  expect(g.phase).toBe('passed')
  expect(g.moves).toBe(2)
})
test('camera: only stable, distinct, separated cards qualify', () => {
  const hits = [0.2, 0.8, 0.3].map((x) => ({ x, y: 0.3, angle: 0, side: 60, errors: 0 }))
  let t = track(blankTracking(), hits)
  expect(accepted(t)).toBe(false)
  t = track(track(t, hits), hits)
  expect(accepted(t)).toBe(true)
  expect(accepted(track(t, [hits[0], null, hits[2]]))).toBe(false)
  expect(accepted(track(t, [{ ...hits[0], x: 0.5 }, hits[1], hits[2]]))).toBe(false)
})
test('duplicate printed markers and blank frames must be rejected', () => {
  const data = new Uint8ClampedArray(300 * 140 * 4).fill(255)
  const frame = { width: 300, height: 140, data }
  expect(detect(frame).every((h) => !h)).toBe(true)
  for (const dx of [20, 170]) {
    for (let y = 0; y < 90; y++)
      for (let x = 0; x < 90; x++) {
        if (cell(0, Math.floor(x / 15), Math.floor(y / 15))) continue
        const offset = 4 * ((y + 20) * 300 + x + dx)
        data.fill(0, offset, offset + 3)
      }
    expect(!!detect(frame)[0]).toBe(dx === 20)
    expect(inspectFrame(frame).duplicates).toEqual(dx === 20 ? [] : [0])
  }
})

test('a lost outline is visual only and must expire even under repeated misses', () => {
  const hits = [0.2, 0.8, 0.3].map(x => ({ x, y: 0.5, angle: 0, side: 60, errors: 0 }))
  let t = blankTracking()
  for (let i = 0; i < 3; i++) t = track(t, hits, i * 100)
  const missing = [null, hits[1], hits[2]]
  t = track(t, missing, 300)
  expect(t[0].outline?.x).toBeCloseTo(0.2)
  expect(t[0].hit).toBeNull()
  expect(accepted(t)).toBe(false)
  t = track(t, missing, 949)
  expect(t[0].outline).toBeDefined()
  t = track(t, missing, 950)
  expect(t[0].outline).toBeUndefined()
  t = track(track(t, hits), hits)
  expect(accepted(t)).toBe(false)
  expect(accepted(track(t, hits))).toBe(true)
})

test('explaining the first solution keeps B and C isolated and changes the other two pairs', () => {
  const before = [0, 1, 0], after = [1, 1, 0]
  expect(compareMove(before, after, 0)).toEqual({
    port: 0, from: 0, to: 1, beforeRecipients: [2], afterRecipients: [1],
    links: [
      { a: 0, b: 1, linked: true, changed: true },
      { a: 0, b: 2, linked: false, changed: true },
      { a: 1, b: 2, linked: false, changed: false },
    ],
  })
})

test('every legal move changes only pairs involving that port, including other senders', () => {
  for (const n of [3, 5]) {
    for (const state of ids(1 << n)) {
      const before = bits(n, state)
      for (const i of ids(n)) {
        const after = bits(n, state ^ (1 << i))
        for (const source of ids(n)) {
          const diff = compareMove(before, after, source)
          expect(diff.links.filter(l => l.changed)).toHaveLength(n - 1)
          expect(diff.links.every(l => l.changed === (l.a === i || l.b === i))).toBe(true)
          expect(diff.afterRecipients).toEqual(ids(n).filter(k => k !== source && after[k] === after[source]))
        }
      }
    }
  }
})

test('invalid deck mode or seed falls back to the default lesson or sequence', () => {
  expect(puzzle('unknown' as 'learn', 4, 1)).toEqual(puzzle('learn'))
  expect(puzzle('team', 7, -1)).toEqual(puzzle('team', 7))
  expect(puzzle('learn', NaN, Infinity)).toEqual(puzzle('learn'))
})
