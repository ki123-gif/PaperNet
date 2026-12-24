import { test, expect, type Page } from '@playwright/test'
import { codes } from '../src/vision'
const url = new URL('../dist/index.html', import.meta.url).href
const ui = (p: Page) => ({
  id: (key: string) => p.locator('[data-id="' + key + '"]'),
  host: (key: string) => p.locator('[data-host="' + key + '"]'),
  go: () => p.locator('[data-id=primary]').click(),
  choose: (i: number) => p.locator('[data-choice="' + i + '"]').click(),
  heading: p.locator('aside h1'),
})
test.beforeEach(async ({ page }) => {
  const failures: string[] = []
  page.on('pageerror', (e) => failures.push(e.message))
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) failures.push(req.url())
  })
  await page.goto(url)
  await expect(page.locator('aside')).toBeVisible()
  test.info().annotations.push({ type: 'offline', description: 'Self-contained build' })
  problems.set(page, failures)
})
const problems = new WeakMap<Page, string[]>()
test.afterEach(async ({ page }) => {
  expect(problems.get(page)).toEqual([])
})
test('predict, inspect actual wire events, reject all-connected, undo, reset, drag, pass', async ({
  page,
}) => {
  const { id, host, go, choose, heading } = ui(page)
  await expect(id('primary')).toBeDisabled()
  await expect(page.locator('.event')).toHaveCount(0)
  await page.waitForTimeout(950)
  await choose(0)
  await go()
  await expect(host('A')).toBeDisabled()
  await expect(page.locator('.event.ingress')).toBeVisible()
  const pulse = page.locator('.wires circle')
  const before = await pulse.boundingBox()
  await page.waitForTimeout(220)
  const after = await pulse.boundingBox()
  expect(after!.x - before!.x).toBeGreaterThan(12)
  await expect(host('B').locator('.filtered')).toBeVisible()
  await expect(pulse).toHaveCount(0)
  await expect(host('C').locator('.forward')).toBeVisible()
  await expect(heading).toHaveText('Check the path')
  await expect(page.locator('.rel').nth(1)).toContainText('C')
  await go()
  await host('B').click()
  await go()
  await expect(page.locator('.alert')).toContainText('C also receives')
  await expect(id('moves')).toHaveText('1')
  await id('undo').click()
  await expect(id('moves')).toHaveText('0')
  await id('hint').click()
  await id('hint').click()
  await expect(page.locator('.alert')).toContainText('VLAN 20')
  await id('reset').click()
  await choose(1)
  await go()
  await go()
  await expect(heading).toHaveText('You got it!')
  await go()
  const board = (await page.locator('.surface').boundingBox())!
  const a = (await host('A').boundingBox())!
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(board.x + board.width * 0.74, board.y + board.height * 0.27, { steps: 12 })
  await page.mouse.up()
  await expect(id('moves')).toHaveText('1')
  await go()
  await expect(heading).toHaveText('Optimal solution')
  await expect(host('A')).toBeDisabled()
  await go()
  await expect(page.locator('.kicker')).toContainText('2 / 18')
})
test('touch, Chinese, two-move challenge, replay and safe migration by keyboard', async ({
  browser,
}) => {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 375, height: 812 } })
  await page.goto(url)
  const { id, host, go, heading } = ui(page)
  await id('language').tap()
  await id('team').tap()
  await expect(heading).toHaveText('分成两个小组')
  await host('B').tap()
  await host('E').tap()
  await expect(id('moves')).toHaveText('2')
  await page.locator('.replay').tap()
  await expect(host('E')).toBeDisabled()
  await go()
  await expect(page.locator('.caption')).toContainText('B + C')
  await go()
  await expect(page.locator('.success')).toBeVisible()
  await id('swap').tap()
  await host('A').tap()
  await expect(page.locator('.alert')).toContainText('无效')
  await expect(id('moves')).toHaveText('0')
  for (const k of ['A', 'B', 'A']) await host(k).press('ArrowLeft')
  await expect(id('moves')).toHaveText('3')
  await go()
  await expect(page.locator('.success')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
  await page.close()
})
test('denied camera, denied storage, SVG printable cards, virtual fallback', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      },
    })
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: async () => {
          throw new DOMException('denied', 'NotAllowedError')
        },
      },
    })
  })
  await page.reload()
  const { id, host, go } = ui(page)
  await id('live').click()
  await expect(page.locator('.notice')).toContainText('Camera unavailable')
  await page.locator('.skip').click()
  await go()
  await go()
  await host('A').press('Enter')
  await go()
  await expect(page.locator('.success')).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.print article svg')).toHaveCount(3)
  await expect(page.locator('.print article svg').first()).toBeVisible()
  await expect(page.locator('main')).toBeHidden()
})
test('synthetic 16:9 video, calibration, occlusion, divider, one stable move and stream teardown', async ({
  page,
}) => {
  await useCards(page)
  const { id, go, choose, heading } = ui(page)
  const frame = (m: string) => page.evaluate((m) => (document.documentElement.dataset.fixture = m), m)
  await id('live').click()
  await expect(page.locator('footer')).toContainText('3 / 3')
  const surface = (await page.locator('.surface').boundingBox())!
  expect(surface.width / surface.height).toBeCloseTo(16 / 9, 2)
  await choose(1)
  await go()
  await go()
  await go()
  await expect(id('moves')).toHaveText('0')
  for (const m of ['missing', 'divider']) {
    await frame(m)
    await expect(id('primary')).toBeDisabled()
    await expect(id('moves')).toHaveText('0')
    await frame('start')
    await expect(id('primary')).toBeEnabled()
  }
  await frame('moved')
  await expect(id('moves')).toHaveText('1')
  await page.waitForTimeout(550)
  await expect(id('moves')).toHaveText('1')
  await id('virtual').click()
  await expect(page.locator('html')).toHaveAttribute('data-ended', 'yes')
  await expect(id('moves')).toHaveText('1')
  await go()
  await expect(heading).toHaveText('Optimal solution')
})

