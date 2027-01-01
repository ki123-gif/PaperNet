import type { Hit, Quad } from './vision'
export type Track = {
  hit: Hit | null
  group: number
  n: number
  // Drawing only. Never use the previous location to confirm a move or unlock checking.
  outline?: { x: number; y: number; until: number }
}
export const blankTracking = (): Track[] =>
  Array.from({ length: 3 }, () => ({ hit: null, group: -1, n: 0 }))
export function track(last: Track[], frame: (Hit | null)[], now = performance.now()): Track[] {
  return frame.map((p, i) => {
    const prev = last[i]
    if (!p) {
      const outline = prev.hit && prev.n >= 3
        ? { x: prev.hit.x, y: prev.hit.y, until: now + 650 }
        : prev.outline && now < prev.outline.until ? prev.outline : undefined
      return { hit: null, n: 0, group: -1, outline }
    }
    const group = p.x < 0.46 ? 0 : p.x > 0.54 ? 1 : -1
    const a = prev.hit
    const hit = a ? { ...p, x: a.x * 0.36 + p.x * 0.64, y: a.y * 0.36 + p.y * 0.64 } : p
    // Blend corresponding physical corners, never the angle across its ±π seam.
    // On loss, the history is empty. Group decisions always use the new center.
    const old = a?.corners
    if (old && p.corners) {
      hit.corners = p.corners.map((q, j) => ({
        x: old[j].x * .36 + q.x * .64,
        y: old[j].y * .36 + q.y * .64,
      })) as Quad
    }
    return { hit, group, n: group === -1 ? 0 : group === prev.group ? prev.n + 1 : 1 }
  })
}
export function accepted(t: Track[]) {
  return t.length === 3 && t.every((o) => o.hit && o.n >= 3 && o.group !== -1)
}
