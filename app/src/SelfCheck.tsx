import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Board } from './board'
import {
  ids, init, members, name, names, recipients, reduce, same, shortest, transition, vlan,
  type Action, type Event, type Puzzle,
} from './engine'
import {
  assess, choices, difficulties, drills, forms, moveFor, otherForm, studyCsv, VisibleTime,
  type Attempt, type Difficulty, type Form, type PracticeLog, type Results,
} from './study'

type Language = (en: string, cn: string) => string
type Display = { zh: boolean; tr: Language; icons: string[][] | null }
type Session =
  | { step: 'intro' }
  | { step: 'before'; form: Form }
  | { step: 'practice'; before: Attempt }
  | { step: 'after'; before: Attempt; practice: PracticeLog }
  | { step: 'done'; results: Results }

const duration = (n: number) =>
  [Math.floor(n / 60), n % 60].map(v => String(v).padStart(2, '0')).join(':')
const who = (ports: number[], tr: Language) => names(ports) || tr('Nobody', '无人')
const moveText = (a: Action) => name(a.port) + ' → ' + vlan(a.to)
function goal(p: Puzzle, tr: Language) {
  const pair = names(members(p.target, 0)), single = names(members(p.target, 1))
  return tr(`Connect ${pair} and isolate ${single}.`, `让 ${pair} 互通，隔离 ${single}。`)
}
// Explain the particular constraint violated by the chosen port change.
function mismatch(p: Puzzle, c: number[], tr: Language) {
  const [a, b] = members(p.target, 0)
  const single = name(members(p.target, 1)[0])
  return c[a] !== c[b]
    ? tr(`${name(a)} and ${name(b)} are still in different VLANs.`,
        `${name(a)} 和 ${name(b)} 仍在不同的 VLAN，无法互通。`)
    : tr(`All three PCs share a VLAN, so ${single} can still receive their broadcasts.`,
        `三台电脑都在同一个 VLAN，${single} 仍能收到另外两台的广播。`)
}

