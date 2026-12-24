import { cell, detect } from '../src/vision.ts'
function synthetic(angle, size, tilt, light, noise, mode, dim) {
  const w = 640,
    h = 360,
    data = new Uint8ClampedArray(w * h * 4)
  let seed = 100
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const id = Math.min(2, Math.floor(x / 213)),
        dx = x - 110 - 210 * id,
        dy = y - 160 - 20 * id,
        a = angle + id * 1.6,
        c = Math.cos(a),
        s = Math.sin(a)
      const uy = (dy * c - dx * s) / (size * tilt),
        ux = (dx * c + dy * s) / size / (1 + uy * 0.28)
      const i = Math.floor((ux + 0.5) * 6),
        j = Math.floor((uy + 0.5) * 6)
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const value =
        (i < 0 || j < 0 || i > 5 || j > 5 ? 210 : cell(id, i, j) ? 245 : 22) *
          (dim + ((1 - dim) * x) / (w - 1)) *
          light +
        noise * (seed / 2 ** 32 - 0.5)
      const k = (y * w + x) * 4
      data[k] = data[k + 1] = data[k + 2] = value
      data[k + 3] = 255
    }
  return detect({ data, width: w, height: h }, mode)
}
for (const mode of ['global', 'local'])
  for (const dim of [1, 0.6, 0.5, 0.4]) {
    let good = 0,
      all = 0
    for (const size of [48, 78, 116])
      for (const tilt of [0.75, 1])
        for (let i = 0; i < 12; i++) {
          const angle = (i * Math.PI) / 6
          const hits = synthetic(angle, size, tilt, i % 2 ? 0.55 : 1, 24, mode, dim)
          const n = hits.filter(
            (p, id) =>
              p &&
              Math.abs(p.x * 640 - 110 - 210 * id) < 7 &&
              Math.abs(p.y * 360 - 160 - 20 * id) < 7 &&
              Math.cos(p.angle - angle - id * 1.6) > 0.97,
          ).length
          good += n
          all += +(n === 3)
        }
    console.log(mode, dim, good + '/216 markers', all + '/72 frames')
    if (mode === 'local' && good !== 216) process.exitCode = 1
  }
