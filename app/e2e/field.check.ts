import { expect, test, type Page } from '@playwright/test'
import { useCards } from './cards'

const url = new URL('../dist/field/field.html', import.meta.url).href
const id = (p: Page, key: string) => p.locator('[data-id="' + key + '"]')
const errors = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  const issues: string[] = []
  errors.set(page, issues)
  page.on('request', r => { if (/^https?:/.test(r.url())) issues.push(r.url()) })
  page.on('pageerror', e => issues.push(e.message))
  await page.goto(url)
  await expect(id(page, 'open')).toBeVisible()
  await expect(page.locator('.pcbody img')).toHaveCount(3)
  expect(await page.evaluate(() => [...document.querySelectorAll<HTMLImageElement>('.pcbody img')].every((img, i) => {
    const card = new DOMParser().parseFromString(decodeURIComponent(img.src.split(',')[1]), 'image/svg+xml')
    const printed = document.querySelectorAll('.print article svg')[i]
    const cells = (el: Element | Document) => [...el.querySelectorAll('rect[width="1"]')]
      .map(rect => rect.getAttribute('x') + ':' + rect.getAttribute('y')).join(',')
    return cells(card) === cells(printed)
  }))).toBe(true)
})
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]))

async function start(p: Page) {
  const mode = await useCards(p)
  await expect(p.locator('html')).not.toHaveAttribute('data-opened', '1')
  await id(p, 'open').click()
  await id(p, 'start').click()
  await expect(p.getByRole('timer')).toBeVisible()
  return mode
}

test('30 seconds of live synthetic frames, ten confirmed crossings and three C occlusions', async ({ page }) => {
  const frame = await start(page)
  const record = id(page, 'record')
  await expect(record).toBeVisible({ timeout: 36500 })
  for (let i = 0; i < 10; i++) {
    await expect(record).toBeDisabled()
    await frame(i % 2 === 0 ? 'moved' : 'start')
    await record.click()
  }
  await frame('duplicate')
  await expect(page.locator('.caption')).toContainText('重复编号')
  await frame('start')
  await expect(record).toBeDisabled()
  for (let i = 0; i < 3; i++) {
    await frame('missing')
    await expect(page.locator('aside h1')).toHaveText('移开遮挡')
    await expect(record).toBeDisabled()
    await frame('start')
    await record.click()
  }
  await expect(page.locator('aside h1')).toHaveText('计数达标')
  await expect(page.locator('html')).toHaveAttribute('data-closed', '1')
  const download = page.waitForEvent('download')
  await id(page, 'export').click()
  const file = await download
  let content = ''
  for await (const chunk of await file.createReadStream()) content += chunk
  const data = JSON.parse(content)
  expect(data).toMatchObject({
    status: 'complete', source: 'unverified', meetsCounts: true, correct: 10, extra: 0, recovered: 3,
    initialMoves: 0, finalMoves: 10, size: '640 × 360',
  })
  expect(data.baseline.seconds).toBeGreaterThanOrEqual(30)
  expect(data.baseline.samples).toBeGreaterThan(0)
  expect(data.baseline.samples).toBe(data.baseline.allThree)
  expect(data.baseline.detectionHz).toBeGreaterThan(0)
  expect(content).not.toMatch(/data:|image|deviceId|label|userAgent|hostname/i)
  await id(page, 'restart').click()
  await expect(id(page, 'open')).toBeVisible()
  await expect(page.locator('.pcbody img')).toHaveCount(3)
  expect(await page.evaluate(() => [...document.querySelectorAll<HTMLImageElement>('.pcbody img')].every((img, i) => {
    const card = new DOMParser().parseFromString(decodeURIComponent(img.src.split(',')[1]), 'image/svg+xml')
    const printed = document.querySelectorAll('.print article svg')[i]
    const cells = (el: Element | Document) => [...el.querySelectorAll('rect[width="1"]')]
      .map(rect => rect.getAttribute('x') + ':' + rect.getAttribute('y')).join(',')
    return cells(card) === cells(printed)
  }))).toBe(true)
  await expect(id(page, 'export')).toHaveCount(0)
})

test('a frozen stream ends a partial run and cannot be reported as success', async ({ page }) => {
  const frame = await start(page)
  await frame('frozen')
  await expect(page.locator('aside h1')).toHaveText('测试未完成')
  await expect(page.locator('aside')).toContainText('视频中断')
  await expect(page.locator('html')).toHaveAttribute('data-closed', '1')
})

