import { ids, name, trace } from './engine'

// Two switches with a single, loop-free trunk. Each computer owns one access
// port. An unplugged computer keeps its VLAN choice for the next connection.
export type Side = 0 | 1 | -1
export type Port = { side: Side; group: number }
export type Network = {
  ports: (Port | null)[]
  sender: number
  linked: boolean
  allowed: number
}
export type Reason = 'sender' | 'offline' | 'unplugged' | 'otherVlan' | 'linkDown' | 'blocked' | 'local' | 'remote'
export type Hop = { kind: 'ingress' | 'local' | 'trunk' | 'remote'; to: number[] }

export const groups = [0, 1, 2]
export const slots = ids(5)
export const computers = (n: Network) => slots.filter(i => n.ports[i] !== null)
export const permits = (n: Network, group: number) => Boolean(n.allowed & (1 << group))
export const delivered = (reason: Reason) => reason === 'local' || reason === 'remote'
export const origin = (n: Network) => n.ports[n.sender]!

// Access VLAN membership uses the same rule as the first lesson. Unplugged
// ports and trunk filtering are additional constraints on the possible path.
export function analyze(n: Network) {
  const source = origin(n)
  const rules = trace(n.ports.map(p => p?.group ?? -1), n.sender)
  const transit = source.side >= 0 && n.linked && permits(n, source.group)
  const results = computers(n).map(id => {
    const target = n.ports[id]!
    let reason: Reason
    if (source.side < 0) reason = 'offline'
    else if (id === n.sender) reason = 'sender'
    else if (target.side < 0) reason = 'unplugged'
    else if (rules.find(e => e.port === id)?.type !== 'forward') reason = 'otherVlan'
    else if (source.side === target.side) reason = 'local'
    else if (!n.linked) reason = 'linkDown'
    else reason = transit ? 'remote' : 'blocked'
    return { id, reason }
  })
  const recipients = results.filter(r => delivered(r.reason)).map(r => r.id)
  const dest = (reason: Reason) => results.filter(r => r.reason === reason).map(r => r.id)
  const hops: Hop[] = []
  if (source.side >= 0) {
    hops.push({ kind: 'ingress', to: [n.sender] }, { kind: 'local', to: dest('local') })
    hops.push({ kind: 'trunk', to: [] })
    if (transit) hops.push({ kind: 'remote', to: dest('remote') })
  }
  return { results, recipients, transit, hops }
}

export type Action =
  | { type: 'connect'; id: number; side: Side }
  | { type: 'vlan'; id: number; group: number }
  | { type: 'sendFrom'; id: number }
  | { type: 'remove'; id: number }
  | { type: 'add'; side: Side }
  | { type: 'link' }
  | { type: 'permit'; group: number }

export function edit(n: Network, a: Action): Network {
  if ('id' in a && !n.ports[a.id]) return n
  if ('group' in a && !groups.includes(a.group)) return n
  if ('side' in a && ![-1,0,1].includes(a.side)) return n
  const ports = n.ports.slice()
  switch (a.type) {
    case 'permit': return { ...n, allowed: n.allowed ^ (1 << a.group) }
    case 'link': return { ...n, linked: !n.linked }
    case 'sendFrom': return n.sender === a.id ? n : { ...n, sender: a.id }
    case 'connect':
      if (ports[a.id]!.side === a.side) return n
      ports[a.id] = { ...ports[a.id]!, side: a.side }
      return { ...n, ports }
    case 'vlan':
      if (ports[a.id]!.group === a.group) return n
      ports[a.id] = { ...ports[a.id]!, group: a.group }
      return { ...n, ports }
    case 'add': {
      const free = ports.indexOf(null)
      if (free < 0) return n
      ports[free] = { side: a.side, group: origin(n).group }
      return { ...n, ports }
    }
    case 'remove': {
      if (computers(n).length <= 2) return n
      ports[a.id] = null
      const next = { ...n, ports }
      if (a.id === n.sender) {
        const rest = computers(next)
        next.sender = rest.find(i => ports[i]!.side >= 0) ?? rest[0]
      }
      return next
    }
  }
}

// A versioned, fixed-size code. No arbitrary text is embedded. Only a compact
// whitelist is accepted, including when a link is opened from an offline file.
export function encode(n: Network, quiz = false) {
  const digits = n.ports.map(p => p ? 1 + (p.side < 0 ? 2 : p.side) * 3 + p.group : 0)
  return 'PN1-' + (quiz ? 'Q' : 'L') + name(n.sender) + '-' + Number(n.linked) + n.allowed + '-' + digits.join('')
}

export function decode(text: string) {
  if (text.length > 64) return null
  const match = /^PN1-([LQ])([A-E])-([01])([0-7])-([0-9]{5})$/.exec(text.trim().toUpperCase())
  if (!match) return null
  const [, mode, letter, link, mask, digits] = match
  const ports = [...digits].map(digit => {
    const value = Number(digit) - 1
    if (value < 0) return null
    const side: Side = value < 3 ? 0 : value < 6 ? 1 : -1
    return { side, group: value % 3 }
  })
  const network: Network = { ports, sender: 'ABCDE'.indexOf(letter), linked: link === '1', allowed: Number(mask) }
  if (!origin(network) || computers(network).length < 2) return null
  if (mode === 'Q' && origin(network).side < 0) return null
  return { network, quiz: mode === 'Q' }
}

export const presets = [
  { en: 'Two switches', zh: '双交换机', code: 'PN1-LA-13-12450' },
  { en: 'A blocked VLAN', zh: '同组却不通', code: 'PN1-LA-12-11450' },
  { en: 'Three groups', zh: '三个分组', code: 'PN1-LD-17-12345' },
  { en: 'Start unplugged', zh: '从接线开始', code: 'PN1-LA-17-77000' },
]
export const preset = (i: number) => decode(presets[i].code)!.network

export type History = { past: Network[]; now: Network; future: Network[] }
export function history(now: Network): History {
  return { past: [], now, future: [] }
}
export function revise(h: History, op: Network | 'undo' | 'redo'): History {
  if (op === 'undo') {
    if (!h.past.length) return h
    return { past: h.past.slice(0,-1), now: h.past[h.past.length-1], future: [h.now, ...h.future] }
  }
  if (op === 'redo') {
    if (!h.future.length) return h
    return { past: [...h.past,h.now], now: h.future[0], future: h.future.slice(1) }
  }
  if (encode(h.now) === encode(op)) return h
  return { past: [...h.past.slice(-49),h.now], now: op, future: [] }
}
