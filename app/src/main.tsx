import { useEffect, useRef, useReducer, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  init,
  reduce,
  puzzle,
  incidents,
  compareMove,
  pairs,
  ids,
  shortest,
  name,
  names,
  vlan,
  members,
  same,
  recipients,
  trace,
  type Kind,
} from './engine'
import { Board } from './board'
import { MoveReview } from './review'
import { SelfCheck } from './SelfCheck'
import { useLabCamera, PrintCards } from './camera'
import { CameraMeter } from './meter'
import { useFullscreen } from './fullscreen'
import { models } from './models'
import './style.css'
import './review.css'
import './study.css'
import { CampusAudit, role } from './Campus'
import './campus.css'

const paths = {
  study: 'M9 5H5v16h14V5h-4M9 3h6v4H9z M8 14l3 3 5-6',
  expand: 'M9 4H4v5 M15 4h5v5 M4 15v5h5 M15 20h5v-5',
  shrink: 'M4 9h5V4 M20 9h-5V4 M4 15h5v5 M20 15h-5v5',
  monitor: 'M3 4h18v13H3z M8 21h8 M12 17v4',
  camera: 'M3 6.5h4L9 4h6l2 2.5h4V20H3z M16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  print: 'M6 8V3h12v5 M6 17H3V9h18v8h-3 M6 14h12v7H6z M17 11.5h1',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20 M12 2c6 5 6 15 0 20-6-5-6-15 0-20',
  reset: 'M3 4v6h6 M3 10a9 9 0 1 1 2 8',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3 M12 17v.1',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  play: 'M6 4l13 8-13 8z',
  check: 'm4 12 5 5L20 6',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 16v-5m0-4v.1',
  bulb: 'M9 18h6m-5 3h4M9 15c0-2-4-3-4-7a7 7 0 0 1 14 0c0 4-4 5-4 7z',
  wave: 'M4 16a9 9 0 0 1 0-9m16 0a9 9 0 0 1 0 9M8 14a5 5 0 0 1 0-5m8 0a5 5 0 0 1 0 5m-3 3a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
}
function I({ id }: { id: keyof typeof paths }) {
  return (
    <svg
      className="ico"
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.8}
    >
      <path d={paths[id]} />
    </svg>
  )
}
const safe = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const lessons = ['learn', 'team', 'swap', 'campus'] as const
function App() {
  const [zh, setZh] = useState(() => safe('pn-lang') === 'zh')
  const tr = (en: string, cn: string) => (zh ? cn : en)
  const [g, send] = useReducer(reduce, undefined, () => init(puzzle(location.hash === '#campus' ? 'campus' : 'learn')))
  const { p, c, phase } = g
  const cam = useLabCamera(g, send)
  const { expanded, toggle } = useFullscreen()
  const screenLabel = expanded ? tr('Exit full screen', '退出全屏') : tr('Full screen', '全屏实验')
  const [selection, choose] = useState<number[] | null>(null)
  const [round, setRound] = useState(0),
    [icons, setIcons] = useState<string[][] | null>(null)
  const [flat, setFlat] = useState(false)
  const [checking, setChecking] = useState(() => location.hash === '#self-check')
  const studyButton = useRef<HTMLButtonElement>(null)
  function enterCheck() {
    cam.stop()
    cam.clear()
    setChecking(true)
  }
  function leaveCheck() {
    if (location.hash === '#self-check') {
      try {
        history.replaceState(null, '', location.href.split('#')[0])
      } catch {
        // Some file viewers restrict history. Returning to the lab still works.
      }
    }
    setChecking(false)
    requestAnimationFrame(() => studyButton.current?.focus())
  }
  const dialog = useRef<HTMLDialogElement>(null)
  const cameraEntry = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (location.hash === '#camera') cameraEntry.current?.showModal()
  }, [])
  const index = lessons.indexOf(p.kind)
  const task = tr('Challenge', '挑战')
  const titles = [
    tr('First broadcast', '第一次广播'),
    tr('Group five PCs', '五端口分组'),
    tr('Safe migration', '安全迁移'),
    tr('Campus network', '校园网络'),
  ]
  const compactTitles = [tr('Broadcast', '广播'), tr('Groups', '分组'), tr('Swap', '迁移'), tr('Campus', '校园')]
  const predict = phase === 'predict',
    playing = phase === 'playing',
    review = phase === 'review',
    edit = phase === 'edit',
    passed = phase === 'passed'
  const swap = p.kind === 'swap',
    team = p.kind === 'team',
    campus = p.kind === 'campus'
  const rounds = campus ? incidents.length : team ? 20 : 18
  const locked = cam.live && (!cam.aligned || !cam.synced)
  const source = name(p.source),
    others = ids(c.length).filter((i) => i !== p.source)
  const actual = recipients(g.shown, p.source),
    right = g.guess && same(g.guess, actual)
  const steps = trace(g.shown, p.source),
    event = steps[g.step]
  const got = actual.length ? names(actual) : tr('Nobody', '没有其他电脑')
  const filtered = others.filter((i) => !actual.includes(i))
  const explanation = filtered.length
    ? tr(
        names(filtered) +
          (filtered.length === 1 ? ' is' : ' are') +
          ' in a different VLAN from ' +
          source +
          '. The switch skips ' +
          (filtered.length === 1 ? 'that port.' : 'those ports.'),
        names(filtered) + ' 与 ' + source + ' 属于不同的 VLAN，交换机不会向这些端口转发。',
      )
    : tr(
        'Both other ports share the sender’s VLAN. The switch never sends a copy back to the source.',
        '另外两个端口与发送方同属一个 VLAN。交换机不会把帧发回来源端口。',
      )
  const missing = cam.marks.findIndex((o) => !o.hit)
  const border = cam.marks.findIndex((o) => o.hit && o.group === -1)
  const small = cam.marks.findIndex((o) => o.hit && o.hit.side < 38)
  const cameraHelp: Record<string, string> = {
    NotAllowedError: tr('Allow camera access in your browser and retry.', '请在浏览器中允许使用相机后重试。'),
    NotFoundError: tr('Connect a camera and retry.', '未找到摄像头，请连接后重试。'),
    NotReadableError: tr('Close other apps using the camera and retry.', '请关闭正在使用相机的其他应用后重试。'),
    NoFrames: tr('No video arrived. Reconnect the camera and retry.', '未收到视频画面，请重新连接相机后重试。'),
    ended: tr('The video stream ended. Reconnect the camera to resume.', '视频已中断，重新连接相机后可继续。'),
  }
  const alignMessage = cam.stalled
    ? tr('Video paused. Check the camera and realign the cards.', '视频暂停，请检查相机，恢复后重新对齐纸卡。')
    : cam.duplicates.length
      ? tr(
          'Duplicate card ' + names(cam.duplicates) + '. Keep one copy of each card in view.',
          names(cam.duplicates) + ' 卡重复，每个编号只保留一张。'
        )
    : missing >= 0 && cam.brightness < 55
      ? tr('The image is dark. Light card ' + name(missing) + ' evenly.', '画面偏暗，请给 ' + name(missing) + ' 卡均匀补光。')
    : missing >= 0 && small !== -1
      ? tr(
          'Move closer while keeping card ' + name(missing) + ' and all white borders in view.',
          '请靠近纸卡，并让 ' + name(missing) + ' 卡和所有白边完整入镜。'
        )
    : missing >= 0
      ? tr(
          'Show all of card ' + name(missing) + ', including the white edges.',
          '请让 ' + name(missing) + ' 卡和四周白边完整入镜。',
        )
      : border >= 0
        ? tr(
            'Move ' + name(border) + ' away from the center line.',
            '请将 ' + name(border) + ' 卡移出中间分界区。',
          )
        : tr(
            'Match the marked positions and hold the cards still.',
            '请按照画面提示摆放并保持纸卡静止。',
          )
  const cost = shortest(p, p.start)?.length,
    tip = shortest(p, c)?.[0]
  const previous = g.history.at(-1)
  const change = previous && compareMove(previous, c, p.source)
  const checks = pairs(c).map(({ a, b, linked }) => ({
    a,
    b,
    linked,
    wanted: p.target[a] === p.target[b],
  }))
  const wrong = checks.find((t) => t.linked !== t.wanted)
  const description = campus
    ? passed
      ? tr('Only the teacher receives broadcasts from the grade server. The guest is alone.',
        '只有教师能收到成绩服务器的广播，访客已单独分组。')
      : g.moves > 0
      ? tr('Check each group. Change the sender to see who receives its broadcasts.',
        '逐组检查隔离情况。切换发送方，查看谁会收到它的广播。')
      : [
        tr('A guest can see broadcasts from the grade server. Fix the three groups in as few moves as possible.',
          '访客能收到成绩服务器的广播。请用尽量少的操作重新划分以下三组。'),
        tr('A guest shares a VLAN with a teacher and a student. Separate all three groups.',
          '访客和教师、学生共用一个 VLAN。请将以下三组分别隔离。'),
        tr('Everyone receives the same broadcasts. Split this lab into three separate VLANs.',
          '所有设备都在同一广播域。请将机房划分为三个独立 VLAN。'),
      ][round]
    : swap
    ? tr(
        'Swap A and B without ever putting them in the same VLAN. Use VLAN 30 if needed.',
        '互换 A 和 B 的端口分组。两者必须始终隔离，可借用 VLAN 30。',
      )
    : team
      ? tr(
          'Connect A, B and C together. Keep D and E together in a separate VLAN.',
          '让 A、B、C 同组，D、E 同组，并让两组互相隔离。',
        )
      : tr(
          'Connect ' +
            names(members(p.target, 0)) +
            ' and isolate ' +
            names(members(p.target, 1)) +
            '.',
          names(members(p.target, 0)) + ' 互通，隔离 ' + names(members(p.target, 1)) + '。',
        )
  const device = (i: number) => campus ? role(i, zh) + ' (' + name(i) + ')' : name(i)
  const feedback = swap
    ? tr('Each port must reach its assigned VLAN.', '检查两台电脑是否都到达指定 VLAN。')
    : p.kind === 'learn' && c.every((v) => v === c[0])
      ? tr(
          names(members(p.target, 0)) +
            ' are connected, but ' +
            names(members(p.target, 1)) +
            ' also receives their broadcasts. Keep it separate.',
          names(members(p.target, 0)) +
            ' 已互通，但 ' +
            names(members(p.target, 1)) +
            ' 也能收到它们的广播。还需要把它隔离。',
        )
      : wrong
        ? wrong.linked
          ? tr(
              device(wrong.a) + ' and ' + device(wrong.b) + ' still share a VLAN. They must be isolated.',
              device(wrong.a) + ' 和 ' + device(wrong.b) + ' 仍在同一 VLAN，目标要求隔离。',
            )
          : tr(
              device(wrong.a) + ' and ' + device(wrong.b) + ' are isolated. Put them in the same VLAN.',
              device(wrong.a) + ' 和 ' + device(wrong.b) + ' 仍被隔离，需要放入同一 VLAN。',
            )
        : ''
  const hint =
    g.hint === 2 && tip
      ? tr('Try moving ', '试着移动 ') + name(tip.port) + ' → ' + vlan(tip.to)
      : swap
        ? tr('Only the empty VLAN can accept a move.', '每次只能移入一个空的 VLAN。')
        : feedback
  useEffect(() => {
    document.documentElement.lang = zh ? 'zh-CN' : 'en'
    try {
      localStorage.setItem('pn-lang', zh ? 'zh' : 'en')
    } catch {}
  }, [zh])
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setIcons(models())
      } catch {
        setIcons(null)
      }
    }, 90)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => send({ type: 'tick' }), 1050)
    return () => clearTimeout(t)
  }, [playing, g.step])
  function start(kind: Kind, k = 0) {
    if (kind !== 'learn') cam.stop()
    else cam.realign()
    setRound(k)
    choose(null)
    cam.clear()
    send({ type: 'start', p: puzzle(kind, k) })
  }
  function next() {
    if (swap) start('campus')
    else if (campus && round + 1 === rounds) start('learn')
    else start(p.kind, (round + 1) % rounds)
  }
  const moveMessage = change && !swap
    ? tr('Broadcast from ', '广播发送方 ') + source + ' · ' +
      (names(change.beforeRecipients) || tr('Nobody', '无人')) + ' → ' +
      (names(change.afterRecipients) || tr('Nobody', '无人'))
    : null
  const message = playing
    ? event.type === 'ingress'
      ? tr('Frame arrives at SW-01 from ', '帧从以下设备进入交换机 ') +
        source +
        ' · ' +
        vlan(c[p.source])
      : event.type === 'forward'
        ? tr('Forward to ', '转发至 ') + name(event.port) + ' · ' + tr('same VLAN', '同一 VLAN')
        : tr('Skip ', '不转发至 ') + name(event.port) + ' · ' + tr('different VLAN', '不同 VLAN')
    : review || (edit && g.replay)
      ? tr('Broadcast recipients: ', '广播接收者为 ') + got
      : moveMessage && (edit || passed)
        ? moveMessage
      : passed
        ? tr('All conditions satisfied.', '所有目标已达成。')
        : predict
          ? tr(
              'A switch sends a broadcast only to other ports in the same VLAN.',
              '广播只发往同一 VLAN 的其他端口。',
            )
          : cam.live
            ? tr(
                'Move a card across the divider to change its port VLAN.',
                '让纸卡越过分界线，改变端口 VLAN。',
              )
            : campus
              ? tr('Drag a device or tap it to cycle VLANs.', '拖动设备，或点击切换 VLAN。')
            : swap
              ? tr(
                  'Drag to a zone or use ← / → on a focused computer.',
                  '拖进目标区域，或选中电脑后使用 ← / →。',
                )
              : tr(
                  'Drag or tap a computer to change its port VLAN.',
                  '拖动或点击电脑即可修改端口 VLAN。',
                )
  function play() {
    if (cam.live && (!cam.fresh() || locked)) return
    send({ type: 'replay' })
  }
  const solution = passed
    ? g.moves === cost
      ? tr('Optimal solution', '最优解')
      : tr('Solved', '挑战成功')
    : ''
  return (
    <>
      <header>
        <div className="wrap head">
          <a className="logo" href={checking ? undefined : import.meta.env.DEV ? './home.html' : './index.html'} aria-label={checking ? undefined : tr('PaperNet home','返回 PaperNet 首页')}>
            <svg width="39" height="36" viewBox="0 0 42 36" aria-hidden="true">
              <path fill="#244fea" d="M2 31 9 3l14 10L38 2l2 30-18-7z" />
              <path fill="#719afa" d="M9 3l14 10-21 18z" />
              <path fill="#1439ba" d="M23 13l15-11-16 23L2 31z" />
              <path fill="#3465fb" d="M38 2l2 30-18-7z" />
            </svg>
            PaperNet
          </a>
          {!checking && <div className="toggle">
            <button
              data-id="virtual"
              aria-pressed={!cam.live}
              onClick={() => {
                cam.stop()
                cam.clear()
              }}
            >
              <I id="monitor" />
              {tr('Virtual desk', '虚拟桌面')}
            </button>
            <button
              data-id="live"
              disabled={cam.waiting}
              aria-pressed={cam.live}
              onClick={() => {
                if (cam.live) {
                  cam.stop()
                  return
                }
                void cam.open(() => {
                  if (p.kind !== 'learn') start('learn')
                })
              }}
            >
              <I id="camera" />
              {cam.waiting
                ? tr('Waiting…', '等待授权')
                : cam.live
                  ? tr('Stop camera', '关闭相机')
                  : tr('Camera lab', '实体实验')}
            </button>
          </div>}
          <div className="tools">
            {!checking && <button
              data-id="print"
              aria-label={tr('Print cards', '打印纸卡')}
              onClick={() => window.print()}
            >
              <I id="print" />
              <span>{tr('Print cards', '打印纸卡')}</span>
            </button>}
            <button data-id="language" onClick={() => setZh(!zh)}>
              <I id="globe" />
              {zh ? 'EN' : '中文'}
            </button>
            {!checking && <button
              aria-label={tr('Instructions', '实验说明')}
              onClick={() => dialog.current?.showModal()}
            >
              <I id="help" />
            </button>}
          </div>
        </div>
      </header>
      {checking ? <SelfCheck zh={zh} icons={flat ? null : icons} onExit={leaveCheck} /> : <>
      <div className={'wrap content' + (expanded ? ' expanded' : '')}>
        <nav>
          {lessons.map((l, i) => (
            <button
              key={l}
              data-id={l}
              aria-label={titles[i]}
              aria-current={index === i ? 'page' : undefined}
              onClick={() => {
                if (i !== index) start(l)
              }}
            >
              <b>0{i + 1}</b><span className="full-name">{titles[i]}</span><span className="short-name">{compactTitles[i]}</span>
            </button>
          ))}
          <button
            className="study-entry"
            data-id="self-check"
            ref={studyButton}
            disabled={playing}
            aria-label={tr('Self-check', '自测')}
            title={cam.live || cam.waiting ? tr('Stop camera and open self-check', '关闭相机并进入自测') : tr('Self-check', '自测')}
            onClick={enterCheck}
          >
            <I id="study" /><span>{tr('Self-check', '自测')}</span>
          </button>
        </nav>
        {(cam.error || cam.waiting) && (
          <div className="notice" role="status">
            {cam.waiting
              ? tr(
                  'Allow camera access, or select Virtual desk to cancel.',
                  '允许访问摄像头，或点虚拟桌面取消。',
                )
              : tr('Camera unavailable. Continue at the virtual desk. ', '已切回虚拟桌面，可以继续实验。') +
                (cameraHelp[cam.error] ?? tr('Use HTTPS or localhost and check camera access.', '请使用 HTTPS 或 localhost 并检查相机权限。'))}
            <button
              aria-label={tr('Dismiss', '关闭提示')}
              onClick={() => {
                cam.stop()
                cam.clear()
              }}
            >
              ×
            </button>
          </div>
        )}
        <main>
          <section className="lab">
            <Board g={g} send={send} cam={cam} zh={zh} icons={flat ? null : icons} />
            <div className="caption" aria-live="polite">
              <I id={playing ? 'wave' : 'info'} />
              <span>{message}</span>
              {edit && !swap && (
                <button className="replay" disabled={locked} onClick={play}>
                  <I id="play" />
                  {tr('Broadcast', '发广播')}
                </button>
              )}
              <button
                className="screen"
                data-id="fullscreen"
                aria-label={screenLabel}
                title={screenLabel}
                onClick={toggle}
              >
                <I id={expanded ? 'shrink' : 'expand'} />
              </button>
            </div>
          </section>
          <aside className={campus ? 'campus-aside' : undefined}>
            <div className="kicker">
              <b>
                {task.toUpperCase()} 0{index + 1} / 0{lessons.length}
              </b>
              <span>
                {swap ? 'VLAN 30' : (campus ? tr('Case ', '案例 ') : tr('Puzzle ', '第 ')) + (round + 1) + ' / ' + rounds}
              </span>
            </div>
            <div className="meter">
              {ids(lessons.length).map((i) => (
                <i className={i <= index ? 'fill' : ''} key={i} />
              ))}
            </div>
            <h1>
              {predict
                ? tr('Who gets the frame?', '谁能收到广播？')
                : playing
                  ? tr('Follow the frame', '观察广播路径')
                  : review
                    ? tr(
                        right ? 'You got it!' : 'Check the path',
                        right ? '预测正确！' : '看看转发路径',
                      )
                    : passed
                      ? solution
                      : campus
                        ? [tr('Protect the server', '隔离成绩服务器'), tr('Separate the guest', '隔离访客'), tr('Split a shared lab', '拆分共享网络')][round]
                      : swap
                        ? tr('Swap without contact', '始终保持隔离')
                        : team
                          ? tr('Build two groups', '分成两个小组')
                          : tr('Change the network', '调整端口分组')}
            </h1>
            <p className="lead">
              {predict
                ? tr(
                    'PC ' + source + ' sends a broadcast. Which other computers will receive it?',
                    '电脑 ' + source + ' 发送广播帧，哪些其他电脑会收到？',
                  )
                : playing
                  ? tr(
                      'One broadcast from ' + device(p.source) + '. Watch each switch decision.',
                      '从 ' + source + ' 发出广播，观察交换机逐个判断。',
                    )
                  : review
                    ? tr(
                        'Only other ports in ' + vlan(g.shown[p.source]) + ' receive this broadcast.',
                        '只有 ' + vlan(g.shown[p.source]) + ' 中的其他端口会收到这次广播。',
                      )
                    : description}
            </p>
            {predict && (
              <div className="answers">
                {[...others.map((i) => [i]), others, []].map((opt, i) => (
                  <button
                    data-choice={i}
                    aria-pressed={selection !== null && same(selection, opt)}
                    key={i}
                    onClick={() => choose(opt)}
                  >
                    <span>
                      {i < 2
                        ? tr('PC ' + name(opt[0]) + ' only', '仅电脑 ' + name(opt[0]))
                        : i === 2
                          ? names(opt)
                          : tr('Neither', '都收不到')}
                    </span>
                    <i />
                  </button>
                ))}
              </div>
            )}
            {playing && (
              <div className="rows">
                {steps.map((s, i) => (
                  <div className={'rel ' + (i > g.step ? 'dim' : '')} key={i}>
                    <b>{i === 0 ? source + ' → SW' : 'SW → ' + name(s.port)}</b>
                    <span>
                      {i > g.step
                        ? '…'
                        : s.type === 'ingress'
                          ? tr('Received', '已接收')
                          : s.type === 'forward'
                            ? tr('Forward', '转发')
                            : tr('Filtered', '隔离')}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {review && (
              <div className="rows">
                <div className="rel">
                  {tr('Your answer', '你的预测')}
                  <b>
                    {g.guess?.[0] === -1
                      ? tr('Unsure', '不确定')
                      : g.guess?.length
                        ? names(g.guess)
                        : tr('Neither', '都收不到')}
                  </b>
                </div>
                <div className="rel">
                  {tr('Received by', '实际收到')}
                  <b>{got}</b>
                </div>
                <p className="explain">{explanation}</p>
              </div>
            )}
            {(edit || passed) && (
              <>
                {campus ? <CampusAudit g={g} zh={zh} send={send} /> :
                <div className="rows">
                  {swap
                    ? c.map((v, i) => (
                        <div className="rel" key={i}>
                          <b>
                            PC {name(i)} → {vlan(p.target[i])}
                          </b>
                          <span className={v === p.target[i] ? 'good' : ''}>
                            {v === p.target[i] ? '✓ ' : ''}
                            {vlan(v)}
                          </span>
                        </div>
                      ))
                    : team
                      ? [0, 1].map((v) => (
                          <div className="rel" key={v}>
                            <b>{vlan(v)}</b>
                            <span>{names(members(c, v)) || '—'}</span>
                          </div>
                        ))
                      : checks.map((q, i) => (
                          <div key={String(q.a) + q.b} className="rel">
                            <b>
                              {name(q.a)} ↔ {name(q.b)}
                            </b>
                            {change?.links[i].changed && (
                              <small className="prior">
                                {q.linked ? tr('Isolated', '隔离') : tr('Connected', '互通')} →
                              </small>
                            )}
                            <span className={q.linked === q.wanted ? 'good' : 'warn'}>
                              {q.linked === q.wanted ? '✓ ' : '× '}
                              {q.linked ? tr('Connected', '互通') : tr('Isolated', '隔离')}
                            </span>
                          </div>
                        ))}
                </div>}
                <div className="score">
                  {tr('Moves', '已移动')} <b data-id="moves">{g.moves}</b> <em />{' '}
                  {tr('Minimum', '最少')} <b>{cost ?? tr('Unreachable', '无解')}</b>
                  {g.usedHelp ? ' · ' + tr('Hint used', '已提示') : ''}
                </div>
                {edit && (g.blocked || g.checked || g.hint > 0) && (
                  <p role="status" className="alert">
                    {g.blocked
                      ? tr(
                          'Move rejected. A and B must never share a VLAN.',
                          '移动无效。A 和 B 在迁移中不能同组。',
                        )
                      : g.hint > 0
                        ? hint
                        : feedback}
                  </p>
                )}
                {passed && (
                  <div className="success">
                    <I id="check" />
                    {swap
                      ? tr('Isolation preserved', '迁移期间始终隔离')
                      : tr('All links verified', '已验证全部连接')}
                  </div>
                )}
              </>
            )}
            <div className="actions">
              {locked && !passed && <p className="alert" role="status">{alignMessage}</p>}
              {predict && (
                <button
                  className="skip"
                  disabled={locked}
                  onClick={() => {
                    if (!cam.live || cam.fresh()) send({ type: 'predict', guess: [-1] })
                  }}
                >
                  {tr('Not sure? Show me', '不确定，先看演示')}
                </button>
              )}
              <button
                data-id="primary"
                className="primary"
                disabled={(predict && selection === null) || (locked && !playing && !passed)}
                onClick={() => {
                  if (cam.live && !playing && !passed && !cam.fresh()) return
                  if (predict) send({ type: 'predict', guess: selection! })
                  else if (playing) send({ type: 'skip' })
                  else if (review) send({ type: 'edit' })
                  else if (edit) send({ type: 'verify' })
                  else next()
                }}
              >
                {predict
                  ? tr('Send broadcast', '发送广播')
                  : playing
                    ? tr('Show result', '查看结果')
                    : review
                      ? tr('Try the challenge', '开始调整')
                      : edit
                        ? tr('Check network', '验证配置')
                        : swap
                          ? tr('Try campus network', '挑战校园网络')
                          : campus && round + 1 === rounds
                          ? tr('Back to lesson 1', '返回第一课')
                          : tr('Next puzzle', '下一题')}
                <I id={predict ? 'wave' : 'arrow'} />
              </button>
              <div className="secondary">
                {passed && g.moves > 0 && <MoveReview game={g} icons={flat ? null : icons} zh={zh} />}
                {review && (
                  <button onClick={play} disabled={locked}>
                    <I id="play" />
                    {tr('Replay', '重播')}
                  </button>
                )}
                {edit && tip && (
                  <button data-id="hint" onClick={() => send({ type: 'hint' })}>
                    <I id="bulb" />
                    {g.hint ? tr('Show move', '看下一步') : tr('Hint', '提示')}
                  </button>
                )}
                {edit && !cam.live && g.moves > 0 && (
                  <button data-id="undo" onClick={() => send({ type: 'undo' })}>
                    {tr('Undo', '撤销')}
                  </button>
                )}
                <button data-id="reset" onClick={() => start(p.kind, round)}>
                  <I id="reset" />
                  {tr('Reset', '重置')}
                </button>
              </div>
            </div>
          </aside>
        </main>
        <footer>
          <span className={'meta' + (locked ? ' pending' : '')}>
            <i />
            {cam.live
              ? cam.marks.filter((m) => m.n >= 3).length + ' / 3 ' + tr('cards', '纸卡')
              : tr('Virtual desk', '虚拟桌面')}
          </span>
          <span>{tr('Layer 2 switch · No inter-VLAN routing', '二层交换机 · 无跨 VLAN 路由')}</span>
          {icons && (
            <button onClick={() => setFlat(!flat)}>
              {flat ? tr('Use 3D models', '开启立体模型') : tr('Use flat icons', '切换平面图标')}
            </button>
          )}
        </footer>
        {cam.live && <CameraMeter zh={zh} meter={cam.meter} />}
      </div>
      <dialog ref={cameraEntry} aria-labelledby="camera-guide">
        <h2 id="camera-guide">{tr('Set up your paper cards', '准备实体纸卡')}</h2>
        <p>{tr('Print A, B and C with their white borders. In the camera view, place A and C on the left and B on the right.',
          '打印 A、B、C 三张卡并保留白边。按镜头中的画面摆放，A、C 在左，B 在右。')}</p>
        <p>{tr('Camera mode is experimental. Video stays on your device. You can also play without a camera.',
          '实体模式仍在试验中。视频只在设备上处理，也可以直接使用虚拟桌面。')}</p>
        <p>{tr('No printer? On a second screen, open the home page, select Card display and aim the camera at that screen. Avoid glare.','没有打印机？在另一台设备的首页选“全屏纸卡”，把相机对准屏幕。注意避开反光。')}</p>
        <div className="entry-options">
          <button className="primary" onClick={() => {
            cameraEntry.current?.close()
            void cam.open(() => {})
          }}><I id="camera" />{tr('Start camera', '开启相机')}</button>
          <button onClick={() => cameraEntry.current?.close()}>{tr('Use virtual desk', '使用虚拟桌面')}</button>
        </div>
      </dialog>
      <dialog ref={dialog}>
        <h2>PaperNet · {tr('Field guide', '实验指南')}</h2>
        <p>
          {tr(
            'A zone represents a VLAN assignment, not a physical location. Moving a card changes a simulated access port. Broadcasts stay within that VLAN and never return to the source. This is a layer 2 model, not a ping test.',
            '区域代表端口配置。移动纸卡相当于更改模拟交换机端口的 VLAN。广播只发往同一 VLAN 的其他端口。这里验证二层隔离，不模拟真实 Ping。',
          )}
        </p>
        <p>
          {tr(
            'Choose an answer, watch the frame, then move a PC. Tap to cycle zones, drag, or focus a PC and use arrow keys. Use all three zones in the migration puzzle.',
            '先预测，再观察，最后调整。可点击电脑循环切换、拖动到新区域，或按 Tab 选中后用方向键移动。迁移题可借用第三个分区。',
          )}
        </p>
        <p>
          {tr(
            'Campus models layer 2 broadcasts only. Choose a sender to test each group. A real school also needs routing policies and access controls.',
            '校园挑战只模拟二层广播。可切换发送方检查各组。真实校园网络还需路由策略和访问控制。',
          )}
        </p>
        <p>
          {tr(
            'Camera mode returns to lesson 1. Print the three cards, keep the white margins, and align them away from the divider. Use even lighting. If detection is unstable, return to the virtual desk. Camera frames stay on this device.',
            '实体模式使用第一课。打印三张卡，保留白边，均匀照明，按画面要求对齐并避开中线。若识别不稳可返回虚拟桌面。相机画面只在本机处理。',
          )}
        </p>
        <button className="primary" onClick={() => dialog.current?.close()}>
          {tr('Got it', '知道了')}
        </button>
      </dialog>
      </>}
      <PrintCards />
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
