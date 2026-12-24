import assert from 'node:assert/strict'
import {cell,detect} from './vision.ts'
import {shortest,links,solved} from './core.ts'
let cases=0
for(let state=0;state<8;state++)for(let goal=0;goal<3;goal++){
 const ref=['AB','AC','BC'].map(pair=>new Set([...pair].map(c=>state & (1<<(c.charCodeAt(0)-65))?10:20)).size===1)
 assert.deepEqual(links(state),ref)
 const steps=shortest(state,goal)
 assert.equal(steps.length,ref[goal]&&ref.filter(Boolean).length===1?0:1)
 assert.ok(solved(steps.reduce((s,i)=>s^(1<<i),state),goal))
 cases++
}
console.log(cases,'logic cases')
function synthetic(angle,size,tilt,light,noise){
 const w=640,h=360,data=new Uint8ClampedArray(w*h*4)
 let seed=100
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const id=Math.min(2,Math.floor(x/213)),dx=x-110-210*id,dy=y-160-20*id,
  a=angle+id*1.6,c=Math.cos(a),s=Math.sin(a)
  const uy=(dy*c-dx*s)/(size*tilt),ux=(dx*c+dy*s)/size/(1+uy*.28)
  const i=Math.floor((ux+.5)*6),j=Math.floor((uy+.5)*6)
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const value=(i<0||j<0||i>5||j>5?210:cell(id,i,j)?245:22)*light+noise*(seed/2**32-.5)
  const k=(y*w+x)*4;data[k]=data[k+1]=data[k+2]=value;data[k+3]=255
 }
 return detect({data,width:w,height:h})
}
let correct=0,total=0
for(const size of [48,78,116])for(const tilt of [.75,1])for(let i=0;i<12;i++){
 const angle=i*Math.PI/6
 synthetic(angle,size,tilt,i%2?.55:1,24).forEach((p,id)=>{
   total++
   if(p&&Math.abs(p.x*640-110-210*id)<7&&Math.abs(p.y*360-160-20*id)<7&&Math.cos(p.angle-angle-id*1.6)>.97)correct++
 })
}
console.log(correct,'/',total,'synthetic marker matches with angle and position')
assert.equal(correct,total)
assert.ok(!detect({data:new Uint8ClampedArray(160*90*4),width:160,height:90}).some(Boolean))

