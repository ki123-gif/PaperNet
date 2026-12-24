import { test, expect } from '@playwright/test'
import { useCards } from './cards'

test('ten minutes of stationary synthetic cards, a crossing and shutdown', async ({ page, browser }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', req => {
    if (/^https?:/.test(req.url())) errors.push(req.url())
  })
  await page.goto(new URL('../dist/index.html', import.meta.url).href)
  const frame = await useCards(page)
  const primary = page.locator('[data-id=primary]')
  const moves = page.locator('[data-id=moves]')
  await page.locator('[data-id=live]').click()
  await page.locator('[data-choice="1"]').click()
  for (let i = 0; i < 3; i++) await primary.click()
  await expect(moves).toHaveText('0')
  await page.locator('.camera-meter summary').click()
  const meter = page.locator('.readings dd')
  await expect(meter).toHaveCount(5)
  console.log('Browser', browser.version(), 'Canvas stream 640x360, three markers')
  const start = Date.now()
  let previous = 0
  for (let minute = 1; minute <= 10; minute++) {
    await page.waitForTimeout(Math.max(0, start + 60000 * minute + 1200 - Date.now()))
    const data = await meter.allTextContents()
    console.log('Minute', minute, data.join(' | '))
    expect(data[1]).toBe('640 × 360')
    const samples = Number(data[4].split('/')[1])
    expect(samples).toBeGreaterThan(previous)
    previous = samples
    await expect(moves).toHaveText('0')
    await expect(primary).toBeEnabled()
  }
  await frame('moved')
  await expect(moves).toHaveText('1')
  await primary.click()
  await expect(page.locator('.success')).toBeVisible()
  await page.locator('[data-id=virtual]').click()
  await expect(page.locator('html')).toHaveAttribute('data-closed', '1')
  expect(errors).toEqual([])
})
