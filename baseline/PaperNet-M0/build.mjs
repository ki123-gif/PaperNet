import {readFileSync,writeFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const code=['core.ts','vision.ts'].map(name=>stripTypeScriptTypes(read(name).replace(/^export .*/gm,''),{mode:'strip'})).join('\n')+'\n'+read('ui.js')
writeFileSync(new URL('PaperNet-M0.html',import.meta.url),read('index.template.html').replace('/*APP*/',()=>code))