test('offline without WebGL, reduced motion, accept a two-move equivalent grouping', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, kind: string, ...args: unknown[]) {
        if (kind === 'webgl2') return null
        return Reflect.apply(original, this, [kind, ...args])
      },
    })
  })
  await page.context().setOffline(true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 360, height: 780 })
  await page.reload()
  const { host, choose, go, heading, id } = ui(page)
  await choose(2)
  await go()
  await expect(page.locator('.wires circle')).toBeHidden()
  await go()
  await go()
  await expect(page.locator('.monitor')).toHaveCount(3)
  await host('B').click()
  await host('C').click()
  await go()
  await expect(heading).toHaveText('Solved')
  await expect(id('moves')).toHaveText('2')
  await expect(page.locator('.success')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
})

// Draw only into a local synthetic track. No camera permission or recorded footage is used.
async function useCards(page: Page) {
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
            ctx.fillStyle = '#ddd'
            ctx.fillRect(0, 0, w, h)
            if (mode === 'blank') return
            dictionary.forEach((bits, i) => {
              if (i === 2 && mode === 'missing') return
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

async function editCards(page: Page) {
  const frame = await useCards(page)
  const { id, go, choose } = ui(page)
  await id('live').click()
  await choose(1)
  await go()
  await go()
  await go()
  await expect(id('moves')).toHaveText('0')
  return frame
}

test('expanded lab keeps the answer and exits via the control or browser', async ({ page }) => {
  const { id, choose } = ui(page)
  await choose(1)
  await id('fullscreen').click()
  await expect(page.locator('nav')).toBeHidden()
  await expect(id('fullscreen')).toHaveAccessibleName('Exit full screen')
  await expect(id('primary')).toBeEnabled()
  if (await page.evaluate(() => !!document.fullscreenElement)) {
    await page.evaluate(() => document.exitFullscreen())
    await expect(page.locator('nav')).toBeVisible()
    await id('fullscreen').click()
    await expect(page.locator('nav')).toBeHidden()
  }
  await id('fullscreen').click()
  await expect(page.locator('nav')).toBeVisible()
  await expect(page.locator('[data-choice="1"]')).toHaveAttribute('aria-pressed', 'true')
})

test('fullscreen denied in an embedded browser, Escape and mobile widths', async ({ page }) => {
  await page.evaluate(() => {
    document.documentElement.requestFullscreen = async () => { throw new TypeError('denied') }
  })
  const { id } = ui(page)
  await id('language').click()
  await id('fullscreen').click()
  await expect(id('fullscreen')).toHaveAccessibleName('退出全屏')
  for (const [width, height] of [[375, 812], [390, 844], [768, 1024], [844, 390], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    await expect(id('primary')).toBeVisible()
    await expect(id('live')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await page.keyboard.press('Escape')
  await expect(page.locator('nav')).toBeVisible()
})

test('stale video, blank frame, resumed video, rotation and disconnected camera', async ({ page }) => {
  const frame = await editCards(page)
  const { id, go, heading } = ui(page)
  await id('fullscreen').click()
  await expect(id('fullscreen')).toHaveAccessibleName('Exit full screen')
  await frame('frozen')
  await expect(page.locator('aside .alert')).toContainText('Video paused')
  await expect(id('primary')).toBeDisabled()
  await expect(page.locator('.replay')).toBeDisabled()
  await frame('moved')
  await expect(page.locator('footer')).toContainText('3 / 3')
  await expect(id('primary')).toBeDisabled()
  await expect(id('moves')).toHaveText('0')
  await frame('start')
  await expect(id('primary')).toBeEnabled()
  await frame('blank')
  await expect(page.locator('footer')).toContainText('0 / 3')
  await expect(id('primary')).toBeDisabled()
  await frame('portrait')
  await expect(id('primary')).toBeEnabled()
  const surface = (await page.locator('.surface').boundingBox())!
  expect(surface.width / surface.height).toBeCloseTo(9 / 16, 2)
  await frame('start')
  await expect.poll(async () => {
    const box = (await page.locator('.surface').boundingBox())!
    return box.width / box.height
  }).toBeCloseTo(16 / 9, 2)
  await expect(id('primary')).toBeEnabled()
  await frame('moved')
  await expect(id('moves')).toHaveText('1')
  await frame('disconnect')
  await expect(page.locator('.notice')).toContainText('stream ended')
  await expect(page.locator('html')).toHaveAttribute('data-closed', '1')
  await expect(id('virtual')).toHaveAttribute('aria-pressed', 'true')
  await go()
  await expect(heading).toHaveText('Optimal solution')
})

test('cancel pending grant, then five open/close cycles including backgrounding', async ({ page }) => {
  const frame = await useCards(page)
  const { id } = ui(page)
  const html = page.locator('html')
  await frame('delayed')
  await id('live').click()
  await expect(html).toHaveAttribute('data-opened', '1')
  await id('virtual').click()
  await page.evaluate(() => window.dispatchEvent(new Event('grant')))
  await expect(html).toHaveAttribute('data-closed', '1')
  await frame('start')
  for (let cycle = 1; cycle <= 5; cycle++) {
    await id('live').click()
    await expect(page.locator('.meta')).toContainText('3 / 3')
    if (cycle === 5) {
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { value: true, configurable: true })
        document.dispatchEvent(new Event('visibilitychange'))
      })
    } else await id('virtual').click()
    await expect(html).toHaveAttribute('data-closed', String(cycle + 1))
    await expect(id('virtual')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('video')).toHaveJSProperty('srcObject', null)
  }
})

test('missing device and busy camera explain different recovery steps', async ({ page }) => {
  const { id } = ui(page)
  await id('team').click()
  for (const [error, advice] of [['NotFoundError', 'Connect a camera'], ['NotReadableError', 'Close other apps']]) {
    await page.evaluate((name) => {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getUserMedia: async () => { throw new DOMException('', name) } },
        configurable: true,
      })
    }, error)
    await id('live').click()
    await expect(page.locator('.notice')).toContainText(advice)
    await expect(id('team')).toHaveAttribute('aria-current', 'page')
  }
})

