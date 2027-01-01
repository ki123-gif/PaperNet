// Record the working sample desk offline. Never ask for camera access.
import { chromium } from 'playwright'
import { mkdtempSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../../work/',import.meta.url))
mkdirSync(root,{recursive:true})
const dir=mkdtempSync(join(root,'ar-preview-'))
const browser=await chromium.launch()
const size={width:1440,height:960}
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
  await page.goto(new URL('../dist/ar/ar.html',import.meta.url).href)
  const id=k=>page.locator('[data-id='+k+']')
  await page.locator('.ar-models[data-models="0,1,2"]').waitFor()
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
    bar.style.cssText='position:fixed;bottom:0;left:0;width:100%;height:77px;padding:0 62px;background:#112844;display:flex;color:white;align-items:center;font-size:23px;gap:38px;z-index:10'
    bar.innerHTML='<b style="color:#96d4ff;font-size:20px">PaperNet 0.9 β　/　模拟纸卡</b><span style="height:26px;border-left:1px solid #ffffff44"></span><span id="note"></span>'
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
  await note('起点　　A 和 C 在同一个 VLAN。谁能收到 A 的广播？')
  const offset=(performance.now()-started)/1000+.4
  await wait(2400)
  await click('send')
  await wait(3500)
  await note('识别　　从每张纸卡的图案读取身份和四个角的位置。')
  await click('raw')
  await wait(2200)
  await note('旋转　　A 的角度变了，但它依然在 VLAN 10。')
  await click('rotate')
  await wait(1200)
  await click('raw')
  await wait(2100)
  assert.equal(await id('receivers').innerText(),'C')
  await note('遮挡　　看不全三张卡时，系统暂停判断。')
  await button(page.locator('[data-select=C]'))
  await click('cover')
  await wait(2600)
  assert.equal(await id('receivers').innerText(),'—')
  await note('恢复　　三张卡连续三次稳定识别后，重新计算接收方。')
  await click('cover')
  await wait(2400)
  await note('移动　　把 A 拖到右边，让它和 B 同组。')
  const a=await page.locator('[data-card=A]').boundingBox()
  const box=await page.locator('.stage').boundingBox()
  await page.mouse.move(a.x+a.width*.5,a.y+a.height*.5,{steps:15})
  await wait(350)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width*.78,box.y+box.height*.31,{steps:28})
  await page.mouse.up()
  await wait(1500)
  assert.equal(await id('receivers').innerText(),'B')
  await note('验证　　现在只有 B 收到广播，C 已隔离。')
  await click('send')
  await wait(4800)
  const duration=(performance.now()-started)/1000-offset
  await page.close()
  const out=join(dir,'PaperNet-AR-Preview.mp4')
  execFileSync('ffmpeg',['-v','error','-n','-ss',offset.toFixed(3),'-i',await video.path(),'-t',duration.toFixed(3),'-c:v','libx264','-preset','fast','-pix_fmt','yuv420p','-crf','17','-an','-movflags','+faststart',out])
  console.log(out)
} finally {await browser.close()}
