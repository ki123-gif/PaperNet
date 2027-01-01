// Record a working free lab offline. Add a caption strip and cursor for the recording only.
import { chromium } from 'playwright'
import { mkdtempSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../../work/',import.meta.url))
mkdirSync(root,{recursive:true})
const dir=mkdtempSync(join(root,'free-preview-'))
const browser=await chromium.launch()
const size={width:1600,height:1000}
try {
  const page=await browser.newPage({viewport:size,recordVideo:{dir,size}})
  const video=page.video()
  page.setDefaultTimeout(6000)
  await page.context().setOffline(true)
  await page.addInitScript(()=>{
    localStorage.setItem('pn-lang','zh')
    Object.defineProperty(navigator,'mediaDevices',{value:undefined})
  })
  const started=performance.now()
  await page.goto(new URL('../dist/free/free.html',import.meta.url).href)
  const id=k=>page.locator('[data-id='+k+']')
  await id('board').waitFor()
  await page.evaluate(()=>{
    const cursor=document.createElement('span')
    cursor.style.cssText='position:fixed;pointer-events:none;left:-60px;top:-60px;width:23px;height:23px;border:3px solid white;border-radius:50%;background:#2456f5;box-shadow:0 0 0 7px #2255e72f;z-index:11'
    document.body.append(cursor)
    document.addEventListener('mousemove',e=>{
      cursor.style.left=e.clientX-11+'px'
      cursor.style.top=e.clientY-11+'px'
    })
    document.addEventListener('mousedown',()=>cursor.style.transform='scale(.72)')
    document.addEventListener('mouseup',()=>cursor.style.transform='scale(1)')
    const bar=document.createElement('div')
    bar.style.cssText='position:fixed;top:0;left:0;width:100%;height:72px;padding:0 62px;background:#112844;display:flex;color:white;align-items:center;font-size:23px;gap:38px;z-index:10'
    bar.innerHTML='<b style="color:#96d4ff;font-size:20px">PaperNet 1.0 β　/　自由实验</b><span style="height:26px;border-left:1px solid #ffffff44"></span><span id="note"></span>'
    document.body.append(bar)
  })
  const note=text=>page.locator('#note').evaluate((el,s)=>el.textContent=s,text)
  const wait=ms=>page.waitForTimeout(ms)
  const button=async loc=>{
    const r=await loc.boundingBox()
    await page.mouse.move(r.x+r.width/2,r.y+r.height/2,{steps:13})
    await wait(230)
    await loc.click()
  }
  const click=k=>button(id(k))
  const select=async css=>button(page.locator(css))
  await note('问题　　A 和 C 都在 VLAN 10。它们接在不同的交换机上，C 能收到 A 的广播吗？')
  const offset=(performance.now()-started)/1000+.4
  await wait(3400)
  await click('quiz')
  await select('[data-pc=C]')
  await wait(1100)
  await note('预测　　选 C，再跟着广播帧从 SW1 走到 SW2。')
  await click('submit')
  await wait(5000)
  assert.equal(await id('recipients').innerText(),'C')
  await note('对比　　记下这次结果。保持接线不变，只取消互联链路上的 VLAN 10。')
  await click('save')
  await wait(800)
  await select('[data-allow="0"]')
  await wait(1700)
  assert.equal(await id('recipients').innerText(),'无人')
  await note('验证　　A 依然能发送，但这个广播帧无法通过互联链路。')
  await click('send')
  await wait(4050)
  await note('再试　　保留这条限制。把 C 拖到左侧，接到和 A 相同的交换机。')
  const c=await page.locator('[data-pc=C]').boundingBox()
  const box=await id('board').boundingBox()
  await page.mouse.move(c.x+c.width*.5,c.y+c.height*.5,{steps:22})
  await wait(500)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width*.24,box.y+box.height*.25,{steps:38})
  await wait(500)
  await page.mouse.up()
  await wait(1350)
  assert.equal(await id('recipients').innerText(),'C')
  assert.equal(await page.locator('[data-result=C]').getAttribute('data-reason'),'local')
  await note('结论　　C 又收到了。现在由 SW1 本机转发，无需经过互联链路。')
  await click('send')
  await wait(4350)
  const duration=(performance.now()-started)/1000-offset
  await page.close()
  const out=join(dir,'PaperNet-Free-Preview.mp4')
  execFileSync('ffmpeg',['-v','error','-n','-ss',offset.toFixed(3),'-i',await video.path(),'-t',duration.toFixed(3),'-c:v','libx264','-preset','fast','-pix_fmt','yuv420p','-crf','17','-an','-movflags','+faststart',out])
  console.log(out)
} finally {await browser.close()}
