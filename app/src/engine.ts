// The solver knows only access ports. Geometry, timers and camera frames are external inputs.
export type Config = number[]
export type Action = { port: number; to: number }
export type Kind = 'learn' | 'team' | 'swap' | 'campus'
export type Puzzle = { kind: Kind; start: Config; target: Config; source: number; count: number }
export const name = (index: number) => 'ABCDE'[index]
export const vlan = (id: number) => 'VLAN ' + (id + 1) * 10
export const same = (a: Config, b: Config) => a.length === b.length && a.every((v, i) => b[i] === v)
export const names = (ports: number[]) => ports.map(name).join(' + ')
export const ids = (n: number) => Array.from({ length: n }, (_, i) => i)
export const members = (c: Config, v: number) => ids(c.length).filter((i) => c[i] === v)
export function pairs(c: Config) {
  return c.flatMap((v, i) => ids(i).map((j) => ({ a: j, b: i, linked: c[j] === v })))
}
export function solved(p: Puzzle, c: Config) {
  if (c.length !== p.target.length) return false
  return p.kind === 'swap'
    ? same(c, p.target)
    : pairs(c).every(({ a, b, linked }) => linked === (p.target[a] === p.target[b]))
}
export function transition(p: Puzzle, c: Config, { port, to }: Action): Config | null {
  if (
    !Number.isInteger(to) ||
    to < 0 ||
    to >= p.count ||
    c[port] === to ||
    !Number.isInteger(port) ||
    port < 0 ||
    port >= c.length
  )
    return null
  const next = c.slice()
  next[port] = to
  return p.kind === 'swap' && next[0] === next[1] ? null : next
}
// Unit-cost transitions only. Mark when queued so the first visit is at minimal depth.
export function shortest(p: Puzzle, c: Config): Action[] | null {
  const queue = [{ state: c, path: [] as Action[] }],
    seen = new Set([c.join(',')])
  for (const { state, path } of queue) {
    if (solved(p, state)) return path
    for (let port = 0; port < state.length; port++)
      for (let to = 0; to < p.count; to++) {
        const next = transition(p, state, { port, to })
        if (!next || seen.has(next.join(','))) continue
        seen.add(next.join(','))
        queue.push({ state: next, path: [...path, { port, to }] })
      }
  }
  return null
}
export const bits = (n: number, k: number) => ids(n).map((i) => (k >> i) & 1)
export function pool(kind: 'learn' | 'team') {
  const list: Puzzle[] = []
  const n = kind === 'learn' ? 3 : 5
  const targets =
    n === 3
      ? [
          [0, 0, 1],
          [0, 1, 0],
          [1, 0, 0],
        ]
      : [[0, 0, 0, 1, 1]]
  for (const target of targets)
    for (let k = 0; k < 1 << n; k++) {
      const p = { kind, start: bits(n, k), target, source: k % n, count: 2 }
      if (!solved(p, p.start)) list.push(p)
    }
  return list
}
function shuffle<T>(a: T[], seed: number) {
  const copy = a.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const j = Math.floor((seed / 4294967296) * (i + 1))
    ;[copy[j], copy[i]] = [copy[i], copy[j]]
  }
  return copy
}
// Teacher, grade server, two student devices and a guest. VLAN IDs are interchangeable.
// Each incident starts with a different sender and a different kind of misconfiguration.
export const incidents = [
  { start: [0, 2, 1, 0, 2], source: 1 },
  { start: [0, 1, 1, 0, 0], source: 4 },
  { start: [2, 2, 2, 2, 2], source: 2 },
]
export function puzzle(kind: Kind, round = 0, seed = 2718): Puzzle {
  if (kind !== 'learn' && kind !== 'team' && kind !== 'swap' && kind !== 'campus') return puzzle('learn')
  if (!Number.isSafeInteger(round) || round < 0) round = 0
  if (!Number.isSafeInteger(seed) || seed < 0) seed = 2718
  if (kind === 'swap') return { kind, start: [0, 1], target: [1, 0], source: 0, count: 3 }
  if (kind === 'campus') {
    const incident = incidents[round % incidents.length]
    return { kind, start: incident.start.slice(), source: incident.source, target: [0, 0, 1, 1, 2], count: 3 }
  }
  const first = kind === 'learn' ? [0, 1, 0] : [0, 1, 0, 1, 0]
  const list = pool(kind).filter((p) => kind === 'learn' || shortest(p, p.start)?.length === 2)
  const order = shuffle(list, seed)
  const idx = order.findIndex((p) => same(p.start, first) && p.target[0] === 0 && p.target[1] === 0)
  const [lead] = order.splice(idx, 1)
  order.unshift({ ...lead, source: 0 })
  return order[round % order.length]
}
// One broadcast, no learning/flooding of other frame types. Never send to ingress.
export type WireEvent = { type: 'ingress' | 'forward' | 'filtered'; port: number }
export function trace(c: Config, source: number): WireEvent[] {
  return [
    { type: 'ingress', port: source },
    ...ids(c.length)
      .filter((i) => i !== source)
      .map((i): WireEvent => ({ type: c[i] === c[source] ? 'forward' : 'filtered', port: i })),
  ]
}
export function recipients(c: Config, s: number) {
  return trace(c, s)
    .filter((e) => e.type === 'forward')
    .map((e) => e.port)
}
// A scored move changes one port. Read both snapshots without replaying any inputs.
export function compareMove(before: Config, after: Config, source: number) {
  const port = before.findIndex((v, i) => v !== after[i])
  const links = pairs(after).map(({ a, b, linked }) => ({
    a, b, linked, changed: linked !== (before[a] === before[b]),
  }))
  return {
    port, links,
    from: before[port], to: after[port],
    beforeRecipients: recipients(before, source),
    afterRecipients: recipients(after, source),
  }
}
export type Phase = 'predict' | 'playing' | 'review' | 'edit' | 'passed'
export type Game = {
  p: Puzzle
  c: Config
  moves: number
  history: Config[]
  phase: Phase
  guess: Config | null
  shown: Config
  step: number
  replay: boolean
  checked: boolean
  hint: number
  blocked: boolean
  usedHelp: boolean
}
export function init(p: Puzzle): Game {
  return {
    p,
    c: p.start,
    moves: 0,
    history: [],
    phase: p.kind === 'learn' ? 'predict' : 'edit',
    guess: null,
    shown: p.start,
    step: 0,
    replay: false,
    checked: false,
    hint: 0,
    blocked: false,
    usedHelp: false,
  }
}
export type Event =
  | { type: 'start'; p: Puzzle }
  | { type: 'move'; action: Action }
  | { type: 'predict'; guess: Config }
  | { type: 'sender'; port: number }
  | { type: 'tick' | 'skip' | 'edit' | 'verify' | 'hint' | 'replay' | 'undo' }
