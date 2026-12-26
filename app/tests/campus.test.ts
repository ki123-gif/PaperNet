import { expect, test } from 'vitest'
import { ids, init, puzzle, reduce, shortest, solved, transition, recipients } from '../src/engine'

test('all 243 campus placements match the six legal assignments and independent edit distances', () => {
  const goals = ['00112','00221','11002','11220','22001','22110'].map(s => [...s].map(Number))
  const puzzle4 = puzzle('campus')
  let accepted = 0
  for (const n of ids(3 ** 5)) {
    const state = ids(5).map(i => Math.floor(n / 3 ** i) % 3)
    const distance = Math.min(...goals.map(goal => goal.filter((v,i) => state[i] !== v).length))
    expect(solved(puzzle4, state)).toBe(distance === 0)
    const moves = shortest(puzzle4, state)!
    expect(moves).toHaveLength(distance)
    const end = moves.reduce((c, move) => transition(puzzle4, c, move)!, state)
    expect(goals).toContainEqual(end)
    if (!distance) accepted++
  }
  expect(accepted).toBe(6)
})

test('campus probe never earns a move, changes history or alters the live frame', () => {
  let g = init(puzzle('campus'))
  expect(recipients(g.c, g.p.source)).toEqual([4])
  for (const port of [-1, 1.5, 5]) expect(reduce(g, { type: 'sender', port })).toBe(g)
  g = reduce(g, { type: 'sender', port: 4 })
  expect(recipients(g.c, g.p.source)).toEqual([1])
  g = reduce(g, { type: 'replay' })
  expect(reduce(g, { type: 'sender', port: 0 })).toBe(g)
  g = reduce(g, { type: 'skip' })
  expect(g).toMatchObject({ phase: 'edit', moves: 0, history: [], p: {source: 4} })
  const first = init(puzzle('learn'))
  expect(reduce(first, { type: 'sender', port: 2 })).toBe(first)
})
