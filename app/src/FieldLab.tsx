import { useEffect, useEffectEvent, useReducer, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Board } from './board'
import { cell } from './vision'
import { PrintCards, useLabCamera } from './camera'
import { init, puzzle, reduce, type Event, type Game } from './engine'
import { advance, attempts, begin, canMiss, canRecord, covers, report, stillMs, type Run, type Sample } from './field'
import { soakMinutes, minuteMs, soakReport, type FieldMode } from './field'
import { CameraCycles, saveReport } from './CameraCycles'
import './style.css'
import './field.css'
import { FieldEvidence } from './FieldEvidence'

// The preparation diagram uses the same 6×6 marker dictionary as the A4 print sheet.
const cardImages = [0, 1, 2].map(id => {
  const cells = Array.from({ length: 36 }, (_, i) => {
    const x = i % 6, y = Math.floor(i / 6)
    return cell(id, x, y) ? `<rect x="${x}" y="${y}" width="1" height="1" fill="white"/>` : ''
  }).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 8 8">
    <rect x="-1" y="-1" width="8" height="8" rx=".32" fill="white"/>
    <g shape-rendering="crispEdges"><rect width="6" height="6"/>${cells}</g>
  </svg>`
  const url = 'data:image/svg+xml,' + encodeURIComponent(svg)
  return [url, url]
})

// Use the first lesson's normal camera controls and scoring, starting directly in edit mode.
const initial = (): Game => ({ ...init(puzzle('learn')), phase: 'edit' })
function fieldGame(g: Game, e: Event) {
  return e.type === 'start' ? initial() : reduce(g, e)
}

const clock = (s: number) => [Math.floor(s / 60), s % 60].map(n => String(n).padStart(2, '0')).join(':')

function SoakPanel({ run, current, seconds, restart }: {
  run: Run; current: Sample; seconds: number; restart: () => void
}) {
  const r = soakReport(run)
  const finished = run.stage === 'finished'
  const remaining = Math.max(0, soakMinutes * minuteMs / 1000 - seconds)
  const counts = r.total ?? {
    samples: current.samples - run.start.samples, allThree: current.complete - run.start.complete,
    moves: current.moves - run.start.moves,
  }
  const review = !!counts.moves || r.needsCoverageReview
  const message = r.status === 'size' ? '画面尺寸发生变化，请固定设备方向后重测。'
    : r.status === 'stopped' ? '已提前结束。完整分钟和已测总量均可导出。'
    : r.status === 'gap' ? '缺少有效检测样本，无法确认连续运行。'
    : '视频已中断或页面进入后台。请检查相机后重测。'
  return <>
    <div className="kicker"><b>连续运行</b><span>{finished ? '相机已关闭' : '第 ' + (r.minutes.length + 1) + ' 分钟'}</span></div>
    <h1>{finished ? r.complete ? review ? '完成，需复查' : '已运行 10 分钟' : '长测未完成' : '保持纸卡静止'}</h1>
    {!finished && <div className="field-time" role="timer">{clock(remaining)}</div>}
    <div className="minute-strip" aria-label={'已记录 ' + r.minutes.length + ' 个完整分钟'}>
      {Array.from({ length: soakMinutes }, (_, i) => {
        const m = r.minutes[i]
        return <span key={i} className={!m ? '' : m.moves || m.allThree < m.samples ? 'warn' : 'ok'}>
          {i + 1}
        </span>
      })}
    </div>
    <p className="fine">{finished
      ? !r.complete ? message : review ? '存在缺卡或移动，请核对逐分钟记录。' : '未检测到误移动。发热、卡顿等实际体验请另行记录。'
      : '保持页面在前台，记录每分钟的检测情况。请另记发热和卡顿。'}</p>
    <dl className="field-results">
      <div><dt>已测时长</dt><dd>{clock(Math.floor(r.total?.seconds ?? seconds))}</dd></div>
      <div><dt>三卡齐全 / 检测</dt><dd>{counts.allThree} / {counts.samples}</dd></div>
      <div><dt>累计移动</dt><dd>{counts.moves} 步</dd></div>
    </dl>
    {r.minutes.length > 0 && <details className="minute-log">
      <summary>逐分钟记录（{r.minutes.length}）</summary>
      <table><thead><tr><th>分钟</th><th>齐全 / 检测</th><th>Hz</th><th>步数</th></tr></thead>
        <tbody>{r.minutes.map((m, i) => <tr key={i}>
          <th>{i + 1}</th><td>{m.allThree} / {m.samples}</td><td>{m.detectionHz}</td><td>{m.moves}</td>
        </tr>)}</tbody>
      </table>
    </details>}
    {finished && <div className="actions">
      <button className="primary" data-id="export" onClick={() => saveReport('soak', r)}>导出长测 JSON</button>
      <button className="field-text" data-id="restart" onClick={restart}>清除记录，重新准备</button>
    </div>}
  </>
}

function Result({ run, restart }: { run: Run; restart: () => void }) {
  const r = report(run)
  const gaps = r.baseline && r.baseline.samples - r.baseline.allThree
  const reasons = {
    stopped: '本轮已提前停止，保留已完成步骤。',
    size: '画面尺寸发生变化。固定设备方向后重新测试。',
    stream: '视频中断或页面进入后台。检查相机后重新测试。',
    still: '静置时缺卡、未对齐或产生了移动。请检查光线和分界线后重测。',
    complete: r.meetsCounts ? '本轮计数符合目标。请人工复核实际动作与画面来源。'
      : '跨区目标为至少 9 次正确且无多计，遮挡需 3 次均无误动。',
    gap: '未获得有效样本。', running: '',
  }
  return <>
    <div className="kicker"><b>本轮记录</b><span>相机已关闭</span></div>
    <h1>{r.meetsCounts && !gaps ? '计数达标' : r.status === 'complete' ? '需要复查' : '测试未完成'}</h1>
    <p>{reasons[r.status]}</p>
    {!!gaps && <p className="alert">静置时有 {gaps} 次未检齐三张卡，需人工复核或重测。</p>}
    <dl className="field-results" data-id="result">
      <div><dt>静置</dt><dd>{r.baseline ? r.baseline.moves + ' 次移动' : '未完成'}</dd></div>
      <div><dt>跨区正确 / 已记录</dt><dd>{r.correct} / {r.crossings.length}</dd></div>
      <div><dt>跨区额外计数</dt><dd>{r.extra}</dd></div>
      <div><dt>遮挡无误动 / 已记录</dt><dd>{r.recovered} / {r.occlusions.length}</dd></div>
    </dl>
    {r.total && <p className="fine">{r.size} · 刷新 {r.total.refreshFps} fps · 检测 {r.total.detectionHz} Hz</p>}
    <p className="fine">导出仅含本轮计数、方向、时长和视频尺寸。请在现场记录表另记设备、光线和输入来源。</p>
    <div className="actions">
      <button className="primary" data-id="export" onClick={() => saveReport('actions', r)}>导出本轮 JSON</button>
      <button className="field-text" data-id="restart" onClick={restart}>清除记录，重新准备</button>
    </div>
  </>
}

function FieldLab() {
  const [g, send] = useReducer(fieldGame, undefined, initial)
  const cam = useLabCamera(g, send)
  const [mode, setMode] = useState<FieldMode>('actions')
  const [cycling, setCycling] = useState(false)
  const [reviewing, setReviewing] = useState(() => location.hash === '#evidence')
  const reviewEntry = useRef<HTMLButtonElement>(null)
  const [run, setRun] = useState<Run | null>(null)
  const [now, setNow] = useState(0)
  const frames = useRef(0)
  const previous = useRef<Sample | null>(null)
  const finished = run?.stage === 'finished'
  const active = !!run && !finished
  const stable = cam.aligned && cam.synced && g.c[1] === 1 && g.c[2] === 0
  const home = stable && g.c[0] === 0
  function sample(): Sample {
    return {
      ...cam.meter.current, frames: frames.current, time: performance.now(), moves: g.moves,
      side: g.c[0], fresh: cam.live && cam.fresh(), ready: stable,
      missingC: !cam.duplicates.length && !cam.marks[2].hit &&
        cam.marks.slice(0, 2).every((m, i) => m.hit && m.n >= 3 && m.group === g.c[i]),
    }
  }
  function record(action: 'tick' | 'record' | 'miss' | 'stop') {
    const current = sample()
    // Closing a track resets the detector counters. Preserve the last usable totals.
    const s = !cam.live && previous.current ? { ...previous.current, fresh: false } : current
    previous.current = s
    setNow(s.time)
    setRun(r => r && advance(r, s, action))
  }
  const tick = useEffectEvent(() => record('tick'))
  useEffect(() => {
    if (!active) return
    let animation = 0
    function count() {
      frames.current++
      animation = requestAnimationFrame(count)
    }
    animation = requestAnimationFrame(count)
    const interval = window.setInterval(tick, 100)
    return () => {
      cancelAnimationFrame(animation)
      clearInterval(interval)
    }
  }, [active])
  useEffect(() => {
    if (active && (!cam.live || cam.stalled)) tick()
  }, [active, cam.live, cam.stalled])
  useEffect(() => {
    if (finished && cam.live) cam.stop()
  }, [finished, cam.live])
  function start() {
    const s = sample()
    previous.current = s
    setNow(s.time)
    if (mode !== 'cycles') setRun(begin(s, mode))
  }
  function reset() {
    cam.stop()
    cam.clear()
    send({ type: 'start', p: puzzle('learn') })
    setCycling(false)
    setRun(null)
    previous.current = null
  }

  const seconds = run ? Math.max(0, Math.floor((now - run.start.time) / 1000)) : 0
  const remaining = Math.max(0, stillMs / 1000 - seconds)
  const c = run?.crossings.length ?? 0
  const o = run?.occlusions.length ?? 0
  const stages = [
    ['静置', '30 秒', !!run?.baseline && run.reason !== 'still'],
    ['跨区', c + ' / ' + attempts, c === attempts],
    ['遮挡', o + ' / ' + covers, o === covers],
  ] as const
  const phase = !run?.baseline || run.reason === 'still' ? 0 : c < attempts ? 1 : 2
  const s = sample()
  const warning = cam.stalled ? '视频暂停，检查相机连接'
    : cam.duplicates.length ? '检测到重复编号，每张卡只保留一份'
    : cam.brightness < 55 ? '画面过暗，请均匀补光'
    : cam.marks.some(m => m.hit && m.group === -1) ? '纸卡靠近分界线'
    : cam.marks.every(m => m.n >= 3) && (g.c[1] !== 1 || g.c[2] !== 0) ? '将 B 放右侧，C 放左侧'
    : '等待三张卡对齐'
  const heading = !cam.live ? '摆好三张纸卡' : home ? '已对齐，可以开始' : '请对齐纸卡'
  return <>
    <div hidden={reviewing}>
    <header><div className="wrap head">
      <div className="logo">
        <svg width="39" height="36" viewBox="0 0 42 36" aria-hidden="true">
          <path fill="#244fea" d="M2 31 9 3l14 10L38 2l2 30-18-7z" />
          <path fill="#719afa" d="M9 3l14 10-21 18z" />
          <path fill="#1439ba" d="M23 13l15-11-16 23L2 31z" />
          <path fill="#3465fb" d="M38 2l2 30-18-7z" />
        </svg>
        PaperNet
      </div>
      <strong>纸卡验收</strong>
      <button className="field-text" disabled={cam.live || cam.waiting} onClick={() => window.print()}>打印 A4 纸卡</button>
    </div></header>
    <div className="wrap field">
      <div className="field-toolbar">
      <div className="field-options" role="group" aria-label="验收项目">
        {([['actions', '纸卡动作'], ['soak', '10 分钟长测'], ['cycles', '相机开关 5 次']] as const)
          .map(([key, label]) => <button key={key} data-mode={key} aria-pressed={mode === key}
            disabled={!!run || cam.live || cam.waiting || cycling}
            onClick={() => { reset(); setMode(key) }}>{label}</button>)}
      </div>
      <button data-id="evidence" ref={reviewEntry} className="field-text"
        disabled={cam.waiting || cam.live || active} onClick={() => setReviewing(true)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 3h10l4 4v14H5zM9 17v-3m3 3V9m3 8v-5"/>
        </svg>汇总报告
      </button>
      </div>
      {mode === 'actions' && <ol className="field-stages">
        {stages.map(([label, count, done], i) => <li key={label} aria-current={phase === i && !finished ? 'step' : undefined}>
          <b>{done ? '✓' : '0' + (i + 1)}</b>{label}<span>{count}</span>
        </li>)}
      </ol>}
      <main>
        <section className="lab">
          <Board g={finished ? { ...g, c: g.p.start } : g} cam={cam} zh icons={cam.live ? null : cardImages} />
          <div className="caption">
            <strong className={stable && cam.live ? 'success' : ''}>{cam.live ? stable ? '三卡已对齐' : warning : '起始摆放示意'}</strong>
            <span>{cam.live ? '累计移动 ' + g.moves + ' 次' : 'A、C 在左侧，B 在右侧'}</span>
          </div>
        </section>
        <aside>
          {mode === 'cycles' ? <CameraCycles cam={cam} home={home} setCycling={setCycling} reset={reset} />
            : run?.mode === 'soak' ? <SoakPanel run={run} current={s} seconds={seconds} restart={reset} />
            : finished && run ? <Result run={run} restart={reset} /> : !run ? <>
            <div className="kicker"><b>准备工作</b><span>{mode === 'soak' ? '10 分钟' : '约 2 分钟'}</span></div>
            <h1>{heading}</h1>
            <p>按原尺寸打印纸卡，保留白边。让相机俯拍桌面，画面中 A 和 C 放左边，B 放右边。</p>
            <p>{mode === 'soak' ? '三卡对齐后手动开始。保持页面在前台，避免锁屏、旋转或移动纸卡。' : '保持光线均匀，三张卡都要完整入镜，避开中间虚线。'}</p>
            {!cam.live && <div className="field-guide">
              <b>本轮检查</b>
              {mode === 'soak' ? <>
                <span>每分钟保存一组计数</span>
                <span>记录缺卡、误动和检测频率</span>
                <span>完成后关闭相机，可导出 JSON</span>
              </> : <>
              <span>静置时有没有误切组</span>
              <span>每次移动是否只记一步</span>
              <span>遮挡后能否恢复识别</span>
              </>}
            </div>}
            {cam.error && <p role="alert" className="alert">{cam.error === 'NotAllowedError'
              ? '未获得相机权限。请在浏览器中允许本机页面使用相机后重试。'
              : '相机不可用。请检查设备连接及占用情况，并使用本机 localhost 或 HTTPS。'}</p>}
            <div className="actions">
              {cam.live
                ? <button className="primary" data-id="start" disabled={!home || !s.fresh} onClick={start}>{mode === 'soak' ? '开始 10 分钟长测' : '开始 30 秒静置'}</button>
                : <button className="primary" data-id="open" disabled={cam.waiting} onClick={() => void cam.open(() => {})}>
                  {cam.waiting ? '等待相机授权…' : '开启相机'}
                </button>}
            </div>
          </> : <>
            <div className="kicker"><b>正在测量</b><span>已用 {seconds} 秒</span></div>
            {run.stage === 'still' ? <>
              <h1>保持纸卡静止</h1>
              <div className="field-time" role="timer">{remaining} <small>秒</small></div>
              <progress value={30 - remaining} max="30" aria-label="静置进度" />
              <p>保持画面稳定。缺卡次数会单独记录，误切组需重测。</p>
              <p>三卡齐全 {s.complete - run.start.complete} / {s.samples - run.start.samples} 次</p>
            </> : run.stage === 'cross' ? <>
              <h1>将 A 移到{run.previous.side === 0 ? '右' : '左'}侧</h1>
              <p>第 {c + 1} 次。只移动 A，其他两张保持原位。放稳后确认一次，再按下一条指示移动。</p>
              <p role="status">本次识别到 {g.moves - run.previous.moves} 步，已记录 {c} 次跨区尝试。</p>
              <div className="actions">
                {canMiss(run, s) && <p className="fine">如果 A 已跨区但画面未识别，请将卡放回原位后记一次漏检。</p>}
                <button className="primary" data-id="record" disabled={!canRecord(run, s)} onClick={() => record('record')}>确认本次移动</button>
                {canMiss(run, s) && <button className="field-text" data-id="miss" onClick={() => record('miss')}>确认已尝试但漏检</button>}
              </div>
            </> : <>
              <h1>{run.stage === 'cover' ? '用手遮住 C 卡' : run.stage === 'recover' ? '移开遮挡' : '确认恢复情况'}</h1>
              <p>第 {o + 1} 次。只遮挡 C，等提示变化再移开手。保持所有纸卡原位。</p>
              <p role="status">{run.stage === 'cover' ? '等待 C 单独消失' : run.stage === 'recover' ? '等待三张卡重新稳定' : '已观察到 C 消失并恢复'} · 本次移动 {g.moves - run.previous.moves} 步</p>
              <div className="actions">
                <button className="primary" data-id="record" disabled={!canRecord(run, s)} onClick={() => record('record')}>确认本次遮挡与恢复</button>
              </div>
            </>}
          </>}
          {mode !== 'cycles' && !finished && (cam.live || cam.waiting) &&
            <button className="field-text" data-id="stop" onClick={() => active ? record('stop') : reset()}>
              {active ? '结束测量并关闭相机' : cam.waiting ? '取消等待' : '关闭相机'}
            </button>}
        </aside>
      </main>
      <p className="field-foot">PaperNet 1.0.0-beta.1 · 仅在本机处理视频，不录音、不保存图像。计数无法区分模拟画面和真实纸卡。</p>
    </div>
    </div>
    {reviewing ? <FieldEvidence onBack={() => {
      if (location.hash === '#evidence') {
        try { history.replaceState(null, '', location.href.split('#')[0]) }
        catch { /* File previews may restrict history. The local controls still work. */ }
      }
      setReviewing(false)
      requestAnimationFrame(() => reviewEntry.current?.focus())
    }}/> : <PrintCards />}
  </>
}
createRoot(document.getElementById('root')!).render(<FieldLab />)
