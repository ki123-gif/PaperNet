import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { makeHardware, span } from './rig'
import { members, trace, type Config } from './engine'
import { width, height, position, type Drag, type Point } from './paper'

// The same models are pre-rendered at rest for software-only devices and for
// first paint. Hit testing and cable routing always use stage coordinates.
const images=import.meta.glob<string>(['./hardware/pc[0-2]-[01].webp','./hardware/switch.webp'],{eager:true,query:'?inline',import:'default'})
export const model=(file:string)=>images['./hardware/'+file+'.webp']
export const percent=(n:number)=>n*100+'%'
export const hub={x:320,y:191,s:1.12}
const jacks=[-63,63,-9]

export function station(groups: Config, i: number) {
  const v=groups[i], group=members(groups,v), key=group.indexOf(i)
  const dense=group.length===3
  let x = 125
  if(dense) x=key===1?176:88
  const y = dense ? 95+key*119 : group.length===2 ? 118+key*186 : 214
  return {x:v?width-x:x, y, s:dense ? .68 : 1, v}
}
type Pose = ReturnType<typeof station> & {turn:number; lift:number}
type Props = {groups:Config; drag:Drag|null; hover:number; run:number; step:number; ready:boolean; solid:boolean; paused:boolean}

function renderDesk(canvas:HTMLCanvasElement, fail:()=>void) {
  const hardware=makeHardware(canvas)
  if(!hardware)return null
  const rig=hardware
  let frame=0, lastTick=0, widthUsed=0
  let current:Pose[]=[], target:Pose[]=[]
  rig.router.visible=false
  function draw(now:number) {
    frame=0
    try {
      const css=canvas.clientWidth
      if(!css || !target.length) return
      const resolution=Math.max(1,Math.min(3,css*Math.max(1.6,window.devicePixelRatio)/width))
      if(widthUsed!==resolution){
        rig.size(width,height,resolution)
        widthUsed=resolution
      }
      // Exponential easing settles quickly even after a background tab resumes.
      const rate=1-Math.exp(-Math.min(75,Math.max(12, now-lastTick))/52)
      lastTick=now
      let dirty=false
      for (const [i,p] of target.entries()){
        const c=current[i]
        for(const key of ['x','y','s','lift','turn'] as const){
          const delta=p[key]-c[key]
          const snap=Math.abs(delta)<(key==='s'||key==='turn' ? .004 : .35)
          if(!snap) dirty=true
          c[key]=snap?p[key]:c[key]+rate*delta
        }
        const station=rig.stations[i]
        station.setGroup(p.v)
        const obj=station.root
        obj.scale.setScalar(c.s)
        obj.rotation.set(0,c.turn,0)
        obj.position.set(c.x-width/2,c.lift,(c.y-height/2+33*c.s)/.6)
      }
      rig.render()
      canvas.dataset.ready='true'
      if(dirty)frame=requestAnimationFrame(draw)
    } catch { fail() }
  }
  function schedule(){ if(!frame)frame=requestAnimationFrame(draw) }
  const observer=new ResizeObserver(schedule)
  observer.observe(canvas)
  canvas.addEventListener('webglcontextlost',fail)
  return {
    update(poses:Pose[]){
      target=poses
      if(!current.length) current=poses.map(p=>({...p}))
      schedule()
    },
    dispose(){
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost',fail)
      rig.dispose()
    },
  }
}

function Machines({poses}:{poses:Pose[]}){
  const ref=useRef<HTMLCanvasElement>(null)
  const last=useRef(poses)
  const engine=useRef<ReturnType<typeof renderDesk>>(null)
  const [lost,setLost]=useState(false)
  useLayoutEffect(()=>{last.current=poses; engine.current?.update(poses)},[poses])
  useEffect(()=>{
    const canvas=ref.current
    if(!canvas || lost) return
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
    function stop(){
      engine.current?.dispose()
      engine.current=null
      if(canvas) delete canvas.dataset.ready
    }
    function start(){
      if(motion.matches) {stop();return}
      // A motion preference change can arrive before the initial timer.
      if(engine.current) return
      try {
        engine.current=renderDesk(canvas!,()=>setLost(true))
        engine.current?.update(last.current)
      } catch {setLost(true)}
    }
    // Paint the card faces immediately, then set up WebGL outside the input path.
    const timer=window.setTimeout(start,270)
    motion.addEventListener('change',start)
    return ()=>{clearTimeout(timer);motion.removeEventListener('change',start);stop()}
  },[lost])
  return <div className="models" aria-hidden="true">
    {!lost && <canvas ref={ref} className="scene" />}
    <div className="stills">
      {poses.map(({x,y,v,s,lift},i)=><img key={i} className="machine" alt="" draggable={false}
        src={model('pc'+i+'-'+v)} style={{left:percent(x/width),top:percent((y-lift*.8)/height),width:percent(span*s/width)}} />)}
    </div>
  </div>
}