export function reduce(g: Game, e: Event): Game {
  switch (e.type) {
    case 'start':
      return init(e.p)
    case 'sender':
      if (g.phase !== 'edit' || g.p.kind !== 'campus' || !Number.isInteger(e.port) ||
          e.port < 0 || e.port >= g.c.length) return g
      return { ...g, p: { ...g.p, source: e.port }, replay: false }
    case 'predict':
      return g.phase === 'predict' ? { ...g, guess: e.guess, step: 0, shown: g.c, phase: 'playing' } : g
    case 'replay':
      return ['review', 'edit'].includes(g.phase)
        ? { ...g, step: 0, shown: g.c, phase: 'playing', replay: g.phase === 'edit' }
        : g
    case 'tick':
    case 'skip': {
      if (g.phase !== 'playing') return g
      if (e.type === 'tick' && g.step < g.shown.length - 1) return { ...g, step: g.step + 1 }
      return { ...g, phase: g.replay ? 'edit' : 'review', step: g.shown.length }
    }
    case 'edit':
      return g.phase === 'review' ? { ...g, phase: 'edit' } : g
    case 'move': {
      if (g.phase !== 'edit' || g.c[e.action.port] === e.action.to) return g
      const next = transition(g.p, g.c, e.action)
      if (next === null) return { ...g, blocked: true }
      return {
        ...g,
        c: next,
        history: [...g.history, g.c],
        replay: false,
        moves: g.moves + 1,
        checked: false,
        hint: 0,
        blocked: false,
      }
    }
    case 'undo': {
      const previous = g.history.at(-1)
      if (g.phase !== 'edit' || !previous) return g
      return {
        ...g,
        c: previous,
        history: g.history.slice(0, -1),
        replay: false,
        moves: g.moves - 1,
        checked: false,
        hint: 0,
        blocked: false,
      }
    }
    case 'verify':
      return g.phase !== 'edit'
        ? g
        : { ...g, phase: solved(g.p, g.c) ? 'passed' : 'edit', checked: true, blocked: false }
    case 'hint':
      return g.phase === 'edit'
        ? { ...g, hint: Math.min(g.hint + 1, 2), usedHelp: true, blocked: false }
        : g
    default:
      return g
  }
}
