import { expect, test, type Page } from '@playwright/test'

const homeUrl = new URL('../dist/home/home.html', import.meta.url).href
const labUrl = new URL('../dist/index.html', import.meta.url).href

// The display page and the lab share no app state. The only connection is the PNG
// of the rendered card display. This synthetic video does not model a physical lens.
async function picture(display: Page) {
  const png = await display.locator('.screen-sheet .paper-stage').screenshot({ animations: 'disabled' })
  return 'data:image/png;base64,' + png.toString('base64')
}

async function syntheticInput(lab: Page, firstFrame: string) {
  await lab.addInitScript(first => {
    Object.defineProperty(navigator, 'mediaDevices', { value: {
      getUserMedia: async (constraints: MediaStreamConstraints) => {
        if (constraints.audio !== false) throw new Error('Unexpected microphone request')
        let image = new Image()
        image.src = first
        await image.decode()
        const surface = document.createElement('canvas')
        surface.width = image.naturalWidth
        surface.height = image.naturalHeight
        const ctx = surface.getContext('2d')!
        const stream = surface.captureStream(20)
        const videoTrack = stream.getVideoTracks()[0]
        const state = document.documentElement.dataset
        window.addEventListener('paper-display-update', async e => {
          const next = new Image()
          next.src = (e as CustomEvent<string>).detail
          await next.decode()
          image = next
        })
        let frames = 0
        const timer = window.setInterval(() => {
          if (videoTrack.readyState === 'ended') {
            window.clearInterval(timer)
            state.displayEnded = 'true'
            return
          }
          ctx.drawImage(image, 0, 0, surface.width, surface.height)
          state.displayFrames = String(++frames)
        }, 50)
        return stream
      },
    } })
  }, firstFrame)
}

for (const [width, height] of [[1440, 900], [390, 844]]) {
  test('synthetic display video from rendered screen cards at ' + width + 'px reaches one-move solution', async ({
    page: lab, browser,
  }) => {
    const display = await browser.newPage({ viewport: { width, height } })
    const issues: string[] = []
    for (const page of [lab, display]) {
      page.on('pageerror', e => issues.push(e.message))
      page.on('request', req => { if (/^https?:/.test(req.url())) issues.push(req.url()) })
    }
    try {
      await display.goto(homeUrl)
      await display.locator('[data-id=cards]').click()
      const card = display.locator('[data-card=A]')
      await expect(card).toHaveAttribute('aria-label', /VLAN 10/)
      await syntheticInput(lab, await picture(display))
      await lab.goto(labUrl)
      const id = (key: string) => lab.locator('[data-id=' + key + ']')
      const primary = id('primary')
      await id('live').click()
      await expect(lab.locator('footer')).toContainText('3 / 3')
      await lab.locator('[data-choice="1"]').click()
      await primary.click()
      await expect(lab.locator('aside h1')).toHaveText('Follow the frame')
      await primary.click()
      await expect(lab.locator('aside h1')).toHaveText('You got it!')
      await expect(lab.locator('[data-host=C] .forward')).toBeVisible()
      await expect(lab.locator('[data-host=B] .filtered')).toBeVisible()
      await primary.click()
      await expect(id('moves')).toHaveText('0')
      await card.click()
      await expect(card).toHaveAttribute('aria-label', /VLAN 20/)
      await lab.evaluate(frame => {
        window.dispatchEvent(new CustomEvent('paper-display-update', { detail: frame }))
      }, await picture(display))
      await expect(id('moves')).toHaveText('1')
      const frames = () => lab.evaluate(() => Number(document.documentElement.dataset.displayFrames))
      const frameAtMove = await frames()
      await expect.poll(frames).toBeGreaterThan(frameAtMove + 12)
      await expect(id('moves')).toHaveText('1')
      await expect(lab.locator('.caption')).toContainText('C → B')
      await primary.click()
      await expect(lab.locator('aside h1')).toHaveText('Optimal solution')
      await id('virtual').click()
      await expect(lab.locator('html')).toHaveAttribute('data-display-ended', 'true')
      expect(issues).toEqual([])
    } finally {
      await display.close()
    }
  })
}
