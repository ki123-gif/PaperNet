import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { name, vlan } from './engine'
import { computers, origin, type Hop, type Network, type Side } from './network'
import { icons } from './models'
import box from './hardware/switch.webp?inline'

const colors = ['#2759ef','#009775','#df7b13']
const start = (el: SVGAnimateMotionElement | null) => el?.beginElement?.()
const at = (x:number,y:number):CSSProperties => ({left:x,top:y})

function Cord({ d, color, on, dim, reverse, paused, dashed=false }: {
  d:string; color:string; on:boolean; dim:boolean; reverse?:boolean; paused:boolean; dashed?:boolean
}) {
  return <g opacity={dim ? .32 : 1} fill="none" strokeLinecap="round">
    {!dashed && <>
      <path d={d} stroke="#172e5b" opacity=".16" strokeWidth={7} transform="translate(0 3)"/>
      <path d={d} stroke="#f0f5fe" strokeWidth={9}/>
    </>}
    <path d={d} stroke={color} strokeWidth={dashed ? 3 : on ? 7 : 5.6} strokeDasharray={dashed?'6 8':undefined}/>
    {!dashed && <path d={d} stroke="white" opacity=".44" strokeWidth={1.3} transform="translate(0 -1.2)" />}
    {on && !paused && <circle className="flow" r="6" fill="#fff" stroke={color} strokeWidth="3">
      <animateMotion begin="indefinite" ref={start} path={d} dur=".78s" keyPoints={reverse?'1;0':'0;1'}
        calcMode="linear" keyTimes="0;1" fill="freeze"/>
    </circle>}
  </g>
}

type Drag = { id:number; pointer:number; x:number; y:number; startX:number; startY:number; moved:boolean }
type Props = {
  net: Network; chosen: number; zh: boolean; hop?: Hop; paused: boolean; transit: boolean
  choose: (id:number)=>void; connect:(id:number, side:Side)=>void; toggleLink:()=>void
  guessing: boolean; picks: number[]; mark:(i:number)=>void; highlight?: number[]
}

