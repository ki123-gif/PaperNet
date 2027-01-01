import { expect, test, type Page } from '@playwright/test'

const home = new URL('../dist/home/home.html',import.meta.url).href
const tools = (page:Page) => ({
  id: (key:string)=>page.locator('[data-id="'+key+'"]'),
  card: (name:string)=>page.locator('[data-card="'+name+'"]'),
  step: (n:number)=>page.locator('[data-step="'+n+'"]'),
})

test('3D, scanner and paper views keep the same one-move result and keyboard focus', async ({page})=>{
  const {id,card}=tools(page)
  await page.goto(home)
  await expect(id('view-3d')).toHaveAttribute('aria-pressed','true')
  await expect(id('recipients')).toHaveText('C')
  await card('A').press('ArrowRight')
  await expect(id('recipients')).toHaveText('B')
  for(const key of ['view-paper','scan','view-3d']){
    await id(key).click()
    await expect(id(key)).toHaveAttribute('aria-pressed','true')
    await expect(id('recipients')).toHaveText('B')
    await expect(id('explanation')).toContainText('One move!')
    await expect(card('A')).toHaveAttribute('aria-label',/VLAN 20/)
  }
  await id('expand').press('Enter')
  await expect(id('expand')).toHaveAttribute('aria-pressed','true')
  await expect(page.locator('header')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(id('expand')).toHaveAttribute('aria-pressed','false')
  await expect(id('expand')).toBeFocused()
  await expect(id('recipients')).toHaveText('B')
})

test('step controls follow the real broadcast and a move ends the old trace', async ({page})=>{
  const {id,step,card}=tools(page)
  await page.goto(home)
  await id('trace').click()
  await expect(step(0)).toHaveAttribute('aria-pressed','true')
  await expect(id('explanation')).toContainText('VLAN 10')
  await step(1).click()
  await expect(id('explanation')).toContainText('skips')
  await expect(page.locator('.packet')).toHaveCount(0)
  await expect(card('B')).toContainText('Filtered')
  await step(2).click()
  await expect(id('explanation')).toContainText('forwards')
  await expect(card('C')).toContainText('Received')
  await id('broadcast').click()
  await expect(step(0)).toHaveAttribute('aria-pressed','true')
  await id('broadcast').click()
  await expect(id('broadcast')).toHaveText('Continue')
  await id('broadcast').click()
  await expect(id('broadcast')).toHaveText('Replay',{timeout:9500})
  await expect(step(2)).toHaveAttribute('aria-pressed','true')
  await card('A').click()
  await expect(id('recipients')).toHaveText('B')
  await expect(step(2)).toHaveCount(0)
  await id('trace').click()
  await step(1).click()
  await expect(card('B')).toContainText('Received')
  await step(2).click()
  await expect(card('C')).toContainText('Filtered')
  await id('end-trace').click()
  await expect(page.locator('.main-btn')).toHaveAttribute('href','./PaperNet-Lab.html#campus')
})

test('changing the motion preference preserves the lesson and stops animated packets', async ({page}) => {
  const {id,card,step}=tools(page)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto(home)
  const stills=page.locator('.stills img')
  await expect(stills.first()).toBeVisible()
  await expect(page.locator('.scene[data-ready=true]')).toHaveCount(0)
  await card('A').press('Enter')
  await expect(id('recipients')).toHaveText('B')
  await id('trace').click()
  await step(1).click()
  await expect(page.locator('.packet')).toBeHidden()
  await page.emulateMedia({reducedMotion:'no-preference'})
  await expect(page.locator('.packet')).toBeVisible()
  await expect(card('B')).toContainText('Received')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(stills.first()).toBeVisible()
  await expect(page.locator('.packet')).toBeHidden()
  await expect(id('recipients')).toHaveText('B')
  await expect(step(1)).toHaveAttribute('aria-pressed','true')
})

test('touch and drag remain usable offline without WebGL, including the crowded and covered views', async ({browser})=>{
  const page=await browser.newPage({viewport:{width:375,height:812},hasTouch:true})
  const issues:string[]=[]
  page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())})
  page.on('pageerror',e=>issues.push(e.message))
  await page.context().setOffline(true)
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{
      value(this:HTMLCanvasElement,kind:string,...args:unknown[]){
        return kind.startsWith('webgl')?null:Reflect.apply(get,this,[kind,...args])
      }
    })
  })
  const {id,card}=tools(page)
  await page.goto(home)
  await expect(page.locator('.stills img')).toHaveCount(3)
  await expect.poll(()=>page.locator('.stills img').evaluateAll(ls=>ls.every(el=>(el as HTMLImageElement).naturalWidth>0))).toBe(true)
  await card('B').tap()
  await expect(id('recipients')).toHaveText('B + C')
  await card('C').tap()
  await expect(id('recipients')).toHaveText('B')
  await id('scan').tap()
  await id('cover').tap()
  await expect(id('recipients')).toHaveText('—')
  await id('view-3d').tap()
  await expect(id('recipients')).toHaveText('B')
  await expect(page.locator('.stills')).toBeVisible()
  for (const [width,height] of [[320,568],[375,812],[844,390],[1024,768]]) {
    await page.setViewportSize({width,height})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  expect(issues).toEqual([])
  await page.close()
})
