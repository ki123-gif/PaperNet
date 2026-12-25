import { ids, name, names, pool, recipients, same, shortest, solved, transition, type Puzzle } from './engine.ts'

export type Form = 'I' | 'II'
export const forms: Record<Form, Puzzle> = {
  I: { kind: 'learn', start: [0, 1, 0], target: [0, 0, 1], source: 0, count: 2 },
  II: { kind: 'learn', start: [1, 1, 0], target: [1, 0, 0], source: 1, count: 2 },
}
export const otherForm = (first: Form) => first === 'I' ? 'II' : 'I'
export const choices = (p: Puzzle) => {
  const others = ids(p.start.length).filter(i => i !== p.source)
  return [[others[0]], [others[1]], others, []]
}
export const moveFor = (p: Puzzle, port: number) => ({ port, to: 1 - p.start[port] })

// Keep both assessed layouts out of practice, including the default lab puzzle.
export const drills = pool('learn')
  .filter(p => !Object.values(forms).some(test => same(test.start, p.start)))
  .map((p, i) => ({ ...p, source: (i + 2) % 3 }))

export function assess(form: Form, guess: number[], port: number, seconds: number) {
  const p = forms[form]
  const move = moveFor(p, port)
  const next = transition(p, p.start, move)
  const actual = recipients(p.start, p.source)
  const optimal = shortest(p, p.start)![0]
  const broadcast = same(guess, actual)
  const grouping = !!next && solved(p, next)
  return { form, seconds, guess, move, actual, optimal, broadcast, grouping, correct: broadcast && grouping }
}
export type Attempt = ReturnType<typeof assess>
export type PracticeLog = { seconds: number; solved: number; usedHint: boolean }
export type Results = { before: Attempt; practice: PracticeLog; after: Attempt }
export const difficulties = ['unanswered', 'broadcast', 'move', 'explain', 'controls', 'none'] as const
export type Difficulty = typeof difficulties[number]

// Fixed options only. Never export user text, identifiers, timestamps or media.
export function studyCsv({ before, practice, after }: Results, difficulty: Difficulty) {
  const columns = ['form', 'seconds', 'recipients', 'port', 'to_vlan', 'broadcast_ok', 'grouping_ok', 'both_ok']
  const row = (a: Attempt) => [
    a.form, a.seconds, names(a.guess) || 'none', name(a.move.port), (a.move.to + 1) * 10,
    +a.broadcast, +a.grouping, +a.correct,
  ]
  const header = [
    ...columns.map(key => 'pre_' + key), 'practice_seconds', 'practice_solved', 'practice_hint',
    ...columns.map(key => 'post_' + key), 'difficulty',
  ]
  const data = [
    ...row(before), practice.seconds, practice.solved, +practice.usedHint, ...row(after), difficulty,
  ]
  return header.join(',') + '\r\n' + data.join(',') + '\r\n'
}

// Count foreground time. Repeated visibility events must not restart a running interval.
export class VisibleTime {
  private total = 0
  private since: number | null = null
  setVisible(visible: boolean, now: number) {
    if (visible && this.since === null) this.since = now
    if (!visible && this.since !== null) {
      this.total += now - this.since
      this.since = null
    }
  }
  seconds(now: number) {
    return Math.floor((this.total + (this.since === null ? 0 : now - this.since)) / 1000)
  }
}
