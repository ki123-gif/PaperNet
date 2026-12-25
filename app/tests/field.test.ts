import { expect, test } from 'vitest'
import { advance, begin, canMiss, canRecord, report, type Run, type Sample } from '../src/field'

const s: Sample = {
  time: 100, frames: 0, samples: 10, complete: 10, size: '640 × 360', moves: 4, side: 0,
  ready: true, fresh: true, missingC: false,
}
const still = { ...s, time: 30100, frames: 1800, samples: 310, complete: 310 }
const start = begin(s)!
const cross = advance(start, still, 'tick')
test('only a fresh aligned home layout starts a timed run', () => {
  for (const invalid of [{ fresh: false }, { ready: false }, { side: 1 }, { size: '' }])
    expect(begin({ ...s, ...invalid })).toBeNull()
  expect(advance(start, { ...still, time: 30099 }, 'tick')).toBe(start)
  expect(cross.baseline).toEqual({
    seconds: 30, samples: 300, allThree: 300, moves: 0, refreshFps: 60, detectionHz: 10,
  })
})
test('blank video, extra moves, interruptions and rotation require a retest', () => {
  for (const invalid of [
    { samples: 10, complete: 10 }, { complete: 10 }, { moves: 5 }, { ready: false },
    { fresh: false }, { size: '360 × 640' },
  ]) {
    const end = advance(start, { ...still, ...invalid }, 'tick')
    expect(end.stage).toBe('finished')
    expect(report(end).meetsCounts).toBe(false)
    expect(advance(end, still, 'tick')).toBe(end)
  }
})
test('a brief gap is reported separately when the final layout is stable', () => {
  const run = advance(start, { ...still, complete: 309 }, 'tick')
  expect(run.stage).toBe('cross')
  expect(report(run).needsCoverageReview).toBe(true)
})
test('cannot double-confirm a crossing or count an early miss', () => {
  const next = { ...still, time: 31000, moves: 5, side: 1 }
  expect(canRecord(cross, next)).toBe(true)
  const one = advance(cross, next, 'record')
  expect(advance(one, next, 'record')).toBe(one)
  expect(canMiss(one, { ...next, time: 35999 })).toBe(false)
  expect(canMiss(one, { ...next, time: 36000 })).toBe(true)
})
function scenario(misses: number, extra = 0, falseMove = false): Run {
  let r = cross, frame = still
  for (let i = 0; i < 10; i++) {
    const miss = i < misses
    frame = { ...frame, time: frame.time + 6000, moves: frame.moves + (miss ? 0 : 1) + (i === 9 ? extra : 0),
      side: miss ? frame.side : 1 - frame.side }
    r = advance(r, frame, miss ? 'miss' : 'record')
  }
  expect(r.stage).toBe('cover')
  for (let i = 0; i < 3; i++) {
    expect(advance(r, frame, 'record')).toBe(r)
    r = advance(r, { ...frame, ready: false, missingC: true }, 'tick')
    expect(canRecord(r, frame)).toBe(false)
    if (i === 2 && falseMove) frame = { ...frame, moves: frame.moves + 2 }
    r = advance(r, frame, 'tick')
    r = advance(r, frame, 'record')
  }
  return r
}
test('nine clean crossings meet the target, extra changes and movement under cover do not', () => {
  expect(report(scenario(1))).toMatchObject({ meetsCounts: true, correct: 9, recovered: 3 })
  expect(report(scenario(2)).meetsCounts).toBe(false)
  expect(report(scenario(0, 2))).toMatchObject({ meetsCounts: false, correct: 9, extra: 2 })
  expect(report(scenario(0, 0, true))).toMatchObject({ meetsCounts: false, recovered: 2 })
})