const startPacket=(a:SVGElement|null)=>{
  if(a) (a as SVGAnimateMotionElement).beginElementAt?.(Number(a.dataset.delay || 0))
}

function route(i:number, at:Point, s:number) {
  const x=hub.x+jacks[i]*hub.s, y=hub.y+26.4*hub.s
  const end=at.y+28*s, d=at.x>x?1:-1
  if(end<y-12) {
    const edge=at.x+d*-70*s
    return `M${x} ${y} C${x} ${y+54} ${edge} ${y+50} ${edge} ${y-3} S${edge} ${end} ${at.x} ${end}`
  }
  const low=Math.max(y+85,end)
  return `M${x} ${y} C${x} ${low} ${x+(at.x-x)*.48} ${end+15} ${at.x} ${end}`
}

// A new SVG clock is started for each send or manual step. A filtered port
// has a physical cable but never gets a packet.
export function NetworkDesk({groups,drag,hover,run,step,ready,solid,paused}:Props) {
  const svg=useRef<SVGSVGElement>(null)
  useLayoutEffect(()=>{
    if(paused) svg.current?.pauseAnimations()
    else svg.current?.unpauseAnimations()
  },[paused])
  const events=trace(groups,0)
  const poses=groups.map((_,i)=>{
    const base=station(groups,i)
    const held=drag?.port===i
    const hot=held || (!drag && hover===i)
    const {x,y}=held && drag.moved ? drag : base
    return {...base,x,y,turn:(base.v?-1:1)*(held ? .09 : hot ? .24 : .43),lift:held?14:hot?5:0}
  })
  return <>
    <img className="hub" src={model('switch')} alt="" draggable={false}
      style={{left:percent(hub.x/width),top:percent(hub.y/height),width:percent(span*hub.s/width)}}/>
    <svg ref={svg} className="cables" viewBox="0 0 640 416" aria-hidden="true">
      {poses.map((pos,i)=>{
        const point = solid ? pos : drag?.port===i && drag.moved ? drag : position(groups,i)
        const d=route(i,point,solid?pos.s:.8)
        const col=groups[i]?'#00a381':'#255aed'
        const dark=groups[i]?'#026854':'#173eaa'
        const light=groups[i]?'#63f7da':'#97b8ff'
        const event=events[i].type
        const playing=ready && step===i
        const preview=step===-1 && !drag && ready
        const on=(playing || preview) && event!=='filtered'
        const x=hub.x+jacks[i]*hub.s, y=hub.y+26.4*hub.s
        return <g key={i} fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path d={d} stroke="#193964" strokeWidth="8" opacity=".15" transform="translate(1 4)"/>
          <path d={d} stroke={dark} strokeWidth="6.4"/>
          <path d={d} stroke={col} strokeWidth="5.5" transform="translate(0 -.6)"/>
          <path d={d} stroke={light} strokeWidth="1.45" opacity=".82" transform="translate(-.35 -1.75)"/>
          <rect x={x-6.3} y={y-2.8} width="12.6" height="12" rx="2.4" fill={dark}/>
          <rect x={x-5.4} y={y-1} width="10.8" height="8.6" rx="1.5" fill={col}/>
          {[2,5].map(n=><path key={n} d={'M'+(x-4)+' '+(y+n)+'h8'} stroke={light} opacity=".78" strokeWidth="1.2" />)}
          {on && <g className="packet" key={run+'-'+step} opacity="0">
            <animate attributeName="opacity" ref={startPacket} data-delay={preview ? (i ? 1.08 : .2) : 0}
              begin="indefinite" dur=".87s" values="0;1;1;0" keyTimes="0;0.06;0.93;1" fill="freeze"/>
            <circle r="13" fill={col} opacity=".28"/>
            <circle r="6.7" fill="#fff" stroke={dark} strokeWidth="2.5"/>
            <animateMotion begin="indefinite" data-delay={preview ? (i ? 1.08 : .2) : 0}
              ref={startPacket} path={d} dur=".87s" fill="freeze" keyPoints={i?'0;1':'1;0'} keyTimes="0;1" calcMode="linear"/>
          </g>}
        </g>
      })}
    </svg>
    {solid && <Machines poses={poses}/>}
  </>
}
