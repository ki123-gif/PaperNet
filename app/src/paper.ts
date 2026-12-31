import { cell, inspectFrame } from './vision'
import { members, type Config } from './engine'

// The canvas contains the same printable bits that the real camera must read.
// Pixel sampling has no access to the requested positions or card identities.
export const width = 640, height = 416
export type Point = { x: number; y: number }
export type Drag = Point & { port: number; pointer: number; moved: boolean; start: Point }

export function position(groups: Config, i: number): Point {
  const zone = groups[i]
  const group = members(groups, zone)
  const order = group.indexOf(i)
  let x = zone ? 511 : 129
  if (group.length === 3) {
    x += (order === 1 ? 1 : -1) * (zone ? -55 : 55)
  }
  return { x, y: group.length === 1 ? 218 : group.length === 2 ? 130 + order * 177 : 122 + order * 96 }
}

export function drawSheet(canvas: HTMLCanvasElement, groups: Config, covered: boolean,
                          drag: Drag | null, flat: boolean) {
  const ctx = canvas.getContext('2d')!
  const ratio = canvas.width / width
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  ctx.clearRect(0, 0, width, height)
  const order = [0, 1, 2].filter(i => i !== drag?.port)
  if (drag) order.push(drag.port)
  for (const i of order) {
    const active = drag?.port === i
    const center = active && drag.moved ? drag : position(groups, i)
    ctx.save()
    ctx.translate(center.x, center.y)
    const dense = members(groups, groups[i]).length === 3
    const size = dense ? 0.79 : 1
    ctx.scale(size, size)
    ctx.rotate(flat ? 0 : (active ? -0.04 : [-0.095, 0.091, 0.066][i]))
    ctx.shadowColor = 'rgba(20,38,78,.20)'
    ctx.shadowBlur = active ? 38 : 20
    ctx.shadowOffsetY = active ? 19 : 9
    ctx.beginPath()
    ctx.roundRect(-57, -71, 114, 143, 8)
    ctx.fillStyle = '#fff'
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 0
    ctx.strokeStyle = '#c5d2e0'
    ctx.stroke()
    ctx.fillStyle = '#0c182b'
    ctx.fillRect(-42, -56, 84, 84)
    ctx.fillStyle = '#fff'
    for (let y = 1; y < 5; y++) for (let x = 1; x < 5; x++) {
      if (cell(i, x, y)) ctx.fillRect(-42 + x * 14, -56 + y * 14, 14.15, 14.15)
    }
    ctx.fillStyle = groups[i] === 0 ? '#1a4fd1' : '#007657'
    ctx.font = 'bold 24px Arial'
    ctx.textAlign = 'center'
    ctx.fillText('ABC'[i], 0, 60)
    ctx.fillStyle = '#cad4e2'
    for (const x of [-42, 18]) ctx.fillRect(x, 50, 24, 1)
    if (i === 2 && covered) {
      // A solid strip actually covers the grid before it goes through the detector.
      ctx.fillStyle = '#fdc955'
      ctx.fillRect(-61, -40, 122, 45)
      ctx.fillStyle = '#5f380b'
      ctx.font = 'bold 21px monospace'
      ctx.fillText('×', 0, -10)
    }
    ctx.restore()
  }
}

export function scanSheet(canvas: HTMLCanvasElement, sampler: HTMLCanvasElement) {
  if (sampler.width !== width) sampler.width = width
  if (sampler.height !== height) sampler.height = height
  const ctx = sampler.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#f9fafb'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(canvas, 0, 0, width, height)
  return inspectFrame(ctx.getImageData(0, 0, width, height))
}
