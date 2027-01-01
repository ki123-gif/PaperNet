import { test, expect } from '@playwright/test'

const home = new URL('../dist/home/home.html', import.meta.url).href

test('GitHub opens a separate tab without changing the current experiment', async ({ page, context }) => {
  const repository = 'https://github.com/ki123-gif/PaperNet'
  await context.route(repository, route => route.fulfill({ contentType: 'text/html', body: '<title>PaperNet</title>' }))
  await page.goto(home)
  await page.locator('[data-card=A]').press('ArrowRight')
  const result = page.locator('[data-id=recipients]')
  await expect(result).toHaveText('B')
  const link = page.getByRole('link', { name: /GitHub/ })
  await expect(link).toHaveAttribute('href', repository)
  await expect(link).toHaveAttribute('target', '_blank')
  const opened = context.waitForEvent('page')
  await link.click()
  const tab = await opened
  await expect(tab).toHaveURL(repository)
  await expect(tab).toHaveTitle('PaperNet')
  expect(await tab.evaluate(() => window.opener === null)).toBe(true)
  await tab.close()
  await expect(page).toHaveURL(home)
  await expect(result).toHaveText('B')
})

test('the first puzzle scans every layout, including both crowded sides, without media permission', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'mediaDevices', {
    get() { document.documentElement.dataset.unexpectedCamera = 'yes'; throw Error('No camera') }
  }))
  await page.goto(home)
  const output = page.locator('[data-id=recipients]')
  await expect(output).toHaveText('C')
  for (const [card, receivers] of [
    ['B','B + C'], ['C','B'], ['B','Nobody'], ['A','B + C'],
    ['B','C'], ['C','Nobody'], ['B','B'], ['A','C'],
  ]) {
    await page.locator('[data-card=' + card + ']').press('Enter')
    await expect(output).toHaveText(receivers)
    await expect(page.locator('.marker-count')).toHaveAttribute('data-ready','true')
  }
  await page.locator('[data-id=scan]').click()
  await expect(page.locator('.finder')).toHaveCount(3)
  await page.locator('[data-id=cover]').click()
  await expect(output).toHaveText('—')
  await expect(page.locator('.marker-count')).toContainText('2/3')
  await expect(page.locator('.main-btn')).toBeDisabled()
  await page.locator('[data-id=cover]').click()
  await expect(output).toHaveText('C')
  await page.locator('[data-card=A]').press('ArrowRight')
  await expect(output).toHaveText('B')
  await expect(page.locator('.main-btn')).toHaveAttribute('href','./PaperNet-Lab.html#campus')
  await expect(page.locator('html')).not.toHaveAttribute('data-unexpected-camera','yes')
})

test('dropping on the divider cancels, dropping in the other VLAN solves in one move', async ({ page }) => {
  await page.goto(home)
  const output = page.locator('[data-id=recipients]')
  await expect(output).toHaveText('C')
  const desk = (await page.locator('[data-id=desk]').boundingBox())!
  const a = (await page.locator('[data-card=A]').boundingBox())!
  for (const x of [.5, .85]) {
    await page.mouse.move(a.x + a.width/2, a.y + a.height/2)
    await page.mouse.down()
    await page.mouse.move(desk.x + desk.width*x, desk.y + desk.height*.3, { steps: 8 })
    await expect(output).toHaveText('—')
    await page.mouse.up()
    await expect(output).toHaveText(x === .5 ? 'C' : 'B')
    await expect(page.locator('.readout')).toContainText(x === .5 ? 'divider' : 'One move!')
  }
})

test('Chinese touch controls, reset and second screen are usable on small phones', async ({ browser }) => {
  const page = await browser.newPage({hasTouch:true, viewport:{width:320,height:568}})
  await page.goto(home)
  await page.locator('.lang').tap()
  await page.locator('[data-card=B]').tap()
  await expect(page.locator('[data-id=recipients]')).toHaveText('B + C')
  await page.locator('[data-id=reset-desk]').tap()
  await page.locator('[data-card=A]').tap()
  await expect(page.locator('.readout')).toContainText('一步成功')
  for (const [width,height] of [[320,568],[375,812],[844,390],[1440,900]]) {
    await page.setViewportSize({width,height})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await page.locator('[data-id=cards]').tap()
  await expect(page.locator('.screen-sheet')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-id=cards]')).toBeFocused()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang','zh-CN')
  await page.close()
})
