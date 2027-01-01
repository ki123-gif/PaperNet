import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { name, names, recipients, trace, vlan } from './engine'
import { accepted, blankTracking, track, type Track } from './tracking'
import { useCameraFeed } from './camera'
import { useFullscreen } from './fullscreen'
import { ARScene } from './ARScene'
import { W, H, initialCards, placement, drawPractice, readPractice, type Dragging, type Paper } from './arPractice'
import hub from './hardware/switch.webp?inline'
import './ar.css'

const glyphs = {
  camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  cube:'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M7 5l9 5',
  expand:'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',
  shrink:'M10 4v6H4m16 0h-6V4M4 14h6v6m4 0v-6h6',
  reset:'M3 11a9 9 0 1 1 2.6 7M3 4v7h7',
  scale:'M3 3h18v18H3zM7 17 17 7M11 7h6v6',
  cover:'M3 7h18v10H3zM5 17l7-10m-1 10 7-10',
  cards:'M8 6h12v15H8zM4 17V2h11M11 9h6v6h-6z',
  scan:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6M5 12h14',
  wave:'M2 12h4l3-8 5 16 3-8h5', arrow:'M4 12h16m-7-7 7 7-7 7',
  go:'M6 4v16l13-8z', tick:'m5 12 4 4L19 6', stop:'M6 6h12v12H6z',
  print:'M6 8V3h12v5M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1',
  close:'M5 5l14 14M19 5 5 19',
}
function Icon({id}:{id:keyof typeof glyphs}){
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={glyphs[id]}/></svg>
}
const place=(x:number,y:number):CSSProperties=>({left:x*100+'%',top:y*100+'%'})
const kick=(el:SVGAnimateMotionElement|null)=>el?.beginElement?.()

function Connections({marks,step,raw,ratio}:{marks:Track[];step:number;raw:boolean;ratio:number}) {
  // Switch image uses a square viewBox at 25% of the stage width. Convert
  // that width to vertical SVG units so the cables meet its jacks in portrait.
  const jackY=H*(.5+.25*ratio*25/226)
  return <svg aria-hidden="true" className="links" viewBox="0 0 640 448" preserveAspectRatio="none">
    {marks.map(({hit,group,n},i)=>{
      if(!hit) return null
      const x=hit.x*W,y=hit.y*H
      const color=n<3?'#ba7217':group===0?'#2556eb':'#008c72'
      if(raw || n<3) return <polygon key={i} fill="none" stroke={color} strokeWidth={3}
        points={hit.corners?.map(p=>[p.x*W,p.y*H].join(',')).join(' ')}/>
      const from=[275,365,314][i]
      const bend=Math.max(jackY+42, y+22)
      const path='M'+from+' '+jackY+' C'+from+' '+bend+' '+(x+(x<320?66:-66))+' '+(y+64)+' '+x+' '+y
      const dot=i===step && group===marks[0].group
      const dim=step>=0 && (!dot && (step<i || group!==marks[0].group))
      return <g key={i} opacity={dim ? .37 : 1} fill="none">
        <path d={path} stroke="#462e2352" strokeWidth="7" transform="translate(1 3)" />
        <path d={path} stroke={color} strokeWidth="5.6"/>
        <path d={path} stroke="#fff" opacity=".41" strokeWidth="1.25" transform="translate(0 -1)"/>
        {dot && <circle className="pulse" r="6" fill="white" stroke={color} strokeWidth="3">
          <animateMotion path={path} begin="indefinite" dur=".78s" ref={kick} fill="freeze" keyPoints={i?'0;1':'1;0'} keyTimes="0;1" calcMode="linear"/>
        </circle>}
      </g>
    })}
  </svg>
}