function useClock() {
  const [clock] = useState(() => new VisibleTime())
  useLayoutEffect(() => {
    const sync = () => clock.setVisible(!document.hidden, performance.now())
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [clock])
  return () => clock.seconds(performance.now())
}
function Timer({ read }: { read: () => number }) {
  const [seconds, set] = useState(read)
  useEffect(() => {
    const tick = setInterval(() => set(read()), 250)
    return () => clearInterval(tick)
  }, [read])
  return <span role="timer" className="study-timer">{duration(seconds)}</span>
}

function Intro({ tr, icons, start }: Display & { start: (form: Form) => void }) {
  const [first, choose] = useState<Form>('I')
  return (
    <main className="study-card study-intro">
      <div className="study-cover">
        <div className="study-art" aria-hidden="true">
          {[3, 4].map((i, v) => icons
            ? <img key={i} src={icons[i][v]} alt="" />
            : <b key={i}>{name(i)}</b>)}
          <span>SW–01</span>
        </div>
        <h1>{tr('Who gets the broadcast?', '广播会发给谁？')}</h1>
        <p>{tr('Make a prediction, try a few networks, then test your reasoning on a new layout.',
          '先独立判断，再动手调整网络，最后换一个布局检验自己的理解。')}</p>
      </div>
      <div className="study-setup">
        <ol>
          <li><b>{tr('Before practice', '前测')}</b>{tr('Predict who receives the frame and choose a port change. Explain your reasoning aloud.',
            '选出接收方和要调整的端口，口头说明理由。')}</li>
          <li><b>{tr('Practice', '动手练习')}</b>{tr('Solve at least one puzzle. Aim for 10 minutes of practice.',
            '至少完成一题，建议独立练习 10 分钟。')}</li>
          <li><b>{tr('After practice', '后测')}</b>{tr('Try a new sender. See both answers only at the end.',
            '换一台电脑发送广播。提交后一起查看两题解析。')}</li>
        </ol>
        <div className="study-order">
          {tr('Question order', '出题顺序')}
          <div className="answers" role="group" aria-label={tr('Question order', '出题顺序')}>
            {(['I', 'II'] as const).map(f => (
              <button key={f} data-form={f} aria-pressed={first === f} onClick={() => choose(f)}>
                {f} → {otherForm(f)}
              </button>
            ))}
          </div>
        </div>
        <button className="primary" data-id="begin" onClick={() => start(first)}>{tr('Start self-check', '开始自测')}</button>
        <p className="study-note">{tr('No recording or uploads. Leaving or refreshing clears your answers. You can save a CSV at the end.',
          '不录音、不录像、不上传。退出或刷新即清除作答，结束后可自行导出 CSV。')}</p>
      </div>
    </main>
  )
}

function Receivers({ tr, p, guess, select }: {
  tr: Language; p: Puzzle; guess: number[] | null; select: (g: number[]) => void
}) {
  const sender = name(p.source)
  return (
    <fieldset>
      <legend>{tr(`PC ${sender} broadcasts. Who receives it?`, `${sender} 发送广播，谁会收到？`)}</legend>
      <div className="answers">
        {choices(p).map((answer, i) => (
          <button key={i} data-receiver={names(answer) || 'none'} aria-pressed={!!guess && same(guess, answer)}
            onClick={() => select(answer)}>
            {who(answer, tr)}<i />
          </button>
        ))}
      </div>
    </fieldset>
  )
}

function TestQuestion({ zh, icons, tr, form, submit }: Display & {
  form: Form; submit: (a: Attempt) => void
}) {
  const [guess, select] = useState<number[] | null>(null)
  const [port, setPort] = useState<number | null>(null)
  const read = useClock()
  const p = forms[form]
  return (
    <main>
      <section className="lab">
        <Board g={init(p)} zh={zh} icons={icons} />
        <div className="caption">{tr('Use this starting layout for both questions. Say why you chose each answer.',
          '两问都以图中的初始分组为准。提交前，请口头说明你的判断理由。')}</div>
      </section>
      <aside>
        <div className="kicker"><b>{tr('QUESTION ', '题组 ')}{form}</b><Timer read={read} /></div>
        <Receivers tr={tr} p={p} guess={guess} select={select} />
        <fieldset>
          <legend>{goal(p, tr)} {tr('Which one port would you move?', '只改一个端口，怎么改？')}</legend>
          <div className="answers study-ports">
            {ids(p.start.length).map(i => (
              <button key={i} data-port={name(i)} aria-pressed={i === port} onClick={() => setPort(i)}>
                {moveText(moveFor(p, i))}<i />
              </button>
            ))}
          </div>
        </fieldset>
        <div className="actions">
          <button className="primary" data-id="submit" disabled={!guess || port === null}
            onClick={() => guess && port !== null && submit(assess(form, guess, port, read()))}>
            {tr('Submit both answers', '提交两项答案')}
          </button>
        </div>
      </aside>
    </main>
  )
}

function Practice({ zh, tr, icons, finish }: Display & { finish: (log: PracticeLog) => void }) {
  const read = useClock()
  const [game, set] = useState(() => init(drills[0]))
  const [count, setCount] = useState(0)
  const [hinted, setHinted] = useState(false)
  const [guess, select] = useState<number[] | null>(null)
  const { p, phase, c } = game
  const send = (e: Event) => set(g => reduce(g, e))
  const predict = phase === 'predict', review = phase === 'review', passed = phase === 'passed'
  const solved = count + Number(passed)
  const sender = name(p.source)
  const actual = recipients(c, p.source)
  const tip = shortest(p, c)?.[0]
  function next() {
    setHinted(game.usedHelp || hinted)
    setCount(solved)
    set(init(drills[solved % drills.length]))
    select(null)
    window.scrollTo(0, 0)
  }
  return (
    <main>
      <section className="lab">
        <Board key={count} g={game} zh={zh} icons={icons} send={send} />
        <div className="caption" role="status">
          {predict ? tr('Practice only. Check your prediction, then change the network.',
              '练习题会即时反馈。先预测接收方，再调整网络。')
            : tr(`Broadcast from ${sender} in ${vlan(c[p.source])} → `, `${sender} 从 ${vlan(c[p.source])} 发送广播 → `) + who(actual, tr)}
        </div>
      </section>
      <aside>
        <div className="kicker">
          <b>{tr('SOLVED ', '已完成 ')}{solved}</b>
          <span><Timer read={read} /> / {tr('10 min goal', '建议 10 分钟')}</span>
        </div>
        {predict ? (
          <Receivers tr={tr} p={p} guess={guess} select={select} />
        ) : <>
          <h1>{review
            ? same(game.guess!, actual) ? tr('Correct prediction', '预测正确') : tr('Trace the broadcast', '看看转发路径')
            : passed ? tr('Network complete', '分组成功') : tr('Change the network', '调整端口分组')}</h1>
          {review ? (
            <p>{tr('You chose ', '你的预测为 ') + who(game.guess!, tr) +
              tr('. Only other ports in the sender’s VLAN receive a copy. The switch skips the incoming port.',
                '。只有与发送方同属一个 VLAN 的其他端口会收到广播，交换机不会把帧发回来源端口。')}</p>
          ) : <>
            <strong>{goal(p, tr)}</strong>
            <p>{passed
              ? tr('Try another layout or take the final question when you’re ready.',
                '可以继续练习其他布局，准备好后再进入后测。')
              : tr('Tap or drag a PC, or focus it and use an arrow key. Watch the receivers change.',
                '点击或拖动电脑，也可选中后按方向键。观察广播接收者如何变化。')}</p>
            {game.checked && !passed && <p role="status" className="alert">
              {mismatch(p, c, tr)}
            </p>}
            {game.hint > 0 && tip && <p role="status" className="alert">{game.hint === 1
              ? tr('Keep the pair in one VLAN and the third PC in the other.', '让目标中的两台电脑共用一个 VLAN，第三台单独一组。')
              : moveText(tip)}</p>}
          </>}
        </>}
        <div className="actions">
          {predict ? (
            <button className="primary" data-id="predict" disabled={!guess} onClick={() => {
              if (guess) set(reduce(reduce(game, { type: 'predict', guess }), { type: 'skip' }))
            }}>{tr('Check prediction', '验证预测')}</button>
          ) : review ? (
            <button className="primary" data-id="edit" onClick={() => send({ type: 'edit' })}>
              {tr('Adjust ports', '开始调整')}
            </button>
          ) : passed ? (
            <button className="primary" data-id="another" onClick={next}>{tr('Practice another', '继续练习')}</button>
          ) : <>
            <button className="primary" data-id="verify" onClick={() => send({ type: 'verify' })}>
              {tr('Check network', '验证配置')}
            </button>
            <div className="secondary">
              {tip && game.hint < 2 && <button data-id="hint" onClick={() => send({ type: 'hint' })}>
                {game.hint ? tr('Show move', '查看下一步') : tr('Hint', '提示')}
              </button>}
              {!!game.moves && <button data-id="undo" onClick={() => send({ type: 'undo' })}>{tr('Undo', '撤销')}</button>}
            </div>
          </>}
          {solved > 0 && <button className="study-end" data-id="post"
            onClick={() => finish({ seconds: read(), solved, usedHint: hinted || game.usedHelp })}>
            {tr('Start final question', '进入后测')} →
          </button>}
        </div>
      </aside>
    </main>
  )
}

function AnswerCard({ tr, attempt: a, title }: { tr: Language; attempt: Attempt; title: string }) {
  const p = forms[a.form], sender = name(p.source)
  const trial = transition(p, p.start, a.move)
  const rows = [
    [tr('Receivers', '接收方'), who(a.guess, tr), who(a.actual, tr), a.broadcast],
    [tr('Port change', '端口调整'), moveText(a.move), moveText(a.optimal), a.grouping],
  ] as const
  return (
    <section className="study-card study-review" data-result={a.form}>
      <div className="kicker"><b>{title} · {a.form}</b><span className="study-timer">{duration(a.seconds)}</span></div>
      <h2>{Number(a.broadcast) + Number(a.grouping)} / 2 {tr('correct', '项正确')}</h2>
      <p>{tr(`Sender ${sender}. `, `发送方 ${sender}。`)}{goal(p, tr)}</p>
      <table>
        <thead><tr><th>{tr('Task', '判断')}</th><th>{tr('Your answer', '你的答案')}</th><th>{tr('Correct', '正确答案')}</th></tr></thead>
        <tbody>{rows.map(([label, choice, answer, ok]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td className={ok ? 'study-right' : 'study-wrong'}>{ok ? '✓ ' : '× '}{choice}</td>
            <td>{answer}</td>
          </tr>
        ))}</tbody>
      </table>
      {!a.grouping && trial && (
        <p className="alert">{tr('Your move', '你的方案')} · {mismatch(p, trial, tr)}</p>
      )}
      <p>{tr(`Only ${names(a.actual)} shares ${vlan(p.start[p.source])} with ${sender}. Moving ${name(a.optimal.port)} to ${vlan(a.optimal.to)} leaves ${names(members(p.target, 1))} isolated.`,
        `起初只有 ${names(a.actual)} 与 ${sender} 同属 ${vlan(p.start[p.source])}。将 ${name(a.optimal.port)} 调到 ${vlan(a.optimal.to)} 后，${names(members(p.target, 1))} 单独留在原组，实现隔离。`)}</p>
    </section>
  )
}

function Summary({ tr, results }: { tr: Language; results: Results }) {
  const [difficulty, choose] = useState<Difficulty>('unanswered')
  const { before, after, practice } = results
  const options = [tr('Skip', '跳过'), tr('Predicting receivers', '判断接收方'), tr('Choosing a port', '选择端口'),
    tr('Explaining why', '解释原因'), tr('Using the controls', '操作界面'), tr('No difficulty', '没有困难')]
  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([studyCsv(results, difficulty)], { type: 'text/csv;charset=utf-8' }))
    link.download = 'PaperNet-self-check.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10000)
  }
  return (
    <main className="study-results">
      <h1>{tr('Your self-check', '自测结果')}</h1>
      <p>{tr('Practice time ', '练习用时 ')}{duration(practice.seconds)} · {tr('Solved ', '完成题数 ')}{practice.solved} · {practice.usedHint ? tr('Hint used', '使用过提示') : tr('No hints used', '未使用提示')}</p>
      <div className="study-pair">
        <AnswerCard tr={tr} attempt={before} title={tr('Before', '前测')} />
        <AnswerCard tr={tr} attempt={after} title={tr('After', '后测')} />
      </div>
      <div className="study-save">
        <label>{tr('Hardest part (optional)', '最困惑的一步（可选）')}
          <select value={difficulty} onChange={e => choose(e.target.value as Difficulty)}>
            {difficulties.map((d, i) => <option value={d} key={d}>{options[i]}</option>)}
          </select>
        </label>
        <button className="primary" data-id="csv" onClick={download}>{tr('Save results as CSV', '导出本次 CSV')}</button>
      </div>
      <p className="study-note">{tr('Verbal explanations are not scored. Exiting clears these results. Save a copy first if needed.',
        '口头解释由观察者另行记录，不计入得分。退出后本次记录会清除，如需保留请先导出。')}</p>
    </main>
  )
}