test('narrow layout, blocked permission, realignment and early stop', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.evaluate(() => Object.defineProperty(navigator, 'mediaDevices', {
    value: { getUserMedia: async () => { throw new DOMException('', 'NotAllowedError') } },
  }))
  await id(page, 'open').click()
  await expect(page.getByRole('alert')).toContainText('未获得相机权限')
  const frame = await useCards(page)
  await frame('blank')
  await id(page, 'open').click()
  await expect(id(page, 'start')).toBeDisabled()
  await frame('start')
  await id(page, 'start').click()
  await id(page, 'stop').click()
  await expect(page.locator('aside')).toContainText('提前停止')
  await expect(page.locator('html')).toHaveAttribute('data-closed', '1')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

async function readDownload(page: Page, suffix: string) {
  const wait = page.waitForEvent('download')
  await id(page, 'export').click()
  const file = await wait
  expect(file.suggestedFilename()).toBe('PaperNet-field-' + suffix + '.json')
  let content = ''
  for await (const chunk of await file.createReadStream()) content += chunk
  expect(content).not.toMatch(/data:|image|deviceId|userAgent|hostname|blob:|https?:/i)
  return JSON.parse(content)
}

test('five explicit camera sessions each end and detach before the next one opens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await useCards(page)
  const html = page.locator('html')
  await page.locator('[data-mode=cycles]').click()
  for (let n = 1; n <= 5; n++) {
    await id(page, 'open').click()
    await expect(page.locator('[data-mode=actions]')).toBeDisabled()
    await expect(html).toHaveAttribute('data-opened', String(n))
    await id(page, 'close').click()
    await expect(html).toHaveAttribute('data-closed', String(n))
    await expect(page.locator('video')).toHaveJSProperty('srcObject', null)
    await expect(page.locator('.cycle-log .success')).toHaveCount(n)
  }
  const r = await readDownload(page, 'cycles')
  expect(r).toMatchObject({ status: 'complete', completed: 5, source: 'unverified' })
  expect(r.rounds).toHaveLength(5)
  for (const item of r.rounds) {
    expect(item).toMatchObject({ size: '640 × 360', tracks: 1, ended: 1, aligned: true, detached: true })
    expect(item.samples).toBeGreaterThanOrEqual(3)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await id(page, 'restart').click()
  await expect(page.locator('.cycle-log .success')).toHaveCount(0)
  await expect(page.locator('[data-mode=actions]')).toBeEnabled()
})

test('late permission and an interrupted stream never add a successful cycle', async ({ page }) => {
  const change = await useCards(page)
  await change('delayed')
  await page.locator('[data-mode=cycles]').click()
  await id(page, 'open').click()
  await expect(page.locator('html')).toHaveAttribute('data-opened', '1')
  await id(page, 'stop').click()
  await page.evaluate(() => window.dispatchEvent(new Event('grant')))
  await expect(page.locator('html')).toHaveAttribute('data-closed', '1')
  expect(await readDownload(page, 'cycles')).toMatchObject({ completed: 0, status: 'interrupted' })
  await id(page, 'restart').click()
  await change('start')
  await id(page, 'open').click()
  await expect(id(page, 'close')).toBeEnabled()
  await change('disconnect')
  await expect(page.locator('aside h1')).toHaveText('测试未完成')
  await expect(page.locator('html')).toHaveAttribute('data-closed', '2')
  expect(await readDownload(page, 'cycles')).toMatchObject({ completed: 0, status: 'interrupted' })
})

test('a cancelled soak and a rotated camera each preserve an incomplete report', async ({ page }) => {
  const frame = await useCards(page)
  await page.locator('[data-mode=soak]').click()
  for (const reason of ['stopped', 'size']) {
    await id(page, 'open').click()
    await id(page, 'start').click()
    await expect(page.getByRole('timer')).toBeVisible()
    if (reason === 'stopped') await id(page, 'stop').click()
    else await frame('portrait')
    await expect(page.locator('aside h1')).toHaveText('长测未完成')
    expect(await readDownload(page, 'soak')).toMatchObject({ complete: false, status: reason, minutes: [] })
    await id(page, 'restart').click()
  }
})
