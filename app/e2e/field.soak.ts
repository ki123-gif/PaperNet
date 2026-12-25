import { expect, test } from '@playwright/test'
import { useCards } from './cards'

test('ten real minutes on the operator page with synthetic cards', async ({ page, browser }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()) })
  await page.goto(new URL('../dist/field/field.html', import.meta.url).href)
  await useCards(page)
  const id = (key: string) => page.locator('[data-id="' + key + '"]')
  await page.locator('[data-mode=soak]').click()
  await id('open').click()
  await id('start').click()
  console.log('Browser', browser.version(), 'Synthetic input 640x360')
  const start = Date.now()
  await expect(page.getByRole('timer')).toBeVisible()
  for (let i = 1; i <= 10; i++) {
    await expect(page.locator('.minute-strip .ok')).toHaveCount(i, { timeout: 65000 })
    console.log('Minute', i, await page.locator('.minute-log tbody tr').nth(i - 1).allTextContents())
  }
  expect(Date.now() - start).toBeGreaterThanOrEqual(599500)
  await expect(page.locator('html')).toHaveAttribute('data-closed', '1')
  const download = page.waitForEvent('download')
  await id('export').click()
  let text = ''
  for await (const chunk of await (await download).createReadStream()) text += chunk
  const r = JSON.parse(text)
  expect(r.complete).toBe(true)
  expect(r.source).toBe('unverified')
  expect(r.total.seconds).toBeGreaterThanOrEqual(600)
  expect(r.total.moves).toBe(0)
  expect(r.minutes).toHaveLength(10)
  expect(r.minutes.reduce((n: number, m: { samples: number }) => n + m.samples, 0)).toBe(r.total.samples)
  expect(r.total.samples).toBe(r.total.allThree)
  console.log('Operator report', JSON.stringify(r))
  expect(errors).toEqual([])
})
