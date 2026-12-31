import { attempts, covers, cycleReport, cycleTarget, minuteMs, soakMinutes, stillMs,
  type Cycle, type FieldMode } from './field'

export const checks = ['actions', 'soak', 'cycles'] as const
const protocols = {
  actions: 'PaperNet-0.5.0-field-1', soak: 'PaperNet-0.5.0-soak-1', cycles: 'PaperNet-0.5.0-cycles-1',
}
type Dict = Record<string, unknown>

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('invalid')
}
function record(value: unknown): Dict {
  check(value && typeof value === 'object' && !Array.isArray(value))
  return value as Dict
}
function count(n: unknown) {
  check(typeof n === 'number' && Number.isSafeInteger(n) && n >= 0)
  return n
}
function numeric(n: unknown) {
  check(typeof n === 'number' && Number.isFinite(n) && n >= 0)
  return n
}
function resolution(value: unknown) {
  check(typeof value === 'string' && /^[1-9]\d{0,5} × [1-9]\d{0,5}$/.test(value))
  return value
}
function rows(value: unknown, max: number) {
  check(Array.isArray(value) && value.length <= max)
  return value.map(record)
}
function measurement(value: unknown) {
  const r = record(value)
  const seconds = numeric(r.seconds), samples = count(r.samples), allThree = count(r.allThree)
  check(allThree <= samples)
  numeric(r.refreshFps)
  numeric(r.detectionHz)
  return { seconds, samples, allThree, moves: count(r.moves) }
}
function reason(value: unknown) {
  switch (value) {
    case 'complete': case 'stopped': case 'stream': case 'size': case 'gap': case 'still':
      return value
    default: throw new Error('invalid')
  }
}
function actions(r: Dict) {
  const status = reason(r.status)
  const total = measurement(r.total)
  const baseline = r.baseline === undefined ? undefined : measurement(r.baseline)
  const crossings = rows(r.crossings, attempts), occlusions = rows(r.occlusions, covers)
  check(count(r.finalMoves) === count(r.initialMoves) + total.moves)
  check(status !== 'gap' && (status !== 'still' || baseline))
  check(!occlusions.length || crossings.length === attempts)
  if (baseline) {
    check(baseline.seconds >= stillMs / 1000 && baseline.seconds <= total.seconds &&
      baseline.samples <= total.samples && baseline.allThree <= total.allThree &&
      baseline.samples - baseline.allThree <= total.samples - total.allThree)
  }
  if (crossings.length || status === 'complete') {
    check(baseline && baseline.moves === 0 && baseline.allThree > 0 && status !== 'still')
  }
  let correct = 0, extra = 0, missed = 0, recovered = 0
  let target = 'right', steps = baseline?.moves ?? 0, elapsed = baseline?.seconds ?? 0
  for (const row of crossings) {
    const changes = count(row.changes), seconds = numeric(row.seconds)
    check(row.target === target && row.missed === (changes === 0) && row.ok === (changes === 1))
    if (row.missed) {
      check(seconds >= 5)
      missed++
    } else target = target === 'right' ? 'left' : 'right'
    correct += Number(row.ok)
    extra += Math.max(0, changes - 1)
    steps += changes
    elapsed += seconds
  }
  for (const row of occlusions) {
    const changes = count(row.changes)
    check(row.ok === (changes === 0))
    recovered += Number(row.ok)
    steps += changes
    elapsed += numeric(row.seconds)
  }
  // Each interval is rounded to hundredths. Interrupted exports may include an unfinished attempt.
  const tolerance = (crossings.length + occlusions.length + 2) * 0.005 + 1e-6
  check(steps <= total.moves && elapsed <= total.seconds + tolerance)
  if (status === 'complete') {
    check(crossings.length === attempts && occlusions.length === covers && steps === total.moves &&
      Math.abs(elapsed - total.seconds) <= tolerance)
  } else check(occlusions.length < covers)
  const missing = baseline ? baseline.samples - baseline.allThree : 0
  const meetsCounts = status === 'complete' && correct >= 9 && !extra && recovered === covers
  check(r.correct === correct && r.extra === extra && r.recovered === recovered &&
    r.meetsCounts === meetsCounts && r.needsCoverageReview === (missing > 0))
  return { kind: 'actions' as const, status, size: resolution(r.size), baseline, correct,
    extra, missed, recovered, attempts: crossings.length, covers: occlusions.length, missing,
    review: !meetsCounts || missing > 0 }
}
function soak(r: Dict) {
  const status = reason(r.status), total = measurement(r.total)
  check(status !== 'still')
  count(r.initialMoves)
  const minutes = rows(r.minutes, soakMinutes).map(measurement)
  const complete = status === 'complete'
  check(complete === r.complete && complete === (minutes.length === soakMinutes))
  const missing = total.samples - total.allThree
  check(r.needsCoverageReview === (!total.samples || missing > 0))
  let elapsed = 0, samples = 0, allThree = 0, moves = 0
  for (const [i, minute] of minutes.entries()) {
    elapsed += minute.seconds
    const deadline = (i + 1) * minuteMs / 1000
    check(minute.samples > 0 && elapsed >= deadline - 0.06 && elapsed < deadline + 60.06)
    samples += minute.samples
    allThree += minute.allThree
    moves += minute.moves
  }
  check(samples <= total.samples && allThree <= total.allThree && moves <= total.moves &&
    samples - allThree <= missing && elapsed <= total.seconds + 0.06)
  if (complete) {
    check(total.seconds >= soakMinutes * minuteMs / 1000 && Math.abs(elapsed - total.seconds) <= 0.06 &&
      samples === total.samples && allThree === total.allThree && moves === total.moves)
  }
  return { kind: 'soak' as const, status, size: resolution(r.size), total, minutes, missing,
    review: !complete || missing > 0 || total.moves > 0 }
}
function cycles(r: Dict) {
  const rounds: Cycle[] = rows(r.rounds, cycleTarget).map(row => {
    const { aligned, detached } = row
    check(typeof aligned === 'boolean' && typeof detached === 'boolean')
    const tracks = count(row.tracks), ended = count(row.ended)
    check(ended <= tracks && tracks > 0)
    return { aligned, detached, tracks, ended, samples: count(row.samples), seconds: numeric(row.seconds),
      size: row.size === '' && !aligned ? '' : resolution(row.size) }
  })
  const checked = cycleReport(rounds, r.status === 'interrupted')
  check(checked.status === r.status && checked.completed === r.completed)
  const sizes = [...new Set(rounds.map(x => x.size).filter(Boolean))]
  return { kind: 'cycles' as const, status: checked.status, completed: checked.completed,
    size: sizes[0] ?? '', varying: sizes.length > 1, rounds, review: checked.status !== 'complete' || sizes.length > 1 }
}

export type Entry = ReturnType<typeof actions | typeof soak | typeof cycles>
export type Evidence = Partial<Record<FieldMode, Entry>>

// Whitelist only the fields rendered by the summary. Validation establishes consistency,
// never provenance. Even a consistent file can represent a synthetic video stream.
export function readEvidence(texts: string[]): Evidence {
  check(texts.length > 0 && texts.length <= checks.length)
  const batch: Evidence = {}
  for (const text of texts) {
    check(text.length <= 32768)
    const r = record(JSON.parse(text.replace(/^\uFEFF/, '')))
    const kind = checks.find(k => protocols[k] === r.protocol)
    check(kind && r.source === 'unverified')
    if (batch[kind]) throw new Error('duplicate')
    batch[kind] = { actions, soak, cycles }[kind](r)
  }
  return batch
}
