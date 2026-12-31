import { test, expect } from 'vitest'
import { advance, begin, cycleReport, report, soakReport } from '../src/field'
import { readEvidence } from '../src/fieldEvidenceData'
import { evidenceFixture } from './evidence-fixture'

const { actions, soak, cycles, start, at } = evidenceFixture()
const run = (...values: unknown[]) => readEvidence(values.map(v => JSON.stringify(v)))

test('recompute all three reports and flag a moving minute even with clean coverage', () => {
  const data = run(cycles, soak, actions)
  expect(data.actions).toMatchObject({ correct: 10, extra: 0, missing: 0, recovered: 3, review: false })
  expect(data.cycles).toMatchObject({ completed: 5, review: false })
  expect(data.soak).toMatchObject({ status: 'complete', missing: 0, review: true })
  const b = { ...actions.baseline!, allThree: 299 }
  const result = run({ ...actions, baseline: b, total: { ...actions.total!, allThree: 459 }, needsCoverageReview: true })
  expect(result.actions).toMatchObject({ correct: 10, missing: 1, review: true })
})

test('partial and interrupted reports never acquire completed status', () => {
  const stopped = report(advance(begin(start)!, at(15), 'stop'))
  const first = advance(begin(start, 'soak')!, at(60), 'tick')
  const interrupted = soakReport(advance(first, { ...at(81), fresh: false }, 'tick'))
  const data = run(stopped, interrupted, cycleReport([], true))
  expect(data.actions).toMatchObject({ review: true, status: 'stopped', attempts: 0 })
  expect(data.soak).toMatchObject({ review: true, status: 'stream', total: { seconds: 81 } })
  expect(data.cycles).toMatchObject({ review: true, status: 'interrupted', completed: 0 })
})

test('reject duplicate, spoofed, partial or inconsistent totals without a partial batch', () => {
  expect(() => run(actions, actions)).toThrow('duplicate')
  for (const invalid of [
    null, {}, { ...actions, source: 'physical' }, { ...actions, correct: 11 }, { ...actions, finalMoves: 8 },
    { ...actions, baseline: undefined }, { ...actions, crossings: actions.crossings.slice(0, 9) },
    { ...actions, occlusions: actions.occlusions.map(o => ({ ...o, changes: 1 })) },
    { ...soak, minutes: [] }, { ...soak, size: 'operator name' }, { ...soak, status: 'stopped' },
    { ...soak, total: { ...soak.total!, seconds: 590 } }, { ...soak, total: { ...soak.total!, moves: 0 } },
    { ...cycles, completed: 4 }, { ...cycles, rounds: cycles.rounds.map(c => ({ ...c, ended: 0 })) },
  ]) expect(() => run(invalid)).toThrow()
  expect(() => run(actions, { ...cycles, completed: 1 })).toThrow()
  expect(() => readEvidence(['{'])).toThrow()
})
