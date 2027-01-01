import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { drawSheet, scanSheet, position, width, height, type Drag } from './paper'
import { accepted, blankTracking, track } from './tracking'
import { name, names, puzzle, recipients, solved, transition, vlan, trace } from './engine'
import { NetworkDesk, model, station, percent } from './NetworkDesk'
import { cell } from './vision'
import './home.css'

const challenge = puzzle('learn')
const ports = [0, 1, 2]
const paths = {
  cube: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10M7 5l9 5',
  expand: 'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',
  shrink: 'M10 4v6H4m16 0h-6V4M4 14h6v6m4 0v-6h6',
  pause: 'M8 5v14m8-14v14',
  wave:'M2 12h4l3-8 5 16 3-8h5',
  tick:'m5 12 4 4L19 6',
  movie:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM10 8l6 4-6 4Z',
  screen:'M3 5h18v12H3ZM8 21h8m-4-4v4',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  play: 'M7 4v16l13-8z',
  reset: 'M3 11a9 9 0 1 1 2.6 7M3 4v7h7',
  cards: 'M8 6h12v15H8zM4 17V2h11M11 9h6v6h-6z',
  print: 'M6 8V3h12v5M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1',
  scan: 'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M4 12h16M9 8h6m-6 8h6',
  campus: 'M2 8 12 3 22 8 12 13zM6 11v6q6 5 12 0v-6M22 8v9',
  lab: 'M9 3h6M10 3v7L4 20q0 1 1 1h14q1 0 1-1l-6-10V3M8 14h8',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 0-8 0 4 4 0 0 0 8 0',
  next: 'M6 18 18 6M6 6h12v12',
  close: 'M5 5l14 14M19 5 5 19',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20',
}
function Icon({ id }: { id: keyof typeof paths }) {
  return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[id]}/></svg>
}

function Artwork({kind}:{kind:string}) {
  return <div aria-hidden="true" className={'art '+kind+'-art'}>
    {kind==='lab' && <img alt="" src={model('pc0-0')} />}
    {kind==='campus' && <>{[0,1,2].map(n=><img key={n} alt="" src={model('switch')}/>)}</>}
    {kind==='camera' && [2,1,0].map(i=><div className="mini-card" key={i}>
      <svg viewBox="0 0 6 6"><rect width="6" height="6" fill="#152544"/>
        {Array.from({length:16},(_,n)=>cell(i,n%4+1,Math.floor(n/4)+1)
          ?<rect key={n} x={n%4+1} y={Math.floor(n/4)+1} width="1.02" height="1.02" fill="white"/>:null)}
      </svg>{name(i)}
    </div>)}
  </div>
}

