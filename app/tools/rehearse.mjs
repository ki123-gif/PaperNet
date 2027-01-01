// Local rehearsal only. The footage comes from the built app and the synthetic test track.
import { chromium } from 'playwright'
import { useCards } from '../e2e/cards.ts'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = new URL('../../work/showcase-080/', import.meta.url)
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
// Title and end slates sit beside the functioning desk. Removing the slate
// reveals the normal interactive page in the same browser recording.
const cover = end => page.evaluate(end => {
  const board=document.querySelector('.hero')
  const card=document.createElement('div')
  card.id='cover'
  const logo=document.querySelector('.brand').cloneNode(true)
  card.innerHTML=`<style>
    body:has(#cover){background:linear-gradient(110deg,#fff,#eaf1ff 60%,#dcf8ef)}
    body:has(#cover) :is(header,footer,.copy,.tools,.links,.heading){display:none}
    body:has(#cover) .hero{height:100vh;grid-template-columns:39fr 61fr;gap:2.5%}
    body:has(#cover) .hero .pad{align-self:center}
    #cover{display:grid;gap:31px;justify-items:start;color:#132343}
    #cover .brand{font-size:86px;letter-spacing:-5px;gap:12px}
    #cover svg{width:96px}
    #cover p{font-size:45px;line-height:1.14;font-weight:640;letter-spacing:-1.75px;color:#172e52}
    #cover em{color:#2255e7;font-style:normal}
    #cover b{font-size:24px;background:#2255e7;color:#fff;padding:13px 24px;border-radius:13px}
  </style><b>${end?'Try the lab':'College/University Division'}</b>`
  card.append(logo)
  const line=document.createElement('p')
  line.innerHTML=end?'One card. <em>One move.</em>':'Turn any desk into<br/>a <em>networking lab.</em>'
  card.append(line)
  const text=document.createElement('div')
  text.style.cssText='font:700 23px Consolas;letter-spacing:1px;color:#345077'
  text.textContent=end?'ki123-gif.github.io/PaperNet/':'COSMO HACKS 2026   /   v0.8'
  card.append(text)
  board.prepend(card)
},end)
const pointer = () => page.evaluate(() => {
    const pointer = document.createElement('div')
    pointer.style.cssText = 'width:22px;height:22px;border-radius:100%;border:3px solid white;background:#2153e9;box-shadow:0 0 0 6px #2153e933,0 2px 5px #2345;position:fixed;left:-60px;top:-60px;z-index:900;pointer-events:none;transition:transform .14s'
    document.body.append(pointer)
    document.addEventListener('pointermove', e => { pointer.style.left=(e.clientX-11)+'px'; pointer.style.top=(e.clientY-11)+'px' })
    document.addEventListener('pointerdown',()=>{ pointer.style.transform='scale(1.8)'; setTimeout(()=>pointer.style.transform='',230) })
  })
try {
  await page.goto(home)
  await page.locator('.marker-count[data-ready=true]').waitFor()
  await cover(false)
  await page.screenshot({path:join(out,'title.png')})
  await pointer()
  await at(6)
  await page.locator('#cover').evaluate(el=>el.remove())
  await at(6.65)
  await click(id('broadcast'))
  await at(12)
  await click(page.locator('[data-card=B]'))
  await at(18)
  await click(id('reset-desk'))
  await at(19)
  await click(id('view-paper'))
  await at(20.8)
  await click(id('scan'))
  await at(24)
  await click(id('cover'))
  await at(28)
  await click(id('cover'))
  await at(30)
  await click(id('view-3d'))
  await at(32)
  await click(page.locator('[data-card=A]'))
  await page.locator('.solved').waitFor()
  await at(34)
  await click(id('trace'))
  await click(page.locator('[data-step="1"]'))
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
      '<div style="font-size:24px;line-height:1.5;max-width:410px"><b>Three.js + TypeScript</b><br/>Canvas marker detection and a local VLAN rules engine.<br/><br/><b>AI assistance</b><br/>ChatGPT and Codex helped plan, code, test and record the lab.</div>'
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
