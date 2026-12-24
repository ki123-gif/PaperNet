// Local integration check. Small DOM stubs; does not open a physical camera.
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
class Element {
  constructor(){this.children=[];this.style={};this.dataset={};this.classList={remove(){},add(){}}}
  append(e){this.children.push(e)}
  insertAdjacentHTML(_,html){this.children.push(html)}
  setAttribute(k,v){this[k]=v}
  getContext(){return {}}
  click(){if(!this.disabled)return this.onclick({detail:0})}
}
const elements=new Map()
const document={
 getElementById(id){if(!elements.has(id))elements.set(id,new Element());return elements.get(id)},
 createElement(){return new Element()}
}
const html=readFileSync(new URL('PaperNet-M0.html',import.meta.url),'utf8')
const src=html.split('<script>')[1].split('</script>')[0]
const context=vm.createContext({document,window:{addEventListener(){}},navigator:{},assert})
vm.runInContext(src,context)
await vm.runInContext(`(async()=>{
 assert.equal($('prints').children.length,3)
 for(let t=0;t<3;t++){
   assert.equal(level,t)
   assert.equal(shortest(state,level).length,1)
   $('verify').click(); assert.equal(passed,false)
   cards[shortest(state,level)[0]].click()
   $('verify').click();assert.equal(passed,true);assert.equal(moves,1)
   $('verify').click()
 }
 assert.equal(level,0)
 await $('cam').click()
 assert.ok($('hint').textContent.includes('虚拟桌面'))
 assert.equal($('verify').disabled,false)
})()`,context)
console.log('3 challenges, print count, no-camera fallback: pass')

