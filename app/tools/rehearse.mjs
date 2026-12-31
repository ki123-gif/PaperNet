// Local rehearsal only. The footage comes from the built app and the synthetic test track.
import { chromium } from 'playwright'
import { useCards } from '../e2e/cards.ts'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = new URL('../../work/showcase-070/', import.meta.url)
const out = fileURLToPath(root)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch()
const size = { width: 1440, height: 810 }
const ctx = await browser.newContext({ viewport: size, recordVideo: { dir: out, size } })
const began = performance.now()
const page = await ctx.newPage()
page.setDefaultTimeout(5000)
const video = page.video()
const id = key => page.locator('[data-id='+key+']')
const host = key => page.locator('[data-host='+key+']')
const wait = ms => page.waitForTimeout(ms)
const at = sec => { console.log(sec,Math.round((performance.now()-began)/1000)); return wait(Math.max(0, (sec + 3) * 1000 - (performance.now() - began))) }
const home = new URL('../dist/home/home.html',import.meta.url).href
const lab = new URL('../dist/index.html',import.meta.url).href
async function click(loc) {
  await loc.scrollIntoViewIfNeeded()
  const r = await loc.boundingBox()
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2, { steps: 12 })
  await wait(250)
  await loc.click()
}
const primary = () => click(id('primary'))
const cover = end => page.evaluate(end => {
  const card = document.createElement('div')
  card.id = 'cover'
  card.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-content:center;justify-items:center;gap:28px;background:radial-gradient(circle at 20% 15%,#dceaff,transparent 52%),radial-gradient(circle at 89% 90%,#cff5e8,transparent 46%),#f6f9ff;color:#122947;font-family:Segoe UI, sans-serif'
  card.innerHTML = '<div style="font-size:23px;letter-spacing:4px;font-weight:700;color:#3359b5">COSMO HACKS 2026</div>'+
   '<div style="display:flex;align-items:center;gap:24px;font-size:114px;line-height:1.25;font-weight:750;letter-spacing:-6px"><svg viewBox="0 0 42 36" width="132"><path fill="#244fea" d="M2 31 9 3l14 10L38 2l2 30-18-7z"/><path fill="#719afa" d="M9 3l14 10-21 18z"/><path fill="#1439ba" d="M23 13l15-11-16 23L2 31z"/></svg>PaperNet</div>'+
   '<div style="font-size:39px;margin-bottom:28px">Turn any desk into a networking lab.</div>'+
   '<div style="font-size:32px;border-radius:42px;background:#2153e9;color:#fff;padding:14px 38px;font-weight:600">'+
    (end ? 'ki123-gif.github.io/PaperNet/' : 'College/University Division')+'</div>'
  document.body.append(card)
}, end)
const pointer = () => page.evaluate(() => {
    const pointer = document.createElement('div')
    pointer.style.cssText = 'width:22px;height:22px;border-radius:100%;border:3px solid white;background:#2153e9;box-shadow:0 0 0 6px #2153e933,0 2px 5px #2345;position:fixed;left:-60px;top:-60px;z-index:900;pointer-events:none;transition:transform .14s'
    document.body.append(pointer)
    document.addEventListener('pointermove', e => { pointer.style.left=(e.clientX-11)+'px'; pointer.style.top=(e.clientY-11)+'px' })
    document.addEventListener('pointerdown',()=>{ pointer.style.transform='scale(1.8)'; setTimeout(()=>pointer.style.transform='',230) })
  })
try {
  await page.goto(home)
  await cover(false)
  await pointer()
  await at(6)
  await page.locator('#cover').evaluate(el=>el.remove())
  await at(12)
  await click(page.locator('[data-card=B]'))
  await at(18)
  await click(id('reset-desk'))
  await at(20)
  await click(id('scan'))
  await at(24)
  await click(id('cover'))
  await at(28)
  await click(id('cover'))
  await at(30)
  await click(id('scan'))
  await at(32)
  await click(page.locator('[data-card=A]'))
  await page.locator('.solved').waitFor()
  await at(37)
  await click(id('cards'))
  await at(42)
  await page.goto(lab)
  const fixture = await useCards(page)
  await pointer()
  await page.evaluate(() => {
    const badge = document.createElement('div')
    badge.id = 'fixture'
    badge.style.cssText = 'position:fixed;top:14px;left:210px;padding:11px 15px;background:#793c00;color:#fff;font-weight:700;letter-spacing:.6px;border-radius:9px;z-index:120'
    badge.textContent='SYNTHETIC CAMERA INPUT'
    document.body.append(badge)
  })
  await click(id('live'))
  await page.locator('footer').getByText('3 / 3 cards').waitFor()
  await at(46)
  await click(page.locator('[data-choice="1"]'))
  await primary()
  await at(51)
  await primary()
  await at(54)
  await fixture('moved')
  await at(57)
  await primary()
  await page.locator('.success').waitFor()
  await at(61)
  await click(id('virtual'))
  await page.locator('#fixture').evaluate(el=>el.remove())
  await click(id('campus'))
  await at(65)
  await click(page.locator('.replay'))
  await at(72)
  await click(id('preview-move'))
  await at(79)
  await click(id('preview-alternative'))
  await at(85)
  await click(id('apply-preview'))
  await at(89)
  await click(host('B'))
  await at(93)
  await primary()
  await page.locator('.success').waitFor()
  await at(97)
  await click(id('review-moves'))
  await at(100)
  await click(id('compare-routes'))
  await id('routes-view').waitFor()
  await at(110)
  await page.keyboard.press('Escape')
  await click(id('self-check'))
  await at(115)
  await click(id('begin'))
  await at(118)
  await click(page.locator('[data-receiver=C]'))
  await at(120)
  await click(page.locator('[data-port=A]'))
  await at(123)
  await page.goto(new URL('../dist/report/report.html',import.meta.url).href)
  await page.getByText('English',{exact:true}).click()
  await at(130)
  await page.goto(home)
  await page.evaluate(() => {
    const copy = document.querySelector('.copy')
    copy.innerHTML = '<div class="eyebrow">BUILD NOTES</div><h1 style="font-size:56px">Behind<br/><em>PaperNet.</em></h1>' +
      '<div style="font-size:24px;line-height:1.5;max-width:410px"><b>React + TypeScript</b><br/>Canvas marker detection and a local VLAN rules engine.<br/><br/><b>AI assistance</b><br/>ChatGPT and Codex helped plan, code, test and record the lab.</div>'
  })
  await at(142)
  await cover(true)
  await at(152)
  await page.close()
  await ctx.close()
  await video.saveAs(join(out, 'showcase.webm'))
  console.log('Recording saved in', out)
} finally {
  await browser.close()
}
