import { test, expect } from 'vitest'
import { ids, init, puzzle, reduce } from '../src/engine'
import { previewCampusMove } from '../src/campusTrial'

test('trying both orders reveals a new student recipient only in the server-first plan', () => {
  const game = init(puzzle('campus'))
  const server = { port: 1, to: 0 }, student = { port: 3, to: 1 }
  const plan = previewCampusMove(game, server)!
  expect(plan.rows).toEqual([
    { port: 0, before: false, after: true, wanted: true },
    { port: 2, before: false, after: false, wanted: false },
    { port: 3, before: false, after: true, wanted: false },
    { port: 4, before: true, after: false, wanted: false },
  ])
  expect(plan.addedUnexpected).toEqual([3])
  expect(plan.alternative).toEqual(student)
  const alternate = previewCampusMove(game, plan.alternative!)!
  expect(alternate).toMatchObject({ addedUnexpected: [], stillUnexpected: [4], missing: [0], complete: false })
  expect(game).toEqual(init(puzzle('campus')))
  for (const [first, second] of [[server, student], [student, server]]) {
    const next = reduce(game, { type: 'move', action: first })
    expect(previewCampusMove(next, second)?.complete).toBe(true)
    expect(next.moves).toBe(1)
  }
})

test('invalid, same-VLAN, locked or non-campus previews have no result', () => {
  const g = init(puzzle('campus'))
  for (const move of [{port: 1, to: 2}, {port: 6, to: 1}, {port: 2, to: 3}]) {
    expect(previewCampusMove(g, move)).toBeNull()
  }
  for (const x of [init(puzzle('team')), reduce(g, { type: 'replay' }), { ...g, phase: 'passed' as const }])
    expect(previewCampusMove(x, { port: 1, to: 0 })).toBeNull()
})

test('every campus placement, sender and valid move matches direct VLAN membership', () => {
  const g = init(puzzle('campus'))
  let checked = 0
  for (const n of ids(3 ** 5)) {
    const c = ids(5).map(i => Math.floor(n / 3 ** i) % 3)
    for (const source of ids(5)) for (const port of ids(5)) for (const to of ids(3)) {
      if (c[port] === to) continue
      const p = { ...g.p, source }
      const trial = previewCampusMove({ ...g, p, c }, { port, to })!
      const next = c.map((v, i) => i === port ? to : v)
      const expected = ids(5).filter(i => i !== source).map(i => ({
        port: i, before: c[i] === c[source], after: next[i] === next[source],
        wanted: p.target[i] === p.target[source],
      }))
      expect(trial.rows).toEqual(expected)
      expect(trial.addedUnexpected).toEqual(expected.filter(x => x.after && !x.wanted && !x.before).map(x => x.port))
      if (trial.alternative) {
        expect(trial.alternative.port).not.toBe(port)
        expect(c[trial.alternative.port]).not.toBe(trial.alternative.to)
      }
      checked++
    }
  }
  expect(checked).toBe(12150)
})