export function SelfCheck({ zh, icons, onExit }: Omit<Display, 'tr'> & { onExit: () => void }) {
  const [session, set] = useState<Session>({ step: 'intro' })
  const tr: Language = (en, cn) => zh ? cn : en
  const display = { zh, tr, icons }
  const confirm = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLDivElement>(null)
  const step = session.step
  const stages = [
    ['before', tr('Before', '前测')], ['practice', tr('Practice', '练习')], ['after', tr('After', '后测')],
  ]
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [step])
  return (
    <div className="wrap study">
      <div className="study-bar">
        <div ref={title} tabIndex={-1} className="study-progress" role="heading" aria-level={1}>
          {step === 'intro' || step === 'done' ? tr('Self-check', '学习自测') :
            stages.map(([key, label], i) => <span key={key} aria-current={step === key ? 'step' : undefined}>
              <b>{i + 1}</b>{label}
            </span>)}
        </div>
        <button data-id="exit" onClick={() => step === 'intro' ? onExit() : confirm.current?.showModal()}>
          {tr('Back to lab', '返回实验')}
        </button>
      </div>
      {session.step === 'intro' && <Intro {...display} start={form => set({ step: 'before', form })} />}
      {session.step === 'before' && <TestQuestion {...display} form={session.form}
        submit={before => set({ step: 'practice', before })} />}
      {session.step === 'practice' && <Practice {...display}
        finish={practice => set({ step: 'after', before: session.before, practice })} />}
      {session.step === 'after' && <TestQuestion {...display} form={otherForm(session.before.form)}
        submit={after => set({ step: 'done', results: { before: session.before, practice: session.practice, after } })} />}
      {session.step === 'done' && <Summary tr={tr} results={session.results} />}
      <dialog ref={confirm} aria-labelledby="leave-title">
        <h2 id="leave-title">{tr('Leave this self-check?', '退出本次自测？')}</h2>
        <p>{tr('This clears the answers and times from this page. Saved CSV files are kept.',
          '页面上的答案和用时将被清除。已导出的 CSV 文件会保留。')}</p>
        <div className="secondary">
          <button onClick={() => confirm.current?.close()}>{tr('Stay here', '留在此页')}</button>
          <button data-id="discard" onClick={onExit}>{tr('Clear and exit', '清除并退出')}</button>
        </div>
      </dialog>
    </div>
  )
}
