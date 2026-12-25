// Operator-confirmed trials. The detector cannot identify the physical source or intent.
export const stillMs = 30_000
export const attempts = 10
export const covers = 3
export type Sample = {
  time: number
  frames: number
  samples: number
  complete: number
  size: string
  moves: number
  side: number
  ready: boolean
  fresh: boolean
  missingC: boolean
}
export type Action = 'tick' | 'record' | 'miss' | 'stop'
export type Stage = 'still' | 'cross' | 'cover' | 'recover' | 'confirm' | 'finished'
type Reason = 'stopped' | 'stream' | 'size' | 'still' | 'complete'
type Trial = { changes: number; ok: boolean; seconds: number }
type Crossing = Trial & { target: 'left' | 'right'; missed: boolean }
type Measurement = ReturnType<typeof measurement>
export type Run = {
  stage: Stage
  start: Sample
  previous: Sample
  baseline?: Measurement
  crossings: Crossing[]
  occlusions: Trial[]
  reason?: Reason
  total?: Measurement
}

function measurement(start: Sample, current: Sample) {
  const seconds = Math.max(0, current.time - start.time) / 1000
  const samples = current.samples - start.samples
  const rate = (n: number) => seconds > 0 ? Number((n / seconds).toFixed(1)) : 0
  return {
    seconds: Number(seconds.toFixed(2)), samples, allThree: current.complete - start.complete,
    moves: current.moves - start.moves, refreshFps: rate(current.frames - start.frames),
    detectionHz: rate(samples),
  }
}

export function begin(s: Sample): Run | null {
  if (!s.ready || !s.fresh || s.side !== 0 || !s.size) return null
  return { stage: 'still', start: s, previous: s, crossings: [], occlusions: [] }
}
export function canRecord(run: Run, s: Sample) {
  if (!s.ready || !s.fresh || run.start.size !== s.size) return false
  if (run.stage === 'cross') return s.side !== run.previous.side && s.moves > run.previous.moves
  return run.stage === 'confirm'
}
export function canMiss(run: Run, s: Sample) {
  return run.stage === 'cross' && s.fresh && s.ready && s.time - run.previous.time >= 5000
    && s.side === run.previous.side && s.moves === run.previous.moves
}

export function advance(run: Run, s: Sample, action: Action): Run {
  if (run.stage === 'finished') return run
  const finish = (r: Run, reason: Reason): Run => ({
    ...r, stage: 'finished', reason, total: measurement(r.start, s),
  })
  if (action === 'stop') return finish(run, 'stopped')
  if (!s.fresh) return finish(run, 'stream')
  if (s.size !== run.start.size) return finish(run, 'size')
  const prev = run.previous
  const changes = s.moves - prev.moves
  const seconds = Number(((s.time - prev.time) / 1000).toFixed(2))

  if (run.stage === 'still') {
    if (s.time - run.start.time < stillMs) return run
    const baseline = measurement(run.start, s)
    const next = { ...run, baseline, previous: s }
    // A blank camera can also produce zero moves. Keep such a run inconclusive.
    if (!s.ready || baseline.moves || baseline.samples <= 0 || baseline.allThree === 0)
      return finish(next, 'still')
    return { ...next, stage: 'cross' }
  }

  if (run.stage === 'cross') {
    const missed = action === 'miss'
    if (missed ? !canMiss(run, s) : action !== 'record' || !canRecord(run, s)) return run
    const item: Crossing = {
      target: prev.side === 0 ? 'right' : 'left', seconds, changes, missed, ok: changes === 1 && !missed,
    }
    const crossings = [...run.crossings, item]
    return { ...run, previous: s, crossings, stage: crossings.length === attempts ? 'cover' : 'cross' }
  }

  // Require a fresh sample missing C only, then all cards stable, then human confirmation.
  if (run.stage === 'cover' && s.missingC && !s.ready) return { ...run, stage: 'recover' }
  if (run.stage === 'recover' && s.ready) return { ...run, stage: 'confirm' }
  if (run.stage === 'confirm' && action === 'record' && canRecord(run, s)) {
    const occlusions = [...run.occlusions, { ok: changes === 0, changes, seconds }]
    const next = { ...run, previous: s, occlusions }
    if (occlusions.length === covers) return finish(next, 'complete')
    return { ...next, stage: 'cover' }
  }
  return run
}

export function report(run: Run) {
  const correct = run.crossings.filter(c => c.ok).length
  const extra = run.crossings.reduce((n, c) => n + Math.max(c.changes - 1, 0), 0)
  const recovered = run.occlusions.filter(c => c.ok).length
  const needsCoverageReview = !!run.baseline && run.baseline.allThree < run.baseline.samples
  const meetsCounts = run.reason === 'complete' && correct >= 9 && extra === 0 && recovered === covers
  return {
    protocol: 'PaperNet-0.5.0-field-1', source: 'unverified',
    status: run.reason ?? 'running', meetsCounts, needsCoverageReview, size: run.start.size,
    initialMoves: run.start.moves, finalMoves: run.start.moves + (run.total?.moves ?? 0),
    baseline: run.baseline, total: run.total,
    correct, extra, recovered, crossings: run.crossings, occlusions: run.occlusions,
  } as const
}
