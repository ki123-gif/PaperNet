import { cell, inspectFrame, type Pt } from './vision'
import { focal } from './pose'
import { name } from './engine'

export const W=640, H=448
export type Paper = { zone: number; angle: number; zoom: number; covered: boolean }
export const initialCards = (): Paper[] => [0,1,0].map((zone,i)=>({
  zone, angle: [-12,13,-6][i], zoom:1, covered:false,
}))
export type Dragging = Pt & { id:number; pointer:number; start:Pt; moved:boolean }
export function placement(cards: Paper[], i:number){
  const side=cards[i].zone
  const row=cards.filter(card=>card.zone===side)
  const index=row.indexOf(cards[i])
  const many=row.length===3
  return {
    x:side ? 501 : 139,
    y:many ? 110+128*index : row.length===1 ? 236 : 145+185*index,
    size:(many ? 76 : 107)*cards[i].zoom,
  }
}

// A synthetic tabletop, built locally. The detector sees its rendered pixels
// before the wires, labels, tracking guides and WebGL layer are composited.
function desk(c:CanvasRenderingContext2D) {
  const g=c.createLinearGradient(0,0,W,H)
  g.addColorStop(0,'#efdcc2')
  g.addColorStop(.38,'#e7c8a1')
  g.addColorStop(1,'#c2956f')
  c.fillStyle=g
  c.fillRect(0,0,W,H)
  let seed=27
  const random=()=>((seed=(seed*16807)%2147483647)/2147483647)
  for(let i=0;i<2300;i++){
    const y=random()*H, x=random()*W-250
    c.strokeStyle=i%3===0 ? 'rgba(98,50,20,.062)' : 'rgba(255,246,220,.12)'
    c.lineWidth=random()*.8+.22
    c.beginPath()
    c.moveTo(x,y)
    c.bezierCurveTo(x+100,y-4*random(),x+160,y+3*random(),x+300,y+random())
    c.stroke()
  }
  // A faint printed dot grid and two edge stripes on the practice mat.
  c.save()
  c.shadowColor='#44220249'; c.shadowBlur=14; c.shadowOffsetY=4
  c.fillStyle='rgba(255,254,246,.67)'
  c.beginPath(); c.roundRect(16,14,W-32,H-28,13); c.fill()
  c.restore()
  c.fillStyle='#90643635'
  for(let y=30;y<H-20;y+=12)for(let x=32;x<W-20;x+=12)c.fillRect(x,y,1.05,1.05)
  c.strokeStyle='rgba(255,255,255,.72)'
  c.lineWidth=1
  c.beginPath(); c.roundRect(16,14,W-32,H-28,13); c.stroke()
}

export function drawPractice(canvas:HTMLCanvasElement,cards:Paper[],drag:Dragging|null,mat:HTMLCanvasElement){
  if(!mat.width || mat.width!==canvas.width){
    mat.width=canvas.width
    mat.height=canvas.height
    const c=mat.getContext('2d')!
    c.scale(canvas.width/W,canvas.height/H)
    desk(c)
  }
  const c=canvas.getContext('2d')!
  c.setTransform(1,0,0,1,0,0)
  c.drawImage(mat,0,0)
  c.scale(canvas.width/W,canvas.height/H)
  for(const i of [0,1,2].sort((a,b)=>Number(a===drag?.id)-Number(b===drag?.id))){
    const p=cards[i], base=placement(cards,i)
    const {x,y}=drag?.id===i && drag.moved ? drag : base
    const t=p.angle*Math.PI/180
    // A square seen by a pinhole camera at an oblique angle.
    function project(u:number,v:number) {
      const x1=(u*Math.cos(t)-v*Math.sin(t))*base.size
      const y1=(u*Math.sin(t)+v*Math.cos(t))*base.size
      const scale=1/(1-y1*.63/focal(W,H))
      return {x:W/2+(x-W/2+x1)*scale, y:H/2+(y-H/2+y1*.7766)*scale}
    }
    function patch(x0:number,y0:number,x1:number,y1:number,color:string) {
      c.beginPath()
      ;[project(x0,y0),project(x1,y0),project(x1,y1),project(x0,y1)].forEach(({x,y},i)=>{
        if(i)c.lineTo(x,y)
        else c.moveTo(x,y)
      })
      c.closePath(); c.fillStyle=color; c.fill()
    }
    c.save()
    c.shadowColor='#512d1560'; c.shadowBlur=17; c.shadowOffsetY=10; c.shadowOffsetX=4
    patch(-.63,-.63,.63,.66,'#cfc5ba')
    c.restore()
    patch(-.63,-.65,.63,.64,'#fff')
    patch(-.5,-.5,.5,.5,'#17253a')
    for(let r=1;r<5;r++)for(let col=1;col<5;col++){
      if(cell(i,col,r))patch(col/6-.501,r/6-.501,(col+1)/6-.499,(r+1)/6-.499,'#fff')
    }
    if(p.covered){
      c.save()
      c.translate(x,y); c.rotate(-.1)
      c.shadowColor='#662e1244'; c.shadowBlur=9; c.shadowOffsetY=5
      c.fillStyle='#ffcd66'; c.fillRect(-base.size*.68,-base.size*.23,base.size*1.36,base.size*.46)
      c.shadowBlur=0; c.shadowOffsetY=0; c.fillStyle='#6f4505'
      c.textAlign='center'; c.font='bold 17px Arial'
      c.fillText(name(i)+'  ×',0,6)
      c.restore()
    }
  }
}

export function readPractice(canvas: HTMLCanvasElement, buf: HTMLCanvasElement) {
  if(buf.width!==W || buf.height!==H) {buf.width=W;buf.height=H}
  const ctx=buf.getContext('2d',{willReadFrequently:true})!
  ctx.drawImage(canvas,0,0,W,H)
  return inspectFrame(ctx.getImageData(0,0,W,H))
}