function ARLab() {
  const [zh,setZh]=useState(()=>{try{return localStorage.getItem('pn-lang')==='zh'}catch{return false}})
  const tr=(en:string,cn:string)=>zh?cn:en
  const cam=useCameraFeed()
  const {live,waiting}=cam
  const [cards,setCards]=useState(initialCards)
  const [samples,setSamples]=useState(blankTracking)
  const lastRead=useRef(blankTracking())
  const [drag,setDrag]=useState<Dragging|null>(null)
  const [selected,select]=useState(0)
  const [raw,setRaw]=useState(false)
  const [renderer,onRenderer]=useState<'model'|'label'>('model')
  const [step,setStep]=useState(-1)
  const [offTarget,setOffTarget]=useState(false)
  const {expanded,toggle}=useFullscreen()
  const paper=useRef<HTMLCanvasElement>(null)
  const mat=useRef<HTMLCanvasElement|null>(null)
  const buf=useRef<HTMLCanvasElement|null>(null)
  const stage=useRef<HTMLDivElement>(null)
  const marks=live?cam.marks:samples
  const groups=marks.map(m=>m.group)
  const count=marks.filter(t=>t.n>=3).length
  const ready=!waiting && !drag && accepted(marks) && (!live || !cam.stalled)
  const to=ready ? recipients(groups,0) : []
  const sole=ready && to.length===1 && to[0]===1
  const ports=trace(groups,0)
  const running=step>=0 && step<ports.length && ready
  const current=running?ports[step]:null
  const state=ready ? (live?'camera':'practice')+groups.join('') : ''
  const focus=marks[selected]
  const chosen=cards[selected]

  useEffect(()=>{
    document.documentElement.lang=zh?'zh-CN':'en'
    document.title=tr('PaperNet · AR card lab','PaperNet · AR 纸卡实验')
    try{localStorage.setItem('pn-lang',zh?'zh':'en')}catch{}
  },[zh])
  useLayoutEffect(()=>{
    if(live) {lastRead.current=blankTracking();return}
    const canvas=paper.current!
    drawPractice(canvas,cards,drag,mat.current??=document.createElement('canvas'))
    let round=0, timer=0
    function sample(){
      const frame=readPractice(canvas,buf.current??=document.createElement('canvas'))
      // The drawing has no sensor jitter. Keep the actual sampled corners
      // while retaining the three-frame group gate for each individual card.
      lastRead.current=track(lastRead.current,frame.hits).map((m,i)=>({...m,hit:frame.hits[i]}))
      setSamples(lastRead.current)
      if(++round<3) timer=window.setTimeout(sample,74)
    }
    sample()
    return ()=>clearTimeout(timer)
  },[cards,drag,live])
  useLayoutEffect(()=>{setStep(-1)},[state,raw])
  useEffect(()=>{
    if(!running) return
    const timer=window.setTimeout(()=>setStep(v=>v+1),1040)
    return ()=>clearTimeout(timer)
  },[running,step])
  function change(id:number,patch:Partial<Paper>){
    select(id)
    setOffTarget(false)
    setCards(list=>list.map((c,i)=>i===id?{...c,...patch}:c))
  }
  function reset(){
    setStep(-1); select(0); setDrag(null); setOffTarget(false); setRaw(false)
    setCards(initialCards())
  }
  function point(e:PointerEvent) {
    const box=stage.current!.getBoundingClientRect()
    return {x:W*(e.clientX-box.left)/box.width,y:H*(e.clientY-box.top)/box.height}
  }
  function far(e:PointerEvent, d:Dragging){
    return d.moved || Math.hypot(e.clientX-d.start.x,e.clientY-d.start.y)>5
  }
  function move(e:PointerEvent){
    if(!drag || drag.pointer!==e.pointerId || !far(e,drag)) return
    const {x,y}=point(e)
    setDrag({...drag,x:Math.min(W-69,Math.max(69,x)),y:Math.min(H-68,Math.max(86,y)),moved:true})
  }
  function drop(e:PointerEvent){
    if(!drag || drag.pointer!==e.pointerId) return
    const {x,y}=point(e)
    const zone=!far(e,drag) ? 1-cards[drag.id].zone : x<0||x>W||y<0||y>H ? -1 : x<W*.46 ? 0 : x>W*.54 ? 1 : -1
    if(zone>=0) change(drag.id,{zone})
    else setOffTarget(true)
    setDrag(null)
  }
  const missing=marks.findIndex(m=>!m.hit)
  const near=marks.findIndex(m=>m.hit && m.group<0)
  const problem=waiting?tr('Waiting for camera access…','等待相机权限…')
    : drag ? tr('Release in a blue or green zone.','松开后在蓝区或绿区落下。')
    : cam.stalled?tr('Video paused. Check the camera.','画面暂停，请检查相机。')
    : live && cam.duplicates.length?tr('Remove the duplicate card.','同一编号只保留一张卡。')
    : live&&missing>=0&&cam.brightness<55?tr('Add light so the edges are visible.','增加光照，让纸卡黑框和白边清晰可见。')
    : missing>=0 ? tr('Bring '+name(missing)+' fully into view.','让 '+name(missing)+' 卡完整露出。')
    : near>=0?tr('Move '+name(near)+' off the divider.','把 '+name(near)+' 移离中线。')
    : tr('Checking three samples…','正在检查连续三帧…')
  const feedback=!ready ? problem
    : offTarget&&!live?tr('Drop farther from the center line.','请放到分界线以外的区域。')
    : current ? current.type==='ingress'?tr('A sends the frame to the switch.','A 把广播帧送入交换机。')
      : current.type==='filtered'? tr(name(current.port)+' is in another VLAN. The switch skips it.',name(current.port)+' 在另一个 VLAN，交换机跳过它。')
      : tr(name(current.port)+' shares A’s VLAN and receives the frame.',name(current.port)+' 与 A 同组，收到广播。')
    : sole ? tr('Solved. A and B are together, C is isolated.','成功！A 与 B 同组，C 已隔离。')
    : !to.length ? tr('A is alone. Move another card to its side.','A 单独成组，试着移入另一张卡。')
    : to.length===2 ? tr('All three share a VLAN. C still receives the frame.','三张卡在同一区域，C 也会收到。')
    : tr('Turning a card changes its angle. Crossing the line changes its VLAN.','旋转只改变朝向，越过中线才会更换 VLAN。')
  const rawLabel=tr('Markers','看标记')
  const home=import.meta.env.DEV ? './home.html' : './index.html'
  const switchMode=()=>{
    setStep(-1); setDrag(null); setOffTarget(false)
    if(live || waiting) { cam.stop(); cam.clear() }
    else void cam.open(()=>{ setRaw(false); setSamples(blankTracking()) })
  }
  return <div className={expanded?'ar expanded':'ar'}>
    <header><div className="wrap head">
      <a href={home} className="brand" aria-label={tr('PaperNet home','返回首页')}>
        <svg width="38" viewBox="0 0 42 36" aria-hidden="true"><path fill="#2455ef" d="M2 31 9 3l14 10L38 2l2 30-18-7z"/><path fill="#779cff" d="M9 3l14 10-21 18z"/><path fill="#1239af" d="M23 13l15-11-16 23L2 31z"/></svg>PaperNet
      </a>
      <span className="identity">{tr('AR card lab','AR 纸卡实验')}</span>
      <nav>
        <a href="./PaperNet-Cards.pdf" className="print"><Icon id="print"/>{tr('Print cards','打印纸卡')}</a>
        <button className="language" onClick={()=>setZh(!zh)}>{zh?'English':'中文'}</button>
        <a className="back" href={home}>{tr('Home','首页')}<Icon id="arrow"/></a>
      </nav>
    </div></header>
    <main className="wrap">
      <div className="bar">
        <div className="source">
          <button data-id="practice" aria-pressed={!live&&!waiting} onClick={()=>{cam.stop();cam.clear();setOffTarget(false)}}><Icon id="cards"/>{tr('Sample cards','模拟纸卡')}</button>
          <button data-id="camera" aria-pressed={live} onClick={switchMode}><Icon id={live?'stop':'camera'}/>
            {waiting?tr('Cancel','取消'):live?tr('Stop camera','关闭相机'):tr('Start camera','开启相机')}</button>
        </div>
        <div className="options">
          <button data-id="raw" aria-pressed={raw} onClick={()=>setRaw(!raw)}><Icon id={raw?'cube':'scan'}/>
            {raw?tr('Show overlay','显示叠加'):rawLabel}</button>
          <button className="expand" aria-label={expanded?tr('Exit full screen','退出全屏'):tr('Full screen','全屏实验')} onClick={toggle}><Icon id={expanded?'shrink':'expand'}/></button>
        </div>
      </div>
      {cam.error && <div className="warn" role="alert">
        {tr('Camera unavailable. Check permissions or try the sample cards.','相机不可用。请检查权限，或继续使用模拟纸卡。')}
        <button aria-label={tr('Close','关闭')} onClick={cam.clear}><Icon id="close"/></button>
      </div>}
      <div className="workspace">
        <section className="viewer" aria-label={tr('Marker tracking','纸卡追踪')}>
          <div className={'preview'+(live?' live':'')}>
            <div ref={stage} className={'stage'+(raw?' raw':'')} style={{'--ratio':live?cam.ratio:W/H} as CSSProperties}>
              <video muted playsInline ref={cam.video} hidden={!live} aria-hidden="true"/>
              <canvas className="paper" ref={paper} width={W*2} height={H*2} hidden={live} aria-hidden="true"/>
              <div className="divider" aria-hidden="true"/>
              {[0,1].map(i=><div className={'zone v'+i} key={i}><i/>{vlan(i)}</div>)}
              <Connections marks={marks} step={running?step:-1} raw={raw} ratio={live?cam.ratio:W/H}/>
              {!raw && <img className="hub" src={hub} draggable="false" alt={tr('Network switch','网络交换机')}/>}
              <ARScene {...{marks,raw,onRenderer}} />
              {marks.map(({hit,group,n},i)=>{
                if(!hit)return null
                const q=hit.corners!
                const floor=Math.max(...q.map(p=>p.y))
                const active=current?.port===i
                const bad=active && current?.type==='filtered'
                return <div key={i} data-marker={name(i)} data-locked={n>=3}
                  className={'label v'+group+(active?' active':'')+(bad?' skip':'')}
                  style={place(Math.max(.09,Math.min(.91,hit.x)),Math.min(.934,floor+.04))}>
                  <b>{name(i)}</b>{n<3?'…':active ? (bad?tr('Skipped','跳过'):i===0?tr('Sending','发出'):tr('Received','收到')):vlan(group)}
                </div>
              })}
              {!live && cards.map((card,i)=>{
                const base=placement(cards,i)
                const p=drag?.id===i&&drag.moved?drag:base
                return <button data-card={name(i)} className="target" type="button" key={i}
                  aria-label={tr('Move card ','移动纸卡 ')+name(i)}
                  style={{...place(p.x/W,p.y/H),width:base.size*1.4/W*100+'%',height:base.size*1.42/H*100+'%'}}
                  onPointerDown={e=>{
                    if(!e.isPrimary || e.button!==0 || drag)return
                    e.currentTarget.setPointerCapture(e.pointerId)
                    select(i)
                    setDrag({...base,id:i,pointer:e.pointerId,start:{x:e.clientX,y:e.clientY},moved:false})
                  }} onPointerMove={move} onPointerUp={drop} onLostPointerCapture={()=>setDrag(null)}
                  onClick={e=>{if(e.detail===0)change(i,{zone:1-card.zone})}}
                  onKeyDown={e=>{
                    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
                      e.preventDefault(); change(i,{zone:e.key==='ArrowLeft'?0:1})
                    }
                  }}/>
              })}
            </div>
          </div>
          <div className="tray">
            <span className={'status'+(ready?' ok':'')} data-id="source"><i/>{live?tr('Live camera','实时相机'):tr('Simulation','模拟画面')} · {count}/3</span>
            <div className="select" role="group" aria-label={tr('Select a card','选择纸卡')}>
              {marks.map((_,i)=><button key={i} aria-pressed={selected===i} data-select={name(i)} onClick={()=>select(i)}>{name(i)}</button>)}
            </div>
            {!live?<div className="adjust">
              <button data-id="rotate" onClick={()=>change(selected,{angle:(chosen.angle+30)%360})}><Icon id="reset"/>{tr('Turn','旋转')}</button>
              <button data-id="zoom" aria-pressed={chosen.zoom!==1} onClick={()=>change(selected,{zoom:chosen.zoom===1 ? .76 : 1})}><Icon id="scale"/>{chosen.zoom===1?tr('Smaller','缩小'):tr('Restore','原大')}</button>
              <button data-id="cover" aria-pressed={chosen.covered} onClick={()=>change(selected,{covered:!chosen.covered})}><Icon id="cover"/>{chosen.covered?tr('Reveal','移开'):tr('Cover','遮挡')}</button>
            </div>:<span className="privacy">{tr('Video stays on this device','仅本机处理画面')}</span>}
          </div>
        </section>
        <aside>
          <div className="eyebrow"><Icon id="cube"/>{tr('AR CARD LAB','AR 纸卡实验')}<span>β</span></div>
          <h1>{tr('Send to B alone.','只让 B 收到广播。')}</h1>
          <p className="intro">{live?tr('Point at all three cards. Move one across the divider so only B receives A’s frame.','对准三张纸卡。跨过中线移动一张卡，让 A 的广播只到达 B。'):tr('Tap a card or drag it across the line. Can you isolate C in one move?','点击纸卡或拖到中线另一侧。只移动一张卡，让 A 与 B 同组并隔离 C。')}</p>
          <div className={'readout'+(sole?' solved':'')} role="status">
            <div><Icon id={sole?'tick':'wave'}/><span>{tr('A broadcasts to','A 的广播发往')}</span>
            <strong data-id="receivers">{!ready?'—':names(to)||tr('Nobody','无人')}</strong></div>
            <p data-id="feedback">{feedback}</p>
          </div>
          <div className="actions">
            <button className="play" data-id="send" disabled={!ready} onClick={()=>{
              if(live&&!cam.fresh())return
              setOffTarget(false)
              setStep(running?-1:0)
            }}><Icon id={running?'stop':'go'}/>{running?tr('Stop','停止'):tr('Send broadcast','发送广播')}</button>
            {!live&&<button className="reset" data-id="reset" onClick={reset}><Icon id="reset"/>{tr('Reset','重置')}</button>}
          </div>
          <div className="reading">
            <div className="read-head"><b>{tr('Card ','纸卡 ')+name(selected)}</b><span data-id="renderer">{raw?tr('Markers','原始标记'):renderer==='model'?tr('3D overlay','3D 叠加'):tr('Labels only','标签模式')}</span></div>
            <dl>
              <div><dt>{tr('Angle','角度')}</dt><dd data-id="angle">{focus.hit?Math.round(focus.hit.angle*180/Math.PI)+'°':'—'}</dd></div>
              <div><dt>{tr('Edge','短边')}</dt><dd data-id="size">{focus.hit?Math.round(focus.hit.side)+' px':'—'}</dd></div>
              <div><dt>{tr('Stable','稳定采样')}</dt><dd data-id="stable">{Math.min(focus.n,3)}/3</dd></div>
            </dl>
          </div>
          <div className="tip">{live?tr('Keep the white edges visible. Readings pause when a marker disappears.','保留白边，遮住任一张卡会暂停判断。'):tr('Select A, B or C below the scene. Turn or cover a card to test the detector.','在画面下方选择 A、B 或 C，再旋转或遮挡，观察识别结果。')}</div>
        </aside>
      </div>
      <div className="foot">
        <span>{tr('PaperNet 0.9 beta · Marker tracking','PaperNet 0.9 测试版 · 纸卡追踪')}</span>
        <a href="./PaperNet-Cards.pdf">{tr('A4 markers','打印纸卡')}</a>
        <a href={home+'#cards'}>{tr('Second screen','双屏纸卡')}</a>
        <a href="./PaperNet-Lab.html#camera">{tr('Scored lesson','实体闯关')}<Icon id="arrow"/></a>
      </div>
    </main>
  </div>
}
createRoot(document.getElementById('root')!).render(<ARLab/>)