export function NetBoard({net,chosen,zh,hop,paused,transit,choose,connect,toggleLink,guessing,picks,mark,highlight}:Props) {
  const tr=(en:string,cn:string)=>zh?cn:en
  const area=useRef<HTMLDivElement>(null)
  const [drag,setDrag]=useState<Drag|null>(null)
  const [{w,h},size]=useState({w:850,h:420})
  useLayoutEffect(()=>{
    const el=area.current!
    const update=()=>size({w:el.clientWidth,h:el.clientHeight})
    const observer=new ResizeObserver(update)
    observer.observe(el)
    update()
    return ()=>observer.disconnect()
  },[])
  const ids=computers(net)
  const hubSize=Math.min(w*.31,h*.58,252)
  const hubY=h*.25
  const baseY=h*.69
  const pcSize=Math.min(w*.96/ids.length,h*.454,194)
  const center=(s:number)=>w*(s===0 ? .242 : .758)
  const from=(s:number, jack:number)=>center(s)+hubSize*(-63+18*jack)/226
  const front=hubY+hubSize*26/226
  const trunkY=front+Math.min(24,w*.026)
  const trunkLeft=from(0,7), trunkRight=from(1,0)
  const trunk='M'+trunkLeft+' '+front+' Q'+trunkLeft+' '+trunkY+' '+(trunkLeft+14)+' '+trunkY+
    ' H'+(trunkRight-14)+' Q'+trunkRight+' '+trunkY+' '+trunkRight+' '+front
  const active=hop?.kind==='trunk'
  const source=origin(net)
  const hovering=drag?.moved && drag.x>=0 && drag.x<=w && drag.y>=0 && drag.y<=h
  const side=hovering ? drag!.x<w*.46 ? 0 : drag!.x>w*.54 ? 1 : -1 : null
  function point(e:PointerEvent) {
    const box=area.current!.getBoundingClientRect()
    return {x:e.clientX-box.left,y:e.clientY-box.top}
  }
  function moved(e:PointerEvent, d:Drag) {
    return d.moved || Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>6
  }
  function down(e:PointerEvent<HTMLButtonElement>, id:number) {
    if(guessing || drag || e.button!==0 || !e.isPrimary)return
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({id,pointer:e.pointerId,...point(e),startX:e.clientX,startY:e.clientY,moved:false})
  }
  function move(e:PointerEvent) {
    if(!drag || drag.pointer!==e.pointerId || !moved(e,drag))return
    setDrag({...drag,...point(e),moved:true})
  }
  function up(e:PointerEvent) {
    if(!drag || drag.pointer!==e.pointerId)return
    const {x,y}=point(e)
    if(!moved(e,drag))choose(drag.id)
    else if(x>=0&&y>=0&&x<=w&&y<=h)connect(drag.id,x<w*.46?0:x>w*.54?1:-1)
    setDrag(null)
  }
  const positions=ids.map((id,index)=>{
    const port=net.ports[id]!
    const held=drag?.id===id && drag.moved
    const x=held?drag.x:w*(index+.5)/ids.length
    const y=held?drag.y:baseY
    const peers=ids.filter(k=>net.ports[k]?.side===port.side)
    const jack=port.side===0 ? 1+peers.indexOf(id) : 7-peers.length+peers.indexOf(id)
    const sx=from(port.side,jack)
    const gap=(y-front)*.5
    const path='M'+sx+' '+front+' C'+sx+' '+(front+gap)+' '+x+' '+(y-gap)+' '+x+' '+y
    return {x,y,port,id,held,path}
  })
  return <div className={'board'+(drag?.moved?' dragging':'')} ref={area} data-id="board">
    {drag?.moved && <div className="drops" aria-hidden="true">
      <div data-over={side===0}>SW1</div><div data-over={side===-1}>×</div><div data-over={side===1}>SW2</div>
    </div>}
    {[0,1].map(s=><div key={s} className="hub" style={{...at(center(s),hubY),width:hubSize}}>
      <b style={{bottom:'67%'}}>SW{s+1}</b>
      <img src={box} draggable={false} alt=""/>
    </div>)}
    <svg className="paths" viewBox={'0 0 '+w+' '+h} aria-hidden="true">
      <g data-trunk={net.linked}>
        <Cord d={trunk} on={active&&transit} dim={!!hop&&!active} dashed={!net.linked}
          color={!net.linked?'#a4afc1':active&&transit?colors[source.group]:'#354864'} paused={paused} reverse={source.side===1}/>
      </g>
      {positions.map(({id,port,path})=>{
        if(port.side<0)return null
        const on=!!hop?.to.includes(id)
        return <g key={id} data-cord={name(id)}><Cord d={path} color={colors[port.group]} on={on} paused={paused}
          dim={!!hop&&!on} reverse={hop?.kind==='ingress'}/></g>
      })}
    </svg>
    {!drag?.moved && <button type="button" className="trunk" data-id="trunk" disabled={guessing}
      aria-pressed={net.linked} style={at(w/2,trunkY)}
      title={tr('Toggle the inter-switch link','切换交换机之间的链路')}
      aria-label={tr('Trunk link','交换机互联')} onClick={toggleLink}>
      <i/>{net.linked?'TRUNK':tr('OFF','已断开')}
    </button>}
    {positions.map(({port,id,x,y,held})=>{
      const selected=guessing?picks.includes(id):id===chosen
      const isSource=net.sender===id
      const title=name(id)+' · '+(port.side<0?tr('Unplugged','未接线'):'SW'+(port.side+1))+' · '+vlan(port.group)
      return <button type="button" key={id} data-pc={name(id)} data-source={isSource}
        className={'pc'+(selected?' selected':'')+(held?' held':'')+(port.side<0?' offline':'')}
        disabled={guessing&&isSource} aria-pressed={selected} aria-label={title}
        style={{...at(x,y),width:pcSize,'--tone':colors[port.group]} as CSSProperties}
        onPointerDown={e=>down(e,id)} onPointerMove={move} onPointerUp={up}
        onLostPointerCapture={()=>setDrag(null)} onPointerCancel={()=>setDrag(null)}
        onClick={e=>{if(guessing)mark(id);else if(!e.detail)choose(id)}}
        onKeyDown={e=>{
          if(guessing)return
          if(['ArrowLeft','ArrowRight','Delete'].includes(e.key)){
            e.preventDefault()
            connect(id,e.key==='ArrowLeft'?0:e.key==='ArrowRight'?1:-1)
          }
        }}>
        <img src={icons[id][port.group]} alt="" draggable={false}/>
        <span className="label"><b>{name(id)}</b>{port.side<0?'×':<span>VLAN </span>}{(port.group+1)*10}</span>
        {(isSource||highlight?.includes(id)||(guessing&&selected)) &&
          <span className={'flag'+(isSource?' source':'')}>{isSource?tr('Sender','发送方'):guessing?'✓':tr('Received','收到')}</span>}
      </button>
    })}
  </div>
}
