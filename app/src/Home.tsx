import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { drawSheet, scanSheet, position, width, height, type Drag } from './paper'
import { accepted, blankTracking, track } from './tracking'
import { name, names, puzzle, recipients, solved, transition, vlan, type Config } from './engine'
import './home.css'

const challenge = puzzle('learn')
const ports = [0, 1, 2]
const paths = {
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

function Cables({ groups, ready, run }: { groups: Config; ready: boolean; run: number }) {
  const receivers = recipients(groups, 0)
  const colors = ['#255deb','#008972']
  return <svg className="cables" viewBox="0 0 640 416" aria-hidden="true" key={run}>
    {ports.map(i => {
      const {x,y} = position(groups, i)
      const target = groups[i] === 1 ? 376 : 264
      const path = 'M' + target + ' 221 C' + (target + (x - target)*.54) + ' 221 ' +
                   (x + (target - x)*.56) + ' ' + y + ' ' + x + ' ' + y
      const active = ready && (i === 0 || receivers.includes(i))
      return <g key={i} fill="none" stroke={colors[groups[i]]}>
        <path d={path} opacity=".09" strokeWidth="9"/>
        <path d={path} strokeWidth={active ? 3.5 : 2.4} strokeDasharray={active ? undefined : '6 5'} opacity={active ? 1 : .6} />
        {active && run > 0 && <circle className="packet" r="7" strokeWidth="3" fill="white" opacity="0">
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.07;0.93;1" begin={i ? '.78s' : '0s'} dur=".83s"/>
          <animateMotion path={path} begin={i ? '.78s' : '0s'} dur=".83s" keyPoints={i ? '0;1' : '1;0'} keyTimes="0;1" calcMode="linear" />
        </circle>}
      </g>
    })}
    <g transform="translate(249 179)" className="unit">
      <path d="M0 39 11 4Q12 1 15 1H128Q132 1 133 5L143 39Z" fill="#435978"/>
      <path d="M9 29 16 5H127L134 29Z" fill="#506782"/>
      <text x="71" y="25" textAnchor="middle" fontFamily="Consolas,monospace" fontSize="15" letterSpacing="1" fontWeight="bold" fill="#fff">SW–01</text>
      <rect y="36" width="143" height="31" rx="5" fill="#132743"/>
      {Array.from({length:8},(_,i)=><g key={i}>
        <rect x={8+i*16.25} y="42" width="12.2" height="11" rx="1" stroke="#718299" fill="#091529"/>
        <rect x={11.5+i*16.25} y="56" width="5" height="3" rx="1" fill={ready && i<3 ? '#7cfacf' : '#718299'}/>
      </g>)}
    </g>
  </svg>
}

const pct = (n: number) => n * 100 + '%'
function Home() {
  const [zh, setZh] = useState(() => { try { return localStorage.getItem('pn-lang') === 'zh' } catch {return false} })
  const tr = (en:string, cn:string) => zh ? cn : en
  const [groups, setGroups] = useState(challenge.start)
  const [moves, setMoves] = useState(0)
  const [marks, setMarks] = useState(blankTracking)
  const [drag, setDrag] = useState<Drag|null>(null)
  const [inspect, setInspect] = useState(false)
  const [covered, setCovered] = useState(false)
  const [sheet, setSheet] = useState(location.hash === '#cards')
  const [run, setRun] = useState(0)
  const [offTarget, setOffTarget] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const sampler = useRef<HTMLCanvasElement | null>(null)
  const exitButton = useRef<HTMLButtonElement>(null)
  const sheetButton = useRef<HTMLButtonElement>(null)
  const scan = marks.map(m => m.group)
  const ready = !drag && accepted(marks)
  const reached = ready && solved(challenge, scan)
  const sendTo = ready ? recipients(scan,0) : []
  const broadcast = sendTo.length ? names(sendTo) : tr('Nobody', '无人')
  const isFirst = ready && !moves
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
      else if (accepted(current)) setRun(n => n+1)
    }
    sample()
    return () => window.clearTimeout(timeout)
  },[groups,drag,covered,sheet])
  function closeSheet() {
    setDrag(null)
    setSheet(false)
    requestAnimationFrame(()=>sheetButton.current?.focus({preventScroll:true}))
  }
  function reset() {
    setDrag(null)
    setOffTarget(false)
    setCovered(false)
    setGroups(challenge.start.slice())
    setMoves(0)
  }
  function move(port:number, to:number) {
    if (covered) return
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
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({port, pointer:e.pointerId, start:pointer(e), moved:false, ...position(groups,port)})
  }
  function moving(e:PointerEvent<HTMLButtonElement>) {
    if (!drag || e.pointerId!==drag.pointer) return
    const {x,y}=pointer(e)
    if (!drag.moved && Math.hypot(x-drag.start.x,y-drag.start.y)<6) return
    setDrag({...drag,x:Math.max(58, Math.min(width-58,x)), y:Math.max(75,Math.min(height-75,y)),moved:true})
  }
  function drop(e:PointerEvent<HTMLButtonElement>) {
    if (!drag || e.pointerId!==drag.pointer) return
    const point=pointer(e)
    const out=point.x<0 || point.x>width || point.y<0 || point.y>height
    const tap=!drag.moved && Math.hypot(point.x-drag.start.x,point.y-drag.start.y)<6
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
  const lab='./PaperNet-Lab.html'
  return <div className={sheet?'screen-sheet':''}>
    {!sheet && <header>
      <div className="brand"><svg width="40" viewBox="0 0 42 36" aria-hidden="true"><path fill="#2455ef" d="M2 31 9 3l14 10L38 2l2 30-18-7z"/><path fill="#779cff" d="M9 3l14 10-21 18z"/><path fill="#1239af" d="M23 13l15-11-16 23L2 31z"/></svg>PaperNet</div>
      <nav>
        <a className="movie" href="./PaperNet-Showcase.mp4"><Icon id="play"/>{tr('Watch demo','观看演示')}</a>
        <a className="print" href="./PaperNet-Cards.pdf"><Icon id="print"/>{tr('Print cards','打印纸卡')}</a>
        <button className="lang" onClick={()=>setZh(!zh)}><Icon id="globe"/>{zh?'English':'中文'}</button>
      </nav>
    </header>}
    <main>
      <section className="hero">
        {!sheet && <div className="copy">
          <div className="eyebrow"><span className="signal"/>{tr('VLAN LAB','VLAN 实验室')}<i/>{tr('ONE-MOVE CHALLENGE','一步挑战')}</div>
          <h1>{zh ? <>一张纸卡，<br/><em>改变广播路径。</em></> : <>One card.<br/><em>One move.</em></>}</h1>
          <p className="goal">{zh ? <>移动一张卡，让 <b>A</b> 的广播只到达 <b>B</b>，同时隔离 <b>C</b>。点击或拖动试试。</> :
          <>Can you make <b>B</b> the only receiver of <b>A’s</b> broadcast? Tap or drag a card to switch its VLAN.</>}</p>
          <div className={'readout'+(reached?' solved':'')} aria-live="polite">
            <div className="output"><span>{tr('A broadcasts to','A 的广播发往')}</span><strong data-id="recipients">{ready?broadcast:'—'}</strong>
              {reached && <b>✓</b>}</div>
            <p>{feedback}</p>
          </div>
          <div className="buttons">
            {reached ? <a className="main-btn" href={'./PaperNet-Lab.html#campus'}>{tr('Try campus network','挑战校园网络')}<Icon id="arrow"/></a> :
            <button className="main-btn" disabled={!ready} onClick={()=>setRun(v=>v+1)}><Icon id="play"/>{tr('Send broadcast','发送广播')}</button>}
            <button className="reset" onClick={reset} data-id="reset-desk"><Icon id="reset"/>{tr('Reset','重置')}</button>
          </div>
        </div>}
        <div className="pad">
          {sheet && <div className="sheet-head">
            <span>{tr('Point a second device’s camera at all three cards. Tap a card to move it.', '用另一台设备的摄像头对准三张卡。轻点纸卡即可移动。')}</span>
            <button onClick={reset}><Icon id="reset"/>{tr('Reset','重置')}</button>
            <button ref={exitButton} onClick={closeSheet}><Icon id="close"/>{tr('Exit','退出')}</button>
          </div>}
          <div className="paper-stage" data-id="desk">
            {!sheet && <>
              <div className="zone left">VLAN 10</div><div className="zone right">VLAN 20</div>
              <Cables groups={groups} ready={ready} run={run}/>
            </>}
            <canvas ref={canvas} width={width*2} height={height*2} aria-hidden="true"/>
            {ports.map(i=>{
              const pos = position(groups,i)
              const dense = groups.every(n=>n===groups[i])
              const mark=marks[i]
              return <button key={i} data-card={name(i)} className={'card-hit'+(dense?' dense':'')}
                aria-label={tr('Move card ','移动纸卡 ')+name(i)+' · '+vlan(groups[i])}
                style={{left:pct(pos.x/width),top:pct(pos.y/height)}}
                disabled={covered} onPointerDown={e=>down(e,i)} onPointerMove={moving} onPointerUp={drop}
                onLostPointerCapture={()=>setDrag(null)}
                onClick={e=>{if(!e.detail) move(i,1-groups[i])}}
                onKeyDown={e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(i,e.key==='ArrowLeft'?0:1)}}}>
                {!inspect && ready && run > 0 && !sheet && <span key={run} className={'flow-badge ' + (i === 0 ? 'sends' : sendTo.includes(i) ? 'gets' : 'skip')} aria-hidden="true">
                  {i === 0 ? tr('Sender', '发送方') : sendTo.includes(i) ? tr('Received','收到') : tr('Filtered','隔离')}
                </span>}
                {inspect && !sheet && !drag && mark.hit &&
                  <span className="finder" style={{transform:'rotate('+mark.hit.angle+'rad)'}}><i/>{name(i)} · {Math.min(3,mark.n)}/3</span>}
              </button>
            })}
            {!sheet && isFirst && !inspect && <span className="try">{tr('Tap a card ↗','点一点纸卡 ↗')}</span>}
          </div>
          {!sheet && <>
          <div className="tools">
            <span className="marker-count" data-ready={ready} data-text={tr("Demo ", "模拟 ") + (drag ? "–" : marks.filter(m=>m.hit).length) + "/3"}><i/>{tr('Simulated cards','模拟纸卡')}　{drag ? '–' : marks.filter(m=>m.hit).length}/3</span>
            <button data-id="scan" aria-expanded={inspect} onClick={()=>{setCovered(false);setInspect(!inspect)}}><Icon id="scan"/>{tr('Scanner','查看识别')}</button>
            <button data-id="cards" ref={sheetButton} onClick={()=>{reset();setSheet(true)}}><Icon id="cards"/>{tr('Card display','全屏纸卡')}</button>
          </div>
          {inspect && <div className="under">
            <p>{tr('The camera algorithm reads the drawn pixels. All three IDs must stay stable for three frames.',
              '用相机算法读取画面像素。三张编码卡必须连续三帧稳定，才会更新接收方。')}</p>
            <button data-id="cover" aria-pressed={covered} onClick={()=>setCovered(!covered)}>
              {covered?tr('Reveal C','移开遮挡'):tr('Cover C','遮住 C')}</button>
          </div>}
          </>}
        </div>
      </section>
      {!sheet && <>
        <div className="heading"><h2>{tr('Explore the lab','继续探索')}</h2><span>{tr('One switch · No inter-VLAN routing','单台二层交换机 · 无跨 VLAN 路由')}</span></div>
        <section className="links">
          {([
            ['lab',lab,tr('Virtual lab','虚拟实验'),tr('Predict a broadcast, group five PCs and swap ports without breaking isolation.','预测广播、给五台电脑分组，再尝试始终隔离的端口互换。')],
            ['campus','./PaperNet-Lab.html#campus',tr('Campus challenge','校园网络挑战'),tr('A guest receives broadcasts from the grade server. Compare two ways to fix it.','访客能收到成绩服务器的广播。两种解法，哪一种会让学生也收到？')],
            ['camera','./PaperNet-Lab.html#camera',tr('Camera lab','实体纸卡实验'),tr('Use printed cards or a second screen. Camera video stays on this device.','使用打印纸卡或另一块屏幕。相机画面只在本机处理。')],
          ] as const).map(([icon,href,title,body])=><a className={'entry '+icon} key={icon} href={href}>
            <div><span><Icon id={icon}/></span><h3>{title}</h3><Icon id="next"/></div><p>{body}</p>
          </a>)}
        </section>
      </>}
    </main>
    {!sheet && <footer>
      <span>PaperNet 0.7.0</span>
      <a className="small-print" href="./PaperNet-Cards.pdf">{tr('A4 cards','打印纸卡')}</a>
      <a href="./PaperNet-Lab.html#self-check">{tr('Self-check','学习自测')}</a>
      <a href="./PaperNet-Field.html">{tr('Camera checks','纸卡验收')}</a>
      <a href="./PaperNet-Report.html">{tr('Classroom report','课堂报告')}</a>
      <a href="./PaperNet-Showcase.en.srt" download>{tr('Captions','英文字幕')}</a>
      <a href="https://github.com/ki123-gif/PaperNet">GitHub ↗</a>
    </footer>}
  </div>
}
createRoot(document.getElementById('root')!).render(<Home />)
