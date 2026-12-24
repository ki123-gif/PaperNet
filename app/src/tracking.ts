import type { Hit } from './vision'
export type Track = { hit: Hit | null; group: number; n: number }
export const blankTracking = (): Track[] =>
  Array.from({ length: 3 }, () => ({ hit: null, group: -1, n: 0 }))
export function track(last: Track[], frame: (Hit | null)[]): Track[] {
  return frame.map((p, i) => {
    const prev = last[i]
    if (!p) return { hit: null, n: 0, group: -1 }
    const group = p.x < 0.46 ? 0 : p.x > 0.54 ? 1 : -1
    const a = prev.hit
    const hit = a ? { ...p, x: a.x * 0.36 + p.x * 0.64, y: a.y * 0.36 + p.y * 0.64 } : p
    return { hit, group, n: group === -1 ? 0 : group === prev.group ? prev.n + 1 : 1 }
  })
}
export function accepted(t: Track[]) {
  return t.length === 3 && t.every((o) => o.hit && o.n >= 3 && o.group !== -1)
}
