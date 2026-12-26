import { expect, test } from '@playwright/test'

const url = new URL('../dist/index.html', import.meta.url).href

test('camera entry waits for a click and a denial leaves the virtual puzzle ready', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: {
      getUserMedia: async () => {
        document.body.dataset.cameraRequested = 'true'
        throw new DOMException('No camera', 'NotAllowedError')
      }
    } })
  })
  await page.goto(url + '#camera')
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.locator('body')).not.toHaveAttribute('data-camera-requested')
  await page.getByRole('button', {name:'Start camera'}).click()
  await expect(page.locator('.notice')).toContainText('Camera unavailable')
  await expect(page.locator('body')).toHaveAttribute('data-camera-requested', 'true')
  await expect(page.locator('aside h1')).toHaveText('Who gets the frame?')
})

test('campus sender, isolation, help, undo, replay and cases', async ({ page }) => {
  await page.goto(url)
  const id = (key: string) => page.locator('[data-id=' + key + ']')
  const host = (key: string) => page.locator('[data-host=' + key + ']')
  const verify = () => id('primary').click()
  const probe = page.locator('.probe')
  await id('campus').click()
  await expect(probe.locator('strong')).toHaveText('E')
  await probe.locator('select').selectOption('4')
  await expect(probe.locator('strong')).toHaveText('B')
  await page.locator('.replay').click()
  await expect(host('E').locator('.event.ingress')).toBeVisible()
  await verify()
  await expect(id('moves')).toHaveText('0')
  await verify()
  await expect(page.locator('.alert')).toContainText('Teacher')
  await id('hint').click()
  await id('hint').click()
  await expect(page.locator('.alert')).toContainText('VLAN')
  await host('B').press('ArrowRight')
  await expect(probe.locator('strong')).toHaveText('Nobody')
  await id('undo').click()
  await expect(probe.locator('strong')).toHaveText('B')
  await host('B').press('ArrowRight')
  await host('D').press('ArrowRight')
  await expect(page.locator('.policy-row[data-ok=true]')).toHaveCount(3)
  await verify()
  await expect(page.locator('h1').first()).toHaveText('Optimal solution')
  await id('review-moves').click()
  await page.getByRole('button', { name: 'Previous step' }).click()
  await expect(page.locator('.step-summary')).toContainText('Grade server')
  await page.keyboard.press('Escape')
  await verify()
  await expect(page.locator('.kicker')).toContainText('2 / 3')
  for (const [key, action] of [['B','ArrowLeft'],['D','ArrowRight'],['E','ArrowLeft']])
    await host(key).press(action)
  await verify()
  await expect(page.locator('.success')).toBeVisible()
  await verify()
  await expect(page.locator('.kicker')).toContainText('3 / 3')
  await host('A').press('ArrowRight')
  await host('B').press('ArrowRight')
  await host('E').press('ArrowLeft')
  await verify()
  await expect(page.locator('.success')).toBeVisible()
  await verify()
  await expect(id('learn')).toHaveAttribute('aria-current', 'page')
})

test('direct campus entry, tap, drag, reload, phone and Chinese', async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 375, height: 812 } })
  await page.goto(url + '#campus')
  await page.locator('[data-id=language]').tap()
  await expect(page.locator('.policy')).toContainText('成绩服务器')
  await page.locator('[data-host=B]').tap()
  const box = (await page.locator('.surface').boundingBox())!
  await page.locator('[data-host=D]').dragTo(page.locator('.surface'), {
    targetPosition: { x: box.width / 2, y: box.height * 0.82 },
  })
  await expect(page.locator('[data-id=moves]')).toHaveText('2')
  await page.locator('[data-id=primary]').tap()
  await expect(page.locator('aside h1')).toHaveText('最优解')
  await page.reload()
  await expect(page.locator('[data-id=moves]')).toHaveText('0')
  for (const width of [320,375,390,568,680,768,844,1024,1440]) {
    await page.setViewportSize({ width, height: 812 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await page.close()
})
