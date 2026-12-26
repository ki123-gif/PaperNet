import type { Page } from '@playwright/test'
import { codes } from '../src/vision.ts'

// Draw only into a local synthetic track. No camera permission or recorded footage is used.
export async function useCards(page: Page) {
  await page.addInitScript((dictionary) => {
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: async (constraints: MediaStreamConstraints) => {
          if (constraints.audio !== false) throw new Error('unexpected audio request')
          const canvas = document.createElement('canvas')
          canvas.width = 640
          canvas.height = 360
          const ctx = canvas.getContext('2d')!
          const stream = canvas.captureStream(20)
          const track = stream.getVideoTracks()[0]
          const data = document.documentElement.dataset
          data.opened = String(Number(data.opened ?? 0) + 1)
          const timer = window.setInterval(() => {
            if (track.readyState === 'ended') {
              data.ended = 'yes'
              data.closed = String(Number(data.closed ?? 0) + 1)
              clearInterval(timer)
              return
            }
            const mode = data.fixture
            if (mode === 'frozen') return
            if (mode === 'disconnect') {
              track.dispatchEvent(new Event('ended'))
              return
            }
            const portrait = mode === 'portrait'
            const w = portrait ? 360 : 640, h = portrait ? 640 : 360
            if (canvas.width !== w) {
              canvas.width = w
              canvas.height = h
            }
            ctx.fillStyle = mode === 'dark' ? '#111' : '#ddd'
            ctx.fillRect(0, 0, w, h)
            if (mode === 'blank' || mode === 'dark') return
            dictionary.forEach((bits, i) => {
              if (i === 2 && mode === 'missing') return
              if (i === 2 && mode === 'duplicate') bits = dictionary[0]
              const cx = mode === 'moved' ? 0.67 : mode === 'divider' ? 0.5 : 0.21
              const x = Math.round(w * [cx, 0.8, 0.2][i]) - 42
              const y = Math.round(h * [0.25, 0.62, 0.71][i]) - 42
              ctx.fillStyle = 'black'
              ctx.fillRect(x, y, 84, 84)
              ctx.fillStyle = 'white'
              for (let k = 0; k < 16; k++)
                if (bits[k] === '1')
                  ctx.fillRect(x + ((k % 4) + 1) * 14, y + ((k >> 2) + 1) * 14, 14, 14)
            })
          }, 48)
          if (data.fixture === 'delayed')
            await new Promise<void>((resolve) => window.addEventListener('grant', () => resolve(), {once: true}))
          return stream
        },
      },
      configurable: true,
    })
  }, codes)
  await page.reload()
  return (mode: string) => page.evaluate((m) => (document.documentElement.dataset.fixture = m), mode)
}
