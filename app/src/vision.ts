// Local, deliberately small marker family. A 6x6 black frame around 4x4 white bits.
// Not an ArUco dictionary. No remote inference, image retention, or device access here.
const codes = ['1001010111000011', '0100110110101001', '1100001110010101']
export type Pt = { x: number; y: number }
export type Quad = [Pt, Pt, Pt, Pt]
// Normalized image positions, ordered with respect to the printed pattern.
type Hit = Pt & { angle: number; side: number; errors: number; corners?: Quad }
function cell(id: number, x: number, y: number): boolean {
  return x > 0 && x < 5 && y > 0 && y < 5 && codes[id][(y - 1) * 4 + x - 1] === '1'
}
type Frame = { width: number; height: number; data: Uint8ClampedArray }
type Threshold = 'local' | 'global'

function detect(frame: Frame, mode: Threshold = 'local') {
  return inspectFrame(frame, mode).hits
}

// Keep diagnostic metadata separate from the ID-indexed input to the rule engine.
export function inspectFrame(frame: Frame, mode: Threshold = 'local') {
  const { width: w, height: h, data } = frame,
    n = w * h
  const gray = new Uint8Array(n),
    black = new Uint8Array(n),
    queue = new Int32Array(n)
  const hist = new Uint32Array(256)
  let sum = 0
  for (let k = 0; k < n; k++) {
    const v = (data[4 * k] + 2 * data[4 * k + 1] + data[4 * k + 2]) >> 2
    hist[v]++
    gray[k] = v
    sum += v
  }
  // Compare against a local 49 x 49 mean to tolerate uneven desk lighting.
  if (mode === 'local') {
    const stride = w + 1,
      integral = new Float64Array(stride * (h + 1))
    for (let y = 0; y < h; y++) {
      let row = 0
      for (let x = 0; x < w; x++) {
        row += gray[y * w + x]
        integral[(y + 1) * stride + x + 1] = integral[y * stride + x + 1] + row
      }
    }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const l = Math.max(0, x - 24),
          r = Math.min(w, x + 25),
          t = Math.max(0, y - 24),
          b = Math.min(h, y + 25)
        const avg =
          (integral[b * stride + r] -
            integral[b * stride + l] -
            integral[t * stride + r] +
            integral[t * stride + l]) /
          ((r - l) * (b - t))
        black[y * w + x] = Number(gray[y * w + x] < avg - 12)
      }
  } else {
    let cnt = 0,
      s = 0,
      best = 0,
      cut = 110
    for (let v = 0; v < 255; v++) {
      cnt += hist[v]
      s += v * hist[v]
      if (cnt === 0 || cnt === n) continue
      const score = (s * n - sum * cnt) ** 2 / (cnt * (n - cnt))
      if (score > best) {
        best = score
        cut = v
      }
    }
    for (let k = 0; k < n; k++) black[k] = Number(gray[k] <= cut)
  }
  const hits: (Hit | null)[] = [null, null, null]
  const duplicate = new Set<number>()
  for (let k = 0; k < n; k++) {
    if (!black[k]) continue
    let head = 0,
      tail = 1,
      edge = false
    queue[0] = k
    black[k] = 0
    while (head < tail) {
      const p = queue[head++]
      if (p < w || p >= n - w || p % w === 0 || p % w === w - 1) {
        edge = true
        continue
      }
      for (const d of [-1, 1, w, -w]) {
        if (black[p + d]) {
          black[p + d] = 0
          queue[tail++] = p + d
        }
      }
    }
    if (edge || tail < 350 || tail > n * 0.55) continue
    // Farthest pair, then signed extrema about this diagonal.
    function extreme(x: number, y: number, dx = 0, dy = 0): Pt {
      let max = -Infinity,
        point = { x: 0, y: 0 }
      for (let i = 0; i < tail; i++) {
        const a = queue[i] % w,
          b = (queue[i] / w) | 0
        const score = dx || dy ? (a - x) * dx + (b - y) * dy : (a - x) ** 2 + (b - y) ** 2
        if (score > max) {
          max = score
          point = { x: a, y: b }
        }
      }
      return point
    }
    const a = extreme(k % w, (k / w) | 0),
      c = extreme(a.x, a.y)
    const b = extreme(a.x, a.y, c.y - a.y, a.x - c.x),
      d = extreme(a.x, a.y, a.y - c.y, c.x - a.x)
    const pts = [a, b, c, d]
    const side = pts.map((p, i) => Math.hypot(p.x - pts[(i + 1) % 4].x, p.y - pts[(i + 1) % 4].y))
    const m = Math.min(...side),
      M = Math.max(...side)
    if (m < 23 || M > 2.3 * m || tail < M * m * 0.28) continue
    // Unit square to camera quadrilateral, projective interpolation.
    const ex = b.x - c.x,
      ey = b.y - c.y,
      fx = d.x - c.x,
      fy = d.y - c.y,
      gx = a.x - b.x + c.x - d.x,
      gy = a.y - b.y + c.y - d.y,
      det = ex * fy - ey * fx
    if (Math.abs(det) < 100) continue
    const u = (gx * fy - gy * fx) / det,
      v = (ex * gy - ey * gx) / det
    function project(i: number, j: number): Pt {
      const t = i / 6,
        r = j / 6,
        z = 1 + t * u + r * v
      return {
        x: (a.x * (1 - t - r) + t * b.x * (1 + u) + r * d.x * (1 + v)) / z,
        y: (a.y * (1 - t - r) + t * b.y * (1 + u) + r * d.y * (1 + v)) / z,
      }
    }
    let candidate: { id: number; hit: Hit } | undefined
    for (const bilinear of [false, true]) {
      const vals: number[] = []
      for (let y = 0; y < 6; y++)
        for (let x = 0; x < 6; x++) {
          const r = (x + 0.5) / 6,
            t = (y + 0.5) / 6
          const p = bilinear
              ? {
                  x: a.x * (1 - r) * (1 - t) + b.x * r * (1 - t) + c.x * r * t + d.x * t * (1 - r),
                  y: a.y * (1 - r) * (1 - t) + b.y * r * (1 - t) + c.y * r * t + d.y * t * (1 - r),
                }
              : project(x + 0.5, y + 0.5),
            j = Math.round(p.y) * w + Math.round(p.x)
          vals.push((gray[j] * 2 + gray[j + 1] + gray[j - 1] + gray[j + w] + gray[j - w]) / 6)
        }
      if (Math.max(...vals) - Math.min(...vals) < 50) continue
      const thresh = (Math.max(...vals) + Math.min(...vals)) / 2
      for (let id = 0; id < 3; id++)
        for (let r = 0; r < 4; r++) {
          let errors = 0
          for (let i = 0; i < 36 && errors < 2; i++) {
            let x = i % 6,
              y = (i / 6) | 0
            for (let j = 0; j < r; j++) [x, y] = [5 - y, x]
            if (vals[y * 6 + x] > thresh !== cell(id, i % 6, (i / 6) | 0)) errors++
          }
          if (errors > 1 || (candidate && candidate.hit.errors <= errors)) continue
          const p = { x: (a.x + b.x + c.x + d.x) / 4, y: (a.y + b.y + c.y + d.y) / 4 },
            j = pts[r],
            l = pts[(r + 1) % 4]
          candidate = {
            id,
            hit: { x: p.x / w, y: p.y / h, angle: Math.atan2(l.y - j.y, l.x - j.x), side: m, errors,
              corners: [0, 1, 2, 3].map(i => {
                const q = pts[(r + i) % 4]
                return { x: q.x / w, y: q.y / h }
              }) as Quad,
            },
          }
        }
    }
    if (candidate) {
      if (hits[candidate.id]) duplicate.add(candidate.id)
      hits[candidate.id] = candidate.hit
    }
  }
  for (const id of duplicate) hits[id] = null
  return { hits, duplicates: [...duplicate], brightness: Math.round(sum / n) }
}
export { codes, cell, detect }
export type { Hit }
