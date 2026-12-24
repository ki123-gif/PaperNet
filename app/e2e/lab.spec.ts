import { test, expect, type Page } from '@playwright/test'
import { useCards } from './cards'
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

test('only committed moves play back, with before and after links and no score changes', async ({ page }) => {
  const { id, host, choose, go, heading } = ui(page)
  await choose(1)
  for (let k = 0; k < 3; k++) await go()
  await host('B').click()
  await id('undo').click()
  await host('A').click()
  await expect(page.locator('.prior')).toHaveCount(2)
  await expect(page.locator('.caption')).toContainText('C → B')
  await go()
  await id('review-moves').click()
  const review = page.getByRole('dialog', { name: 'Review moves' })
  await expect(review.locator('.step-summary')).toContainText('Step 1 / 1')
  await expect(review.locator('.delta dd')).toHaveText(['A–B', 'A–C', 'B–C'])
  await expect(review.locator('.receipt')).toContainText('C → B')
  const slider = review.getByRole('slider')
  await slider.press('Home')
  await expect(review.locator('.step-summary')).toContainText('Starting layout')
  await expect(review.locator('[data-host=A]')).toHaveAccessibleName('PC A, VLAN 10')
  await expect(review.locator('[data-host=A]')).toBeDisabled()
  await id('run').click()
  await expect(review.locator('[data-host=A]')).toHaveAccessibleName('PC A, VLAN 20')
  await expect(id('run')).toHaveText('Play')
  await page.keyboard.press('Escape')
  await expect(id('review-moves')).toBeFocused()
  await expect(id('moves')).toHaveText('1')
  await expect(heading).toHaveText('Optimal solution')
  await go()
  await expect(id('review-moves')).toHaveCount(0)
})

test('review on a narrow screen covers five hosts and all three migration snapshots', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const { id, host, go } = ui(page)
  await id('language').click()
  await id('team').click()
  await host('B').click()
  await host('E').click()
  await go()
  await id('review-moves').click()
  const review = page.getByRole('dialog', { name: '回看步骤' })
  await expect(review.locator('.step-summary')).toContainText('PC E')
  await review.getByRole('button', { name: '上一步' }).click()
  await expect(review.locator('.step-summary')).toContainText('PC B')
  await expect(review.locator('.receipt')).toContainText('B + C + E')
  await expect(review.locator('.delta dd').last()).toContainText('A–E')
  expect(await review.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  await review.getByRole('button', { name: '关闭' }).click()
  await id('swap').click()
  for (const k of ['A', 'B', 'A']) await host(k).press('ArrowLeft')
  await go()
  await id('review-moves').click()
  await expect(review.locator('.review-info')).toContainText('仍然隔离')
  await expect(review.locator('.step-summary')).toContainText('30 → VLAN 20')
  await id('run').click()
  await id('run').click()
  await expect(review.locator('.step-summary')).toContainText('起始分组')
  await review.getByRole('button', { name: '下一步' }).click()
  await expect(review.locator('.step-summary')).toContainText('10 → VLAN 30')
  await review.getByRole('slider').press('ArrowRight')
  await expect(review.locator('.step-summary')).toContainText('20 → VLAN 10')
  await page.keyboard.press('Escape')
  await expect(id('moves')).toHaveText('3')
})

test('diagnostics, a brief outline, duplicate IDs and camera solution review', async ({ page }) => {
  const frame = await editCards(page)
  const { id, go } = ui(page)
  await page.locator('.camera-meter summary').click()
  const readings = page.locator('.readings dd')
  await expect(readings.nth(1)).toHaveText('640 × 360')
  await expect(readings.nth(2)).toHaveText(/[\d.]+ fps/)
  await expect(readings.nth(3)).toHaveText(/[\d.]+ Hz/)
  await expect(readings.nth(4)).toHaveText(/[1-9]\d* \/ [1-9]\d*/)
  await frame('missing')
  await expect(page.locator('.lost-card')).toContainText('C ?')
  await expect(id('primary')).toBeDisabled()
  await expect(page.locator('.lost-card')).toHaveCount(0)
  await frame('duplicate')
  await expect(page.locator('aside .alert')).toContainText('Duplicate card A')
  await expect(id('primary')).toBeDisabled()
  await frame('dark')
  await expect(page.locator('aside .alert')).toContainText('dark')
  await frame('start')
  await expect(id('primary')).toBeEnabled()
  await expect(id('moves')).toHaveText('0')
  await frame('moved')
  await expect(id('moves')).toHaveText('1')
  await go()
  await id('review-moves').click()
  await expect(page.locator('.move-review .delta dd')).toHaveText(['A–B', 'A–C', 'B–C'])
  await expect(page.locator('.move-review video')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await id('virtual').click()
  await expect(page.locator('.camera-meter')).toHaveCount(0)
  await expect(id('moves')).toHaveText('1')
})
