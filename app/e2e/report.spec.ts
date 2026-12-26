import { test, expect } from '@playwright/test'
import { assess, studyCsv } from '../src/study'

const file = (name: string, text: string) => ({ name, text })
const csv = studyCsv({
  before: assess('I', [], 1, 48),
  practice: { seconds: 602, solved: 4, usedHint: true },
  after: assess('II', [0], 1, 32)
}, 'explain')

test('private classroom summary, validation, duplicate check, optional counts and print', async ({ page }) => {
  const requests:string[] = []
  page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()) })
  await page.goto(new URL('../dist/report/report.html', import.meta.url).href)
  const choose = page.locator('[type=file]')
  const select = (files: ReturnType<typeof file>[]) =>
    choose.evaluate((input: HTMLInputElement, items) => {
      const transfer = new DataTransfer()
      for (const f of items) transfer.items.add(new File([f.text], f.name, { type: 'text/csv' }))
      input.files = transfer.files
      input.dispatchEvent(new Event('change', { bubbles: true }))
    }, files)
  const save = page.locator('article button')
  const good = file('anonymous.csv', csv)
  await expect(page.locator('article')).toHaveCount(0)
  await select([good, file('copy.csv', csv)])
  await expect(page.locator('.warning')).toContainText('1')
  await expect(save).toBeDisabled()
  await page.locator('[type=checkbox]').check()
  await expect(page.locator('.bar b').first()).toHaveText('0/2')
  await expect(page.locator('.bar b').nth(1)).toHaveText('2/2')
  await expect(page.locator('.changes b').first()).toHaveText('2')
  await page.locator('.oral input').first().fill('3')
  await expect(save).toBeDisabled()
  await page.locator('.oral input').first().fill('0')
  await expect(save).toBeEnabled()
  await page.getByText('English', { exact:true }).click()
  await page.setViewportSize({ width: 375, height: 812 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.oral b').first()).toHaveText('0/2')
  await expect(page.locator('.oral b').last()).toHaveText('Unmeasured')
  await expect(choose).toBeHidden()
  await page.emulateMedia({ media: 'screen' })
  await select([good, file('bad.csv', csv.replace('pre_form', 'private'))])
  await expect(page.getByRole('alert')).toContainText('File 2')
  await expect(page.locator('article')).toHaveCount(0)
  await select([good])
  await expect(page.locator('.topline')).toContainText('1 record')
  await expect(page.locator('.oral input').first()).toHaveValue('')
  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(page.locator('article')).toHaveCount(0)
  expect(requests).toEqual([])
})