test('synthetic field sequence: 30 s still, ten crossings and three occlusions', async ({ page }) => {
  test.setTimeout(75000)
  const frame = await editCards(page)
  const { id } = ui(page)
  await page.waitForTimeout(30000)
  await expect(id('moves')).toHaveText('0')
  await expect(id('primary')).toBeEnabled()
  for (let n = 1; n <= 10; n++) {
    await frame(n % 2 ? 'moved' : 'start')
    await expect(id('moves')).toHaveText(String(n))
    await page.waitForTimeout(320)
    await expect(id('moves')).toHaveText(String(n))
  }
  for (let n = 0; n < 3; n++) {
    await frame('missing')
    await expect(id('primary')).toBeDisabled()
    await expect(page.locator('.alert')).toContainText('card C')
    await frame('start')
    await expect(id('primary')).toBeEnabled()
    await expect(id('moves')).toHaveText('10')
  }
  await id('virtual').click()
  await expect(page.locator('html')).toHaveAttribute('data-closed', '1')
})

test('permission granted but first frame never plays, track released after timeout', async ({ page }) => {
  await useCards(page)
  await page.evaluate(() => {
    HTMLMediaElement.prototype.play = () => new Promise<void>(() => {})
  })
  const { id } = ui(page)
  await id('live').click()
  await expect(page.locator('.notice')).toContainText('No video arrived', { timeout: 9500 })
  await expect(page.locator('html')).toHaveAttribute('data-closed', '1')
  await expect(id('live')).toBeEnabled()
  await expect(id('virtual')).toHaveAttribute('aria-pressed', 'true')
})
