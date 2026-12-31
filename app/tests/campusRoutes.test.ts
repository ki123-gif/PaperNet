import { expect, test } from 'vitest'
import { init, puzzle, reduce, shortest, type Action } from '../src/engine'
import { campusRoutes } from '../src/review'

const server = { port: 1, to: 0 }
const student = { port: 3, to: 1 }
function finish(actions: Action[]) {
  const game = reduce(init(puzzle('campus')), { type: 'sender', port: 4 })
  const final = actions.reduce((g, action) => reduce(g, { type: 'move', action }), game)
  return reduce(final, { type: 'verify' })
}

test('campus comparisons trace B for each intermediate network and distinguish the learner’s moves', () => {
  const game = finish([server, student])
  const snapshot = JSON.stringify(game)
  const routes = campusRoutes(game)!
  expect(routes).toEqual([
    { first: server, second: student, receivers: [[4], [0, 3], [0]], matches: true },
    { first: student, second: server, receivers: [[4], [4], [0]], matches: false },
  ])
  expect(JSON.stringify(game)).toBe(snapshot)
  expect(campusRoutes(finish([student, server]))!.map(r => r.matches)).toEqual([false, true])
  const long = finish([{ port: 1, to: 1 }, server, student])
  expect(long.moves).toBe(3)
  expect(campusRoutes(long)!.map(r => r.matches)).toEqual([false, false])
})

test('the grade-server example stays hidden before success and for other cases', () => {
  expect(campusRoutes(init(puzzle('campus')))).toBeNull()
  for (const p of [puzzle('campus', 1), puzzle('campus', 2), puzzle('team'), puzzle('swap')]) {
    const game = shortest(p, p.start)!.reduce((g, action) => reduce(g, { type: 'move', action }), init(p))
    const final = reduce(game, { type: 'verify' })
    expect(final.phase).toBe('passed')
    expect(campusRoutes(final)).toBeNull()
  }
})
