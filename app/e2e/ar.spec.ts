import { test, expect, type Page } from '@playwright/test'
import { useCards } from './cards'

const url = new URL('../dist/ar/ar.html',import.meta.url).href
const id = (page:Page,key:string)=>page.locator('[data-id="'+key+'"]')
const issueLog = new WeakMap<Page,string[]>()
test.beforeEach(async({ page })=>{
  const issues:string[]=[]
  page.on('pageerror',e=>issues.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url())) issues.push(r.url())})
  issueLog.set(page,issues)
  await page.context().setOffline(true)
})
test.afterEach(({page})=>expect(issueLog.get(page)).toEqual([]))

test('offline AR reads printed pixels without camera permission, suspends on loss and resumes with the right group',async({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'mediaDevices',{get(){
      document.documentElement.dataset.opened='unexpected'
      throw Error('no camera')
    }})
  })
  await page.goto(url)
  const button=(key:string)=>id(page,key)
  const card=page.locator('[data-card=A]')
  await expect(button('receivers')).toHaveText('C')
  await expect(button('stable')).toHaveText('3/3')
  const angle=await button('angle').innerText()
  await button('rotate').click()
  await expect(button('angle')).not.toHaveText(angle)
  await expect(button('stable')).toHaveText('3/3')
  const size=parseFloat(await button('size').innerText())
  await button('zoom').click()
  await expect.poll(async()=>parseFloat(await button('size').innerText())).toBeLessThan(size)
  await expect(button('receivers')).toHaveText('C')
  await button('raw').click()
  await expect(page.locator('polygon')).toHaveCount(3)
  await button('raw').click()
  await button('send').click()
  await expect(button('feedback')).toContainText('A sends')
  await button('cover').click()
  await expect(button('receivers')).toHaveText('—')
  await expect(button('send')).toBeDisabled()
  await expect(page.locator('[data-marker=A]')).toHaveCount(0)
  await button('cover').click()
  await expect(button('receivers')).toHaveText('C')
  await card.press('ArrowRight')
  await expect(button('receivers')).toHaveText('B')
  await expect(button('feedback')).toContainText('Solved')
  await button('send').click()
  await expect(button('feedback')).toContainText('C is in another VLAN')
  await expect(page.locator('html')).not.toHaveAttribute('data-opened','unexpected')
})

test('AR input tracks real stream events with synthetic pixels, forgets stale poses and releases the track',async({page})=>{
  await page.goto(url)
  const fixture=await useCards(page)
  await id(page,'camera').click()
  const to=id(page,'receivers')
  await expect(id(page,'source')).toContainText('Live camera')
  await expect(to).toHaveText('C')
  await fixture('portrait')
  await expect.poll(()=>page.locator('.stage').evaluate(el=>el.clientWidth/el.clientHeight)).toBeCloseTo(.5625,1)
  await expect(to).toHaveText('C')
  await fixture('moved')
  await expect(to).toHaveText('B')
  await fixture('missing')
  await expect(to).toHaveText('—')
  await expect(page.locator('[data-marker=C]')).toHaveCount(0)
  await fixture('duplicate')
  await expect(id(page,'feedback')).toContainText('duplicate')
  await fixture('normal')
  await expect(to).toHaveText('C')
  await fixture('frozen')
  await expect(id(page,'feedback')).toContainText('Video paused')
  await expect(page.locator('[data-marker]')).toHaveCount(0)
  await fixture('normal')
  await expect(to).toHaveText('C')
  await id(page,'practice').click()
  await expect(page.locator('html')).toHaveAttribute('data-ended','yes')
  await expect(page.locator('video')).toBeHidden()
  await expect(to).toHaveText('C')
})

test('AR drag rejects the divider and accepts a drop in another zone even without WebGL',async({page})=>{
  await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{value(this:HTMLCanvasElement,kind:string,...args:unknown[]){
      return kind.startsWith('webgl')?null:Reflect.apply(get,this,[kind,...args])
    }})
  })
  await page.goto(url)
  await expect(id(page,'renderer')).toHaveText('Labels only')
  const drag=async (x:number)=>{
    const stage=(await page.locator('.stage').boundingBox())!
    const a=(await page.locator('[data-card=A]').boundingBox())!
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2)
    await page.mouse.down()
    await page.mouse.move(stage.x+x*stage.width,a.y+a.height/2,{steps:5})
    await page.mouse.up()
  }
  await drag(.5)
  await expect(id(page,'receivers')).toHaveText('C')
  await expect(id(page,'feedback')).toContainText('center line')
  await drag(.78)
  await expect(id(page,'receivers')).toHaveText('B')
  await id(page,'reset').click()
  await expect(id(page,'receivers')).toHaveText('C')
})

test('touch targets and localized camera failure stay usable on phones',async({browser})=>{
  const page=await browser.newPage({hasTouch:true,viewport:{width:375,height:812}})
  await page.addInitScript(()=>Object.defineProperty(navigator,'mediaDevices',{value:{
    getUserMedia:async()=>{throw new DOMException('blocked','NotAllowedError')}
  }}))
  await page.goto(url)
  await page.locator('.language').tap()
  await id(page,'camera').tap()
  await expect(page.getByRole('alert')).toContainText('相机不可用')
  await expect(id(page,'source')).toContainText('模拟画面')
  await page.locator('[data-card=A]').tap()
  await expect(id(page,'receivers')).toHaveText('B')
  for(const [width,height] of [[320,568],[375,812],[812,375],[1024,768]]){
    await page.setViewportSize({width,height})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await page.close()
})
