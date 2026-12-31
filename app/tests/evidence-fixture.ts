import { advance, begin, cycleReport, report, soakReport, type Sample } from '../src/field'

// Synthetic records for verifying the importer. No examples ship with the field page.
export function evidenceFixture() {
  const start: Sample = {
    time: 0, frames: 0, samples: 3, complete: 3, size: '640 × 360', moves: 0, side: 0,
    ready: true, fresh: true, missingC: false,
  }
  const at = (seconds: number) => ({
    ...start, time: seconds * 1000, frames: seconds * 60, samples: 3 + seconds * 10, complete: 3 + seconds * 10,
  })
  let actions = advance(begin(start)!, at(30), 'tick')
  for (let i = 1; i <= 10; i++)
    actions = advance(actions, { ...at(30 + i), moves: i, side: i % 2 }, 'record')
  for (let i = 0; i < 3; i++) {
    actions = advance(actions, { ...at(41 + i * 2), moves: 10, missingC: true, ready: false }, 'tick')
    const ready = { ...at(42 + i * 2), moves: 10 }
    actions = advance(advance(actions, ready, 'tick'), ready, 'record')
  }
  let soak = begin(start, 'soak')!
  for (let i = 1; i <= 10; i++)
    soak = advance(soak, { ...at(i * 60), moves: i >= 8 ? 1 : 0 }, 'tick')
  const cycles = cycleReport(Array.from({ length: 5 }, () => ({
    seconds: 2.1, samples: 12, size: start.size, aligned: true, tracks: 1, ended: 1, detached: true,
  })), false)
  return { actions: report(actions), soak: soakReport(soak), cycles, start, at }
}
