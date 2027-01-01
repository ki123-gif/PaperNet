// Regenerate offline previews for browsers without WebGL2. No input images or network assets.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'

const output = new URL('../src/hardware/',import.meta.url)
mkdirSync(output,{recursive:true})
const server = await createServer({configFile:false,server:{host:'127.0.0.1',port:5285,open:false}})
await server.listen()
const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
  const page = await browser.newPage()
  page.on('pageerror',e=>console.error(e))
  await page.goto(server.resolvedUrls.local[0]+'src/rig.ts')
  const images=await page.evaluate(async()=>{
    const {makeHardware,span}=await import('/src/rig.ts')
    const canvas=document.createElement('canvas')
    const rig=makeHardware(canvas,true)
    if(!rig) throw Error('WebGL2 required for asset generation')
    const files={}
    rig.size(span,span,2.5)
    const render=name=>{
      rig.render()
      files[name]=canvas.toDataURL('image/webp',.955).split(',')[1]
    }
    rig.stations.forEach(({root})=>root.visible=false)
    rig.router.position.z=13/.6
    render('switch')
    rig.router.visible=false
    rig.stations.forEach(({root,setGroup},i)=>{
      root.visible=true
      root.position.z=33/.6
      for(const side of [0,1,2]){
        rig.size(span,span,i<3 && side<2 ? 2.5 : 1.5)
        root.rotation.y=side===0 ? .43 : side===1 ? -.43 : -.12
        setGroup(side)
        render('pc'+i+'-'+side)
      }
      root.visible=false
    })
    rig.dispose()
    return files
  })
  for (const [name,src] of Object.entries(images)) {
    const bytes=Buffer.from(src,'base64')
    if(bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid image')
    writeFileSync(new URL(name+'.webp',output),bytes)
    console.log(name,bytes.length)
  }
} finally {
  await browser.close()
  await server.close()
}
