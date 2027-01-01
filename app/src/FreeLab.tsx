import { useEffect, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { name, names, vlan } from './engine'
import { analyze, computers, decode, delivered, edit, encode, groups, history, origin, permits,
  preset, presets, revise, type Action, type Network, type Side } from './network'
import { NetBoard } from './NetBoard'
import { Comparison, Dialog, Matrix, Share, reasonText, trFor } from './ExperimentTools'
import { icons } from './models'
import './free.css'

const glyphs = {
  add:'M12 5v14M5 12h14', undo:'M4 10h10a6 6 0 1 1 0 12h-4M4 10l6-6M4 10l6 6',
  redo:'M20 10H10a6 6 0 1 0 0 12h4m6-12-6-6m6 6-6 6',
  reset:'M3 11a9 9 0 1 1 2.6 7M3 4v7h7', play:'M7 4v16l13-8z', pause:'M8 5v14m8-14v14',
  next:'M6 5l10 7L6 19zm13 0v14', close:'M5 5l14 14M19 5 5 19',
  link:'M9 15l6-6M7.5 10L5 12.5a4.6 4.6 0 0 0 6.5 6.5l2.5-2.5M10 7.5 12.5 5a4.6 4.6 0 1 1 6.5 6.5L16.5 14',
  matrix:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18m6-18v18',
  trash:'M4 6h16M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',
  pin:'M8 3h8m-7 0v7l-4 5h14l-4-5V3m-3 12v6',
  wire:'M6 12H3V5h7v7H6v4h12v-4m-4-7h7v7h-7zM12 16v4',
  light:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zm1 4h4',
  drop:'M6 9l6 6 6-6', send:'M3 11 21 3l-8 18-2-8zM11 13 21 3', check:'m5 12 4 4L19 6',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01',
  share:'M12 15V2m-5 5 5-5 5 5M5 11H3v10h18V11h-2', arrow:'M5 12h14m-6-6 6 6-6 6',
}
function Icon({id}:{id:keyof typeof glyphs}){
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" aria-hidden="true"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={glyphs[id]}/></svg>
}

const initial = decode(location.hash.slice(1))
const boot = initial?.network ?? preset(0)
const home = import.meta.env.DEV ? './home.html' : './index.html'
const groupColors = ['#2356e4','#00816e','#b25e07']
const tone = (i:number) => ({'--tone':groupColors[i]} as CSSProperties)
type Question = { picks:number[]; none:boolean; checked:boolean }
const question = ():Question => ({picks:[],none:false,checked:false})

function Lab(){
  const [zh,setZh]=useState(()=>{try{return localStorage.getItem('pn-lang')==='zh'}catch{return false}})
  const tr=trFor(zh)
  const [book,setBook]=useState(()=>history(boot))
  const net=book.now
  const [base,setBase]=useState(boot)
  const [saved,save]=useState<Network|null>(null)
  const [focus,select]=useState(net.sender)
  const chosen=net.ports[focus]?focus:net.sender
  const pc=net.ports[chosen]!
  const ids=computers(net)
  const source=origin(net)
  const {results,recipients,hops,transit}=analyze(net)
  const [step,setStep]=useState(-1)
  const [playing,play]=useState(false)
  const [modal,open]=useState<'share'|'matrix'|'help'|null>(null)
  const [quiz,ask]=useState<Question|null>(initial?.quiz ? question() : null)
  const [badCode,warn]=useState(!!location.hash&&!initial)
  const guessing=!!quiz&&!quiz.checked
  const [presetIndex,setPreset]=useState(presets.findIndex(p=>p.code===encode(boot)))
  const finished=step===hops.length && step>=0
  const hop=hops[step]
  const canSend=source.side>=0
  const correct=quiz?.checked && quiz.picks.length===recipients.length && quiz.picks.every(i=>recipients.includes(i))
  const show=(ids:number[])=>names(ids)||tr('Nobody','无人')

  useEffect(()=>{
    document.documentElement.lang=zh?'zh-CN':'en'
    document.title=tr('PaperNet · Free lab','PaperNet · 自由实验')
    try {localStorage.setItem('pn-lang',zh?'zh':'en')} catch {}
  },[zh])
  useEffect(()=>{
    if(!playing || modal || step<0 || step>=hops.length)return
    const timer=window.setTimeout(()=>{
      if(step+1===hops.length)play(false)
      setStep(step+1)
    },1200)
    return ()=>clearTimeout(timer)
  },[playing,step,modal,hops.length])
  function stop(){play(false);setStep(-1)}
  function change(op:Network|'undo'|'redo', target?:number){
    if(guessing)return
    stop()
    ask(null)
    const next=revise(book,op)
    setBook(next)
    const nextId=target??chosen
    select(next.now.ports[nextId]?nextId:next.now.sender)
  }
  function modify(action:Action,target?:number){
    change(edit(net,action),target)
  }
  function load(n:Network,q=false) {
    stop();save(null);warn(false);select(n.sender);setBase(n)
    setBook(history(n))
    ask(q?question():null)
    setPreset(presets.findIndex(p=>p.code===encode(n)))
    try {window.history.replaceState(null,'',location.pathname+location.search)} catch {}
  }
  useEffect(()=>{
    const current=()=>{
      if(!location.hash)return
      const decoded=decode(location.hash.slice(1))
      if(decoded)load(decoded.network,decoded.quiz)
      else warn(true)
    }
    window.addEventListener('hashchange',current)
    return ()=>window.removeEventListener('hashchange',current)
  },[])
  function revealBoard(){
    if(window.matchMedia('(max-width:900px)').matches){
      requestAnimationFrame(()=>document.querySelector('.canvas-panel')?.scrollIntoView({block:'nearest'}))
    }
  }
  function mark(id:number){
    if(!quiz||quiz.checked||id===net.sender)return
    ask({...quiz,none:false,picks:quiz.picks.includes(id)?quiz.picks.filter(i=>i!==id):[...quiz.picks,id].sort()})
  }
  function start(){
    if(!canSend||guessing)return
    if(playing){play(false);return}
    revealBoard()
    if(step<0||finished)setStep(0)
    play(true)
  }
  function startQuiz(){
    if(!canSend)return
    stop();select(net.sender);ask(question());revealBoard()
  }
  function showPath(){
    if(!quiz||(!quiz.picks.length&&!quiz.none))return
    ask({...quiz,checked:true})
    setStep(0);play(true);revealBoard()
  }
  function openTool(key:NonNullable<typeof modal>){
    if(playing)play(false)
    open(key)
  }
  const linkText=groups.filter(g=>permits(net,g)).map(g=>(g+1)*10).join(' · ')||tr('None','无')
  const caption=hop?.kind==='ingress'
    ? tr(name(net.sender)+' sends a frame to SW'+(source.side+1)+' on '+vlan(source.group)+'.',
        name(net.sender)+' 通过 '+vlan(source.group)+' 把广播帧送入 SW'+(source.side+1)+'。')
    : hop?.kind==='local' ? (hop.to.length
      ? tr('Local delivery to '+names(hop.to)+'.','同一台交换机向 '+names(hop.to)+' 转发。')
      : tr('No other local port is in this VLAN.','本机没有接入同一 VLAN 的其他设备。'))
    : hop?.kind==='trunk' ? (!net.linked
      ? tr('The trunk is down. The frame stops here.','互联链路已断开，广播止于这台交换机。')
      : !transit ? tr(vlan(source.group)+' is blocked on the trunk.',vlan(source.group)+' 未被互联链路放行。')
      : tr(vlan(source.group)+' crosses the trunk to SW'+(2-source.side)+'.',vlan(source.group)+' 通过互联链路到达 SW'+(2-source.side)+'。'))
    : hop?.kind==='remote' ? (hop.to.length
      ? tr('The second switch forwards to '+names(hop.to)+'.','另一台交换机向 '+names(hop.to)+' 转发。')
      : tr('No matching access port on the other switch.','另一台交换机没有接入同组的设备。'))
    : finished ? tr('Broadcast complete. Receivers · ','广播完成。接收方为 ')+show(recipients)
    : guessing ? tr('Choose all receivers, or choose nobody.','选出所有接收方，或选择“无人”。')
    : !canSend ? tr('Connect the sender before sending a broadcast.','请先把发送方接到交换机。')
    : tr('Select a computer to edit it. Drag to either side to reconnect.','点击电脑进行配置，拖到左区或右区可以更换交换机。')
  const label=playing ? tr('Pause','暂停') : finished ? tr('Replay','重新播放') :
    step>=0?tr('Continue','继续播放'):tr('Send broadcast','发送广播')
  return <>
    <header><div className="wrap mast">
      <a className="brand" href={home} aria-label={tr('PaperNet home','返回首页')}>
        <svg width="36" viewBox="0 0 42 36" aria-hidden="true"><path fill="#2455ef" d="M2 31 9 3l14 10L38 2l2 30-18-7z"/><path fill="#779cff" d="M9 3l14 10-21 18z"/><path fill="#1239af" d="M23 13l15-11-16 23L2 31z"/></svg>PaperNet
      </a><h1>{tr('Free lab','自由实验')}</h1>
      <nav>
        <button className="help" aria-label={tr('Help','帮助')} onClick={()=>openTool('help')}><Icon id="help"/></button>
        <button data-id="language" onClick={()=>setZh(!zh)}>{zh?'English':'中文'}</button>
        <button className="share" data-id="share" disabled={guessing} onClick={()=>openTool('share')}><Icon id="share"/>{tr('Share','分享实验')}</button>
      </nav>
    </div></header>
    <main className="wrap">
    {badCode&&<div className="warning" role="alert">{tr('Invalid code. Check the experiment code and try again.','实验码无效，请检查后重试。')}
      <button onClick={()=>warn(false)} aria-label={tr('Dismiss','关闭')}><Icon id="close"/></button></div>}
    <div className="tools">
      <div className="picker">
        <Icon id="wire"/>
        <select data-id="preset" disabled={guessing} aria-label={tr('Example network','示例网络')}
          value={presetIndex} onChange={e=>load(preset(Number(e.target.value)))}>
          {presetIndex===-1&&<option value={-1} disabled>{tr('Shared lab','共享实验')}</option>}
          {presets.map((p,i)=><option value={i} key={i}>{zh?p.zh:p.en}</option>)}
        </select>
        <Icon id="drop"/>
      </div>
      <button className="add" data-id="add" disabled={guessing||ids.length===5} onClick={()=>{
        const balance=ids.reduce((a,i)=>a+(net.ports[i]!.side===0?1:net.ports[i]!.side===1?-1:0),0)
        modify({type:'add',side:balance>0?1:0},net.ports.indexOf(null))
      }}><Icon id="add"/>{tr('Add PC','添加电脑')}</button>
      <div className="edits">
        {(['undo','redo','reset'] as const).map((cmd,i)=>{
          const title=[tr('Undo','撤销'),tr('Redo','重做'),tr('Reset','重置')][i]
          return <button key={cmd} data-id={cmd} aria-label={title} title={title}
            disabled={guessing||(cmd==='undo'?!book.past.length:cmd==='redo'?!book.future.length:false)}
            onClick={()=>cmd==='reset'?change(base,base.sender):change(cmd)}><Icon id={cmd}/>{cmd==='reset'&&<span>{title}</span>}</button>
        })}
      </div>
      <div className="extras">
        <button data-id="save" disabled={guessing} aria-pressed={!!saved} onClick={()=>save(saved?null:net)}><Icon id="pin"/>{saved?tr('End comparison','结束对比'):tr('Compare changes','记录对比')}</button>
        <button data-id="matrix" disabled={guessing} onClick={()=>openTool('matrix')}><Icon id="matrix"/>{tr('Matrix','广播矩阵')}</button>
      </div>
    </div>
    {saved&&!guessing&&<Comparison baseline={saved} net={net} zh={zh} restore={()=>change(saved,saved.sender)} clear={()=>save(null)}/>}
    <div className="layout">
      <section className="canvas-panel" aria-label={tr('Network','网络拓扑')}>
        <NetBoard net={net} zh={zh} chosen={chosen} hop={hop} paused={!playing} transit={transit}
          choose={id=>select(id)} connect={(id,side)=>modify({type:'connect',id,side},id)}
          toggleLink={()=>modify({type:'link'})} guessing={guessing} picks={quiz?.picks??[]} mark={mark}
          highlight={finished?recipients:hop?.kind==='remote'||hop?.kind==='local'?hop.to:undefined}/>
        <div className="bridge">
          <button className="on-off" data-id="link" aria-pressed={net.linked} disabled={guessing} onClick={()=>modify({type:'link'})}>
            <span className="switch"/>{tr('Trunk','互联链路')}
          </button>
          <div className="permit">
            <span>{tr('Allowed VLANs','允许通过的 VLAN')}</span>
            {groups.map(g=><button key={g} data-allow={g} style={tone(g)} disabled={guessing} aria-pressed={permits(net,g)}
              onClick={()=>modify({type:'permit',group:g})}>{permits(net,g)&&<Icon id="check"/>}{(g+1)*10}</button>)}
          </div>
        </div>
        <div className="route">
          <div className="flow-caption" aria-live="polite" data-id="caption"><Icon id={step<0?'light':'send'}/><span>{caption}</span></div>
          {guessing?<div className="guessing-tip">{tr('Check your prediction to reveal the path.','验证预测后可查看完整路径。')}</div>:<div className="steps">
            {hops.map((s,i)=><button key={s.kind} data-step={i} disabled={guessing} aria-pressed={step===i}
              onClick={()=>{play(false);setStep(i)}}><b>{i+1}</b>{[tr('Send','发出'),tr('Local','本机'),tr('Trunk','互联'),tr('Remote','对端')][i]}</button>)}
            {step>=0&&<button data-id="stop" aria-label={tr('End trace','结束回放')} onClick={stop}><Icon id="close"/></button>}
          </div>}
          {!guessing&&<div className="mobile-play">
            <button className="guess" data-id="quick-quiz" disabled={!canSend} onClick={startQuiz}><Icon id="light"/>{tr('Predict','先预测')}</button>
            <button className="primary" data-id="quick-send" disabled={!canSend} onClick={start}>
              <Icon id={playing?'pause':'play'}/>{label}
            </button>
          </div>}
          {quiz?.checked&&<div className={'mobile-verdict review'+(correct?' passed':'')}>
            {correct?tr('Correct prediction','预测正确'):tr('Your guess','你的选择')+' '+show(quiz.picks)+' · '+tr('Actual','实际')+' '+show(recipients)}
          </div>}
        </div>
      </section>
      <aside>
        {guessing && quiz ? <section className="panel question">
          <div className="overline"><Icon id="light"/>{tr('PREDICT','预测实验')}</div>
          <h2>{tr('Who receives '+name(net.sender)+'’s broadcast?','谁会收到 '+name(net.sender)+' 的广播？')}</h2>
          <p>{tr('Check the cables and allowed VLANs. You can choose more than one computer.','观察接线和允许通过的 VLAN，可选多台电脑。')}</p>
          <div className="answers">
            {ids.filter(id=>id!==net.sender).map(id=><button key={id} data-answer={name(id)} aria-pressed={quiz.picks.includes(id)} onClick={()=>mark(id)}>
              <img src={icons[id][net.ports[id]!.group]} alt=""/>{name(id)}{quiz.picks.includes(id)&&<Icon id="check"/>}
            </button>)}
            <button data-answer="none" aria-pressed={quiz.none} onClick={()=>ask({...quiz,picks:[],none:!quiz.none})}>{tr('Nobody','无人')}</button>
          </div>
          <button className="primary" data-id="submit" onClick={showPath} disabled={!quiz.none&&!quiz.picks.length}>{tr('Check and trace','验证并回放')}<Icon id="arrow"/></button>
          <button className="leave" onClick={()=>ask(null)}>{tr('Return to editing','返回编辑')}</button>
        </section> : <>
        <section className="panel config">
          <div className="part">
            <span className="mini" style={tone(pc.group)}>{name(chosen)}</span>
            <h2>{tr('Computer ','电脑 ')+name(chosen)}</h2>
            <button className="remove" aria-label={tr('Remove computer','移除电脑')} data-id="remove" disabled={ids.length<=2}
              title={ids.length<=2?tr('Keep at least two computers','至少保留两台电脑'):tr('Remove computer','移除电脑')}
              onClick={()=>modify({type:'remove',id:chosen})}><Icon id="trash"/></button>
          </div>
          <fieldset><legend>{tr('Connected to','接入交换机')}</legend><div className="segment">
            {([0,1,-1] as Side[]).map(s=><button key={s} data-side={s} aria-pressed={pc.side===s}
              onClick={()=>modify({type:'connect',id:chosen,side:s})}>{s<0?tr('Unplug','拔线'):'SW'+(s+1)}</button>)}
          </div></fieldset>
          <fieldset><legend>{tr('Access VLAN','端口 VLAN')}</legend><div className="segment colors">
            {groups.map(g=><button key={g} data-group={g} aria-pressed={pc.group===g} style={tone(g)}
              onClick={()=>modify({type:'vlan',id:chosen,group:g})}><i/>{(g+1)*10}</button>)}
          </div></fieldset>
        </section>
        <section className="panel test">
          {quiz?.checked&&<div className={'review'+(correct?' passed':'')} data-id="review" role="status">
            <b>{correct?tr('Correct prediction','预测正确'):tr('Check the highlighted path','对照路径再看一下')}</b>
            <span>{tr('Your guess','你的选择')}　{show(quiz.picks)} · {tr('Actual','实际')}　{show(recipients)}</span>
          </div>}
          <div className="part">
            <h2>{tr('Broadcast','广播实验')}</h2>
            <button className="guess" data-id="quiz" disabled={!canSend} onClick={startQuiz}><Icon id="light"/>{tr('Predict','先预测')}</button>
          </div>
          <div className="sender">
            <label>{tr('From','发送方')}
              <select data-id="sender" value={net.sender} onChange={e=>modify({type:'sendFrom',id:+e.target.value},+e.target.value)}>
                {ids.map(i=><option key={i} value={i}>{name(i)}{net.ports[i]!.side<0?' ×':''}</option>)}
              </select>
            </label>
            <Icon id="arrow"/>
            <strong data-id="recipients" aria-label={tr('Receivers','接收方')}>{canSend?show(recipients):'—'}</strong>
          </div>
          <div className="results">
            {results.filter(r=>r.id!==net.sender).map(({id,reason})=>
              <button key={id} data-result={name(id)} data-reason={reason} onClick={()=>select(id)}>
                <b>{name(id)}</b><span>{reasonText(reason,zh)}</span>
                <span className={delivered(reason)?'success':'muted'}>{delivered(reason)?tr('Receives','收到'):tr('No frame','未收到')}</span>
              </button>)}
          </div>
          <button className="primary" data-id="send" disabled={!canSend} onClick={start}>
            <Icon id={playing?'pause':'play'}/>{label}
          </button>
        </section>
        </>}
      </aside>
    </div>
    <footer><span>{tr('PaperNet 1.0 beta · Layer 2 simulation','PaperNet 1.0 测试版 · 二层网络模拟')}</span>
      <a href="./PaperNet-AR.html">{tr('AR cards','AR 纸卡')}</a>
      <a href="./PaperNet-Lab.html">{tr('Guided lab','闯关实验')}<Icon id="arrow"/></a>
    </footer>
    </main>
    {modal==='share'&&<Share net={net} zh={zh} load={load} close={()=>open(null)}/>}
    {modal==='matrix'&&<Matrix net={net} zh={zh} close={()=>open(null)}/>}
    {modal==='help'&&<Dialog title={tr('How to experiment','自由实验指南')} close={()=>open(null)}>
      <h3>{tr('1 · Build a network','1 · 搭建网络')}</h3>
      <p>{tr('Each computer is attached to one access port. Select it to change its switch or VLAN. Drag to the left or right switch, or drop on the divider to unplug. Keyboard controls are ←, → and Delete.',
        '点击电脑修改接线与 VLAN。拖到左侧接 SW1，右侧接 SW2，放在中间窄条会拔线。键盘可使用 ←、→ 和 Delete。')}</p>
      <h3>{tr('2 · Follow the broadcast','2 · 追踪一次广播')}</h3>
      <p>{tr('A switch floods a broadcast to other connected ports in its VLAN. The trunk joins the switches. It must be on and allow that VLAN for the other switch to receive a frame.',
        '交换机把广播转发到本机同一 VLAN 的其他已连接端口。互联链路（Trunk）连接两台交换机，只有链路开启且放行对应 VLAN，另一台交换机才能收到帧。')}</p>
      <p>{tr('Allowed on this trunk','当前互联放行')}　{net.linked?linkText:tr('Link down','链路已断开')}</p>
      <h3>{tr('3 · Change one thing','3 · 一次只改一个条件')}</h3>
      <p>{tr('Save a comparison, turn off VLAN 10 on the trunk and compare receivers. Select Matrix for every pair. Share a question so someone else can predict before seeing the result.',
        '点“记录对比”，取消放行 VLAN 10，观察哪些接收方消失。广播矩阵可查看任意两台设备的结果。分享时勾选预测选项，可让同学先作答。')}</p>
      <p>{tr('This simulation uses three VLANs, two switches and one trunk. There is no routing and no real traffic. Steps are slowed for teaching.',
        '这里模拟三组 VLAN、两台交换机和一条互联链路。无跨 VLAN 路由。步骤为教学分解，不发送真实流量。')}</p>
    </Dialog>}
  </>
}
createRoot(document.getElementById('root')!).render(<Lab/>)