function Home() {
  const [zh, setZh] = useState(() => { try { return localStorage.getItem('pn-lang') === 'zh' } catch {return false} })
  const tr = (en:string, cn:string) => zh ? cn : en
  const [groups, setGroups] = useState(challenge.start)
  const [view,setView]=useState<'desk'|'paper'|'scan'>('desk')
  const [hover,setHover]=useState(-1)
  const [expanded,setExpanded]=useState(false)
  const expandButton=useRef<HTMLButtonElement>(null)
  const [step,setStep]=useState(-1)
  const [paused,setPaused]=useState(false)
  const remaining=useRef(1450)
  const [playing,setPlaying]=useState(false)
  const [moves, setMoves] = useState(0)
  const [marks, setMarks] = useState(blankTracking)
  const [drag, setDrag] = useState<Drag|null>(null)
  const inspect=view==='scan'
  const [covered, setCovered] = useState(false)
  const [sheet, setSheet] = useState(location.hash === '#cards')
  const solid=!sheet && view==='desk'
  const [run, setRun] = useState(0)
  const [offTarget, setOffTarget] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const sampler = useRef<HTMLCanvasElement | null>(null)
  const exitButton = useRef<HTMLButtonElement>(null)
  const sheetButton = useRef<HTMLButtonElement>(null)
  const scan = marks.map(m => m.group)
  const ready = !drag?.moved && accepted(marks)
  const reached = ready && solved(challenge, scan)
  const sendTo = ready ? recipients(scan,0) : []
  const broadcast = sendTo.length ? names(sendTo) : tr('Nobody', '无人')
  const events=trace(scan,0)
  const tracing=step>=0 && ready
  const detected=marks.filter(m=>m.hit).length
  function stop(){
    setPaused(false)
    setPlaying(false)
    setStep(-1)
  }
  function jump(n:number){
    setPaused(false)
    setPlaying(false)
    setStep(n)
    setRun(v=>v+1)
  }
  function play(){
    if(playing) { setPaused(true);setPlaying(false);return }
    if(!paused){
      if(step===2 || step<0) setStep(0)
      setRun(v=>v+1)
      remaining.current=1450
    }
    setPaused(false)
    setPlaying(true)
  }
  useEffect(()=>{
    if(!playing || !ready) return
    const start=performance.now()
    let complete=false
    const t=window.setTimeout(()=>{
      complete=true
      remaining.current=1450
      if(step===2) setPlaying(false)
      else setStep(n=>n+1)
    },remaining.current)
    return ()=>{
      clearTimeout(t)
      if(!complete) remaining.current=Math.max(1,remaining.current-(performance.now()-start))
    }
  },[playing,step,ready,run])
  function switchView(next:typeof view){
    setDrag(null)
    setHover(-1)
    setCovered(false)
    setView(next)
  }
  useEffect(()=>{
    if(!expanded)return
    const exit=(e:KeyboardEvent)=>{
      if(e.key==='Escape' && !sheet){
        setExpanded(false)
        expandButton.current?.focus({preventScroll:true})
      }
    }
    window.addEventListener('keydown',exit)
    return ()=>window.removeEventListener('keydown',exit)
  },[expanded,sheet])
  useEffect(() => {
    document.documentElement.lang=zh ? 'zh-CN' : 'en'
    document.title = tr('PaperNet · A networking lab on your desk','PaperNet · 纸卡网络实验室')
    try { localStorage.setItem('pn-lang',zh ? 'zh' : 'en') } catch {}
  },[zh])
  useEffect(() => {
    if (!sheet) return
    exitButton.current?.focus({preventScroll:true})
    const exit = (e:KeyboardEvent) => { if(e.key === 'Escape') closeSheet() }
    window.addEventListener('keydown',exit)
    return () => window.removeEventListener('keydown',exit)
  },[sheet])
  useLayoutEffect(() => {
    const el=canvas.current!
    drawSheet(el,groups,covered,drag,sheet)
    if(drag) return
    // Three samples after a drop. No camera request, webcam recording or idle scan loop.
    const surface=sampler.current ??= document.createElement('canvas')
    let current = blankTracking()
    let timeout = 0, frames = 0
    function sample() {
      const frame = scanSheet(el,surface)
      current = track(current,frame.hits)
      setMarks(current)
      if (++frames < 3) timeout=window.setTimeout(sample,85)
    }
    sample()
    return () => window.clearTimeout(timeout)
  },[groups,drag,covered,sheet])
  function closeSheet() {
    setDrag(null)
    setSheet(false)
    if(location.hash==='#cards'){
      try {history.replaceState(null,'',location.href.split('#')[0])} catch { /* file viewer */ }
    }
    requestAnimationFrame(()=>sheetButton.current?.focus({preventScroll:true}))
  }
  function reset() {
    stop()
    setHover(-1)
    setDrag(null)
    setOffTarget(false)
    setCovered(false)
    setGroups(challenge.start.slice())
    setMoves(0)
  }
  function move(port:number, to:number) {
    if (covered) return
    stop()
    setOffTarget(to < 0)
    const next = transition(challenge, groups, {port,to})
    if (next) { setGroups(next); setMoves(n=>n+1) }
  }
  function pointer(e:PointerEvent) {
    const rect = canvas.current!.getBoundingClientRect()
    return {x:(e.clientX-rect.left)*width/rect.width,y:(e.clientY-rect.top)*height/rect.height}
  }
  function down(e:PointerEvent<HTMLButtonElement>, port:number) {
    if (covered || drag || e.button!==0 || !e.isPrimary) return
    // Measure gestures in client pixels. Opening or closing the explanation
    // can change the stage's position between the press and the release.
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({port, pointer:e.pointerId, start:{x:e.clientX,y:e.clientY}, moved:false, ...(solid?station(groups,port):position(groups,port))})
  }
  function moving(e:PointerEvent<HTMLButtonElement>) {
    if (!drag || e.pointerId!==drag.pointer) return
    const {x,y}=pointer(e)
    if (!drag.moved && Math.hypot(e.clientX-drag.start.x,e.clientY-drag.start.y)<6) return
    setDrag({...drag,x:Math.max(58, Math.min(width-58,x)), y:Math.max(75,Math.min(height-75,y)),moved:true})
  }
  function drop(e:PointerEvent<HTMLButtonElement>) {
    if (!drag || e.pointerId!==drag.pointer) return
    const point=pointer(e)
    const out=point.x<0 || point.x>width || point.y<0 || point.y>height
    const tap=!drag.moved && Math.hypot(e.clientX-drag.start.x,e.clientY-drag.start.y)<6
    move(drag.port, tap ? 1-groups[drag.port] : out ? -1 : point.x<width*.46 ? 0 : point.x>width*.54 ? 1 : -1)
    setDrag(null)
  }
  const feedback = covered ? tr('C is covered. The switch waits for all three markers.', 'C 被遮住，暂停判断，直到三张卡全部识别。')
    : offTarget ? tr('Drop inside the blue or green area, clear of the divider.', '请放在蓝色或绿色分区，避开中线。')
    : drag ? tr('Drop on either side of the divider.', '放到分界线的左侧或右侧。')
    : !ready ? tr('Checking three consecutive frames…','正在检查连续三帧…')
    : reached ? (moves === 1 ? tr('One move! A and B share a VLAN. C is isolated.', '一步成功！A 和 B 同组，C 已隔离。') :
        tr('B is the only receiver. Reset to try it in one move.', '现在只有 B 能收到。重置后试试一步完成。'))
    : sendTo.length === 2 ? tr('B gets it, but so does C. All three now share a VLAN.', 'B 收到了，但 C 也能收到。三台设备现在同组。')
    : !sendTo.length ? tr('A is alone. Which card could join it?', 'A 单独成组。哪张卡可以加入？')
    : tr('A and C share a VLAN. The switch skips B.', 'A 和 C 在同一 VLAN，交换机跳过 B。')
  const sceneLabel=tr('Change desk view','切换实验视图')
  const fullLabel=expanded?tr('Exit full window','退出全屏'):tr('Expand desk','全屏实验')
  const cardsLabel=tr('Display cards on a second screen','在第二块屏幕上展示纸卡')
  const hint=tr('Tap or drag a computer to change its VLAN.','点击电脑或拖到另一侧，即可切换 VLAN。')
  const traceLine=!tracing?'':step===0?
    tr('A sends one broadcast to the switch on '+vlan(scan[0])+'.','A 通过 '+vlan(scan[0])+' 把广播帧送入交换机。'):
    events[step].type==='forward'
      ?tr(name(step)+' shares '+vlan(scan[0])+' with A. The switch forwards the frame.',name(step)+' 与 A 同属 '+vlan(scan[0])+'，交换机转发这一帧。')
      :tr(name(step)+' is on '+vlan(scan[step])+', outside A’s VLAN. The switch skips it.',name(step)+' 位于 '+vlan(scan[step])+'，与 A 不同组，交换机跳过该端口。')
  const actionLabel=playing?tr('Pause','暂停'):!paused && step===2?tr('Replay','重新播放'):step>=0?tr('Continue','继续播放'):tr('Send broadcast','发送广播')
  return <div className={sheet?'screen-sheet':expanded?'expanded':'home'}>
    {!sheet && !expanded && <header>
      <div className="wrap mast">
        <div className="brand"><svg width="40" viewBox="0 0 42 36" aria-hidden="true"><path fill="#2455ef" d="M2 31 9 3l14 10L38 2l2 30-18-7z"/><path fill="#779cff" d="M9 3l14 10-21 18z"/><path fill="#1239af" d="M23 13l15-11-16 23L2 31z"/></svg>PaperNet</div>
        <nav>
          <a className="free-link" href="./PaperNet-Free.html"><Icon id="campus"/>{tr('Free lab','自由实验')}</a>
          <a className="ar-link" href="./PaperNet-AR.html"><Icon id="cube"/>{tr('AR cards','AR 纸卡')}</a>
          <a className="movie" aria-label={tr('Watch demo','观看演示')} href="./PaperNet-Showcase.mp4" title={tr('150 seconds · English captions','150 秒 · 英文字幕')}><Icon id="movie"/>{tr('Watch demo','观看演示')}</a>
          <a className="print" href="./PaperNet-Cards.pdf"><Icon id="print"/>{tr('Print cards','打印纸卡')}</a>
          <button className="lang" onClick={()=>setZh(!zh)}><Icon id="globe"/>{zh?'English':'中文'}</button>
          <a className="lab-link" href="./PaperNet-Lab.html">{tr('Open lab','进入实验室')}<Icon id="next"/></a>
        </nav>
      </div>
    </header>}
    <main className="wrap">
      <section className="hero">
        {!sheet && <div className="copy">
          <div className="eyebrow"><span/>{tr('VLAN LAB','VLAN 实验室')}<i/>{tr('ONE-MOVE CHALLENGE','一步挑战')}</div>
          <h1>{zh ? <>一张纸卡，<br/><em>改变广播路径。</em></> : <>One card.<br/><em>One move.</em></>}</h1>
          <p className="goal">{zh ? <>移动一次，让 <b>A</b> 的广播只到达 <b>B</b>。</> :
            <>Make <b>B</b> the only receiver of <b>A’s</b> broadcast in one move. Keep <b>C</b> isolated.</>}</p>
          <p className="hint">{solid?hint:tr('Tap or drag a card to change its VLAN.','点击纸卡或拖到另一侧，即可切换 VLAN。')}</p>
          <div className="buttons">
            {reached && !tracing ? <a className="main-btn" href="./PaperNet-Lab.html#campus">{tr('Try campus network','挑战校园网络')}<Icon id="arrow"/></a> :
              <button className="main-btn" data-id="broadcast" disabled={!ready} onClick={play}><Icon id={playing?'pause':'play'}/>{actionLabel}</button>}
            <button className="reset" onClick={reset} data-id="reset-desk"><Icon id="reset"/>{tr('Reset','重置')}</button>
          </div>
          <div className={'readout'+(reached?' solved':'')+(tracing?' tracing':'')}>
            <div className="output">
              <span className="sig"><Icon id={reached?'tick':'wave'}/></span>
              <span>{tr('A broadcasts to','A 的广播发往')}</span>
              <strong data-id="recipients">{ready?broadcast:'—'}</strong>
              {!tracing ? <button className="inspect-link" data-id="trace" disabled={!ready} onClick={()=>jump(0)}>{tr('Step through','逐步查看')}<Icon id="arrow"/></button>:
                <button className="close-trace" data-id="end-trace" aria-label={tr('Close steps','关闭步骤')} onClick={stop}><Icon id="close"/></button>}
            </div>
            <p aria-live="polite" data-id="explanation">{tracing?traceLine:feedback}</p>
            {tracing && <div className="timeline" aria-label={tr('Inspect each port','查看各端口')}>
              {events.map((e,i)=><button key={i} data-step={i} onClick={()=>jump(i)} aria-pressed={i===step}>
                <span>{i+1}</span>{i===0?tr('A sends','A 发出'):tr('Check ','检查 ')+name(i)}
              </button>)}
            </div>}
          </div>
        </div>}
        <div className="pad">
          {sheet ? <div className="sheet-head">
            <span>{tr('Point a second device’s camera at all three cards. Tap a card to move it.', '用另一台设备的摄像头对准三张卡。轻点纸卡即可移动。')}</span>
            <button onClick={reset}><Icon id="reset"/>{tr('Reset','重置')}</button>
            <button ref={exitButton} onClick={closeSheet}><Icon id="close"/>{tr('Exit','退出')}</button>
          </div> :
          <div className="tools">
            <div className="modes" role="group" aria-label={sceneLabel}>
              <button data-id="view-3d" aria-pressed={solid} onClick={()=>switchView('desk')}><Icon id="cube"/>{tr('3D desk','3D 桌面')}</button>
              <button data-id="view-paper" aria-pressed={view==='paper'} onClick={()=>switchView('paper')}><Icon id="cards"/>{tr('Cards','纸卡')}</button>
              <button data-id="scan" aria-expanded={inspect} aria-pressed={inspect} onClick={()=>switchView(inspect?'paper':'scan')}><Icon id="scan"/>{tr('Scanner','识别')}</button>
            </div>
            <span className="marker-count" data-ready={ready} data-text={(drag?'–':detected)+'/3'}><i/>{tr('Simulated cards','模拟纸卡')}　{drag?'–':detected}/3</span>
            <button data-id="cards" className="small" ref={sheetButton} title={cardsLabel} aria-label={cardsLabel}
              onClick={()=>{reset();setSheet(true)}}><Icon id="screen"/></button>
            <button data-id="expand" className="small" ref={expandButton} aria-pressed={expanded} title={fullLabel}
              aria-label={fullLabel} onClick={()=>setExpanded(!expanded)}><Icon id={expanded?'shrink':'expand'}/></button>
          </div>}
          <div className={'paper-stage'+(solid?' solid':'')+(drag?' dragging':'')} data-id="desk">
            {!sheet && <>
              <div className="mat" aria-hidden="true">
                {[0,1].map(v=><div key={v} className={'zone '+(v?'right':'left')+(drag?.moved && (v?drag.x>346:drag.x<294)?' over':'')}>
                  <span><i/>{vlan(v)}</span>
                </div>)}
              </div>
              <NetworkDesk {...{groups,ready,run,drag,hover,solid,paused}} step={tracing?step:-1}/>
            </>}
            <canvas ref={canvas} className="paper" width={width*2} height={height*2} aria-hidden="true"/>
            {ports.map(i=>{
              const pos = solid?station(groups,i):position(groups,i)
              const dense = groups.every(n=>n===groups[i])
              const mark=marks[i]
              const e=events[i]
              return <button key={i} data-card={name(i)} className={'card-hit'+(dense?' dense':'')}
                aria-label={tr('Move card ','移动纸卡 ')+name(i)+' · '+vlan(groups[i])}
                style={{left:percent(pos.x/width),top:percent(pos.y/height)}}
                disabled={covered} onPointerDown={e=>down(e,i)} onPointerMove={moving} onPointerUp={drop}
                onPointerEnter={e=>{if(e.pointerType!=='touch')setHover(i)}} onPointerLeave={()=>setHover(-1)}
                onLostPointerCapture={()=>setDrag(null)}
                onClick={e=>{if(!e.detail) move(i,1-groups[i])}}
                onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(i,e.key==='ArrowLeft'?0:1)}}}>
                {tracing && !sheet && i<=step && <span className={'flow-badge '+e.type} aria-hidden="true">
                  {i === 0 ? tr('Sender', '发送方') : e.type==='forward' ? tr('Received','收到') : tr('Filtered','隔离')}
                </span>}
                {inspect && !sheet && !drag && mark.hit &&
                  <span className="finder" style={{transform:'rotate('+mark.hit.angle+'rad)'}}><i/>{name(i)} · {Math.min(3,mark.n)}/3</span>}
              </button>
            })}
          </div>
          {inspect && !sheet && <div className="under">
            <p>{tr('The scanner reads the drawn pixels. All three cards must be stable for three frames.',
              '识别器直接读取画面像素。三张卡连续三帧稳定，才会更新接收方。')}</p>
            <button data-id="cover" aria-pressed={covered} onClick={()=>{stop();setCovered(!covered)}}>
              {covered?tr('Reveal C','移开遮挡'):tr('Cover C','遮住 C')}</button>
          </div>}
        </div>
      </section>
      {!sheet && !expanded && <>
        <div className="heading"><h2>{tr('Explore the lab','继续探索')}</h2><span>{tr('Layer 2 · No inter-VLAN routing','二层网络 · 无跨 VLAN 路由')}</span></div>
        <section className="links">
          {([
            ['lab','./PaperNet-Lab.html',tr('Virtual lab','虚拟实验'),tr('Predict a broadcast, then build a five-PC network.','预测广播，给五台电脑分组，再安全地互换端口。')],
            ['campus','./PaperNet-Lab.html#campus',tr('Campus challenge','校园网络挑战'),tr('Two fixes for a school network. Who hears each step?','访客能收到成绩服务器的广播。两种解法，中途谁会收到？')],
            ['camera','./PaperNet-Lab.html#camera',tr('Camera lab','实体纸卡实验'),tr('Use printed markers or a second screen as your controls.','用打印纸卡或第二块屏幕做实验。相机画面只在本机处理。')],
          ] as const).map(([icon,href,title,body])=><a className={'entry '+icon} key={icon} href={href}>
            <Artwork kind={icon}/>
            <div className="entry-copy"><h3>{title}<Icon id="next"/></h3><p>{body}</p></div>
          </a>)}
        </section>
      </>}
    </main>
    {!sheet && !expanded && <footer className="wrap">
      <span>PaperNet 1.0.0-beta.1</span>
      <a className="small-movie" href="./PaperNet-Showcase.mp4">{tr('Watch demo','观看演示')}</a>
      <a className="small-print" href="./PaperNet-Cards.pdf">{tr('A4 cards','打印纸卡')}</a>
      <a href="./PaperNet-Lab.html#self-check">{tr('Self-check','学习自测')}</a>
      <a href="./PaperNet-Field.html">{tr('Camera checks','纸卡验收')}</a>
      <a href="./PaperNet-Report.html">{tr('Classroom report','课堂报告')}</a>
      <a href="./PaperNet-Showcase.en.srt" download>{tr('Captions','英文字幕')}</a>
      <a href="https://github.com/ki123-gif/PaperNet" target="_blank" rel="noopener noreferrer"
        aria-label={tr('GitHub (opens in a new tab)','GitHub（在新标签页打开）')}
        title={tr('Open GitHub in a new tab','在新标签页打开 GitHub')}>GitHub ↗</a>
    </footer>}
  </div>
}
createRoot(document.getElementById('root')!).render(<Home />)
