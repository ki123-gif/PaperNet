import { useEffect, useRef, useState } from 'react'
import { role } from './Campus'
import { Board } from './board'
import { compareMove, name, names, puzzle, recipients, same, solved, transition, vlan, type Game, type Action } from './engine'

type Props = {
  game: Game
  icons: string[][] | null
  zh: boolean
}

// Teaching examples for the first incident only. The learner's selected sender
// and move history stay untouched. Both orders use the same port transitions.
export function campusRoutes(game: Game) {
  const { p } = game
  if (p.kind !== 'campus' || game.phase !== 'passed') return null
  const lesson = puzzle('campus', 0)
  if (!same(p.start, lesson.start) || !same(p.target, lesson.target) || p.count !== lesson.count)
    return null
  const source = lesson.source
  const server = { port: source, to: p.start[0] }
  const student = { port: 3, to: p.start[2] }
  function route(first: Action, second: Action) {
    const middle = transition(p, p.start, first)
    const end = middle && transition(p, middle, second)
    if (!middle || !end || !solved(p, end)) return null
    return {
      first, second,
      receivers: [p.start, middle, end].map(c => recipients(c, source)),
      matches: game.moves === 2 && same(middle, game.history[1]) && same(end, game.c),
    }
  }
  const serverFirst = route(server, student)
  const studentFirst = route(student, server)
  return serverFirst && studentFirst ? [serverFirst, studentFirst] : null
}

function RouteExamples({ routes, zh }: {
  routes: NonNullable<ReturnType<typeof campusRoutes>>
  zh: boolean
}) {
  const tr = (en: string, cn: string) => zh ? cn : en
  const label = ({port, to}: Action) => name(port) + ' → ' + vlan(to)
  return (
    <section className="route-example" data-id="routes-view" aria-labelledby="route-title">
      <small>{tr('CASE 1  /  WORKED EXAMPLES', '案例一　/　教学示例')}</small>
      <h3 id="route-title">{tr('Two moves. Who hears B in between?', '同样两步，中途谁会收到 B 的广播？')}</h3>
      <p>{tr('Each box shows who receives a broadcast from grade server B.',
        '每个方框列出该时刻能收到成绩服务器 B 广播的设备。')}</p>
      {routes.map(({ first, second, receivers, matches }, i) => (
        <section className="route-order" key={first.port} data-route={name(first.port)}>
          <h4>
            {tr('Move ' + name(first.port) + ' first', '先移动 ' + name(first.port))}
            {matches && <span>{tr('Your order', '你的顺序')}</span>}
          </h4>
          <ol>
            {receivers.map((group, n) => (
              <li key={n}>
                <span>{n === 0 ? tr('Start', '起始') : label(n === 1 ? first : second)}</span>
                <strong>{names(group) || tr('Nobody', '无人')}</strong>
              </li>
            ))}
          </ol>
          <p>{i === 0
            ? tr('Guest E stops receiving. Student D becomes a new unintended receiver.',
              '访客 E 已被隔离，学生 D 却成了新的意外接收者。')
            : tr('No new receiver joins. Guest E still receives until the second move.',
              '没有新增接收者，但访客 E 仍能收到广播，直到第二步才被隔离。')}</p>
        </section>
      ))}
    </section>
  )
}

export function MoveReview({ game, icons, zh }: Props) {
  const modal = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState(game.moves)
  const [playing, setPlaying] = useState(false)
  const [open, setOpen] = useState(false)
  const [comparing, setComparing] = useState(false)
  const routes = open && campusRoutes(game)
  const tr = (en: string, cn: string) => zh ? cn : en
  const { history, moves, p } = game
  const current = history[step] ?? game.c
  const change = compareMove(history[step - 1] ?? current, current, p.source)
  const linked = change.links.filter(link => link.changed && link.linked)
  const isolated = change.links.filter(link => link.changed && !link.linked)
  const unchanged = change.links.filter(link => !link.changed)
  const list = (group: typeof change.links) =>
    group.map(({ a, b }) => name(a) + '–' + name(b)).join(', ') || '—'
  const title = tr('Review moves', '回看步骤')
  const label = step === 0 ? tr('Starting layout', '起始分组') :
    (p.kind === 'campus' ? role(change.port, zh) : 'PC ' + name(change.port)) + ' · ' + vlan(change.from) + ' → ' + vlan(change.to)
  const stepLabel = tr('Step ', '步骤 ') + step + ' / ' + moves
  const none = tr('Nobody', '无人')

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      setStep(step + 1)
      if (step + 1 >= moves) setPlaying(false)
    }, 1800)
    return () => clearTimeout(timer)
  }, [playing, step, moves])

  function jump(to: number) {
    setPlaying(false)
    setStep(to)
  }
  return (
    <>
      <button
        data-id="review-moves"
        aria-haspopup="dialog"
        onClick={() => {
          jump(moves)
          setComparing(false)
          setOpen(true)
          modal.current?.showModal()
        }}
      >
        {title}
      </button>
      <dialog
        ref={modal}
        className={'move-review' + (comparing ? ' comparing' : '')}
        aria-labelledby="move-title"
        onClose={() => {
          setOpen(false)
          setPlaying(false)
        }}
      >
        <div className="review-head">
          <h2 id="move-title">{title}</h2>
          {routes && <div className="route-toggle">
            <button data-id="compare-routes" aria-pressed={comparing} onClick={() => {
              setPlaying(false)
              setComparing(!comparing)
            }}>
              {comparing ? tr('Your replay', '返回实际回放') : tr('Compare routes', '对比两种顺序')}
            </button>
          </div>}
          <button aria-label={tr('Close', '关闭')} onClick={() => modal.current?.close()}>×</button>
        </div>
        {routes && comparing ? <RouteExamples routes={routes} zh={zh} /> : open && (
          <>
            <Board g={{ ...game, c: current }} zh={zh} icons={icons} highlight={change.port} />
            <div className="scrub">
              <button
                className="run"
                data-id="run"
                onClick={() => {
                  if (step === moves) setStep(0)
                  setPlaying(!playing)
                }}
              >
                {playing ? tr('Pause', '暂停') : tr('Play', '播放')}
              </button>
              <button aria-label={tr('Previous step', '上一步')} disabled={!step} onClick={() => jump(step - 1)}>‹</button>
              <input
                type="range"
                min={0} max={moves} value={step}
                aria-label={tr('Move number', '移动步数')}
                aria-valuetext={stepLabel}
                onChange={e => jump(e.currentTarget.valueAsNumber)}
              />
              <button aria-label={tr('Next step', '下一步')} disabled={step === moves} onClick={() => jump(step + 1)}>›</button>
            </div>
            <div className="review-info" aria-live="polite" aria-atomic="true">
              <div className="step-summary"><span>{stepLabel}</span><strong>{label}</strong></div>
              {p.kind === 'swap' ? (
                <p>{tr('A and B remain isolated.', 'A 与 B 仍然隔离。')}{' '}
                  {step === moves
                    ? tr('Both ports reached their destinations.', '两个端口都已到达目标分组。')
                    : tr('VLAN 30 provides a temporary space for the swap.', 'VLAN 30 提供了换位所需的临时位置。')}</p>
              ) : (
                <>
                  <p className="receipt">
                    {tr('Broadcast from ', '广播发送方 ')}<b>{name(p.source)}</b>
                    <span>{tr('Recipients', '接收方')}</span>
                    <strong>{step > 0 && (names(change.beforeRecipients) || none) + ' → '}
                      {names(change.afterRecipients) || none}</strong>
                  </p>
                  <dl className="delta">
                    <div><dt>{tr('New links', '新增互通')}</dt><dd>{list(linked)}</dd></div>
                    <div><dt>{tr('Now isolated', '新增隔离')}</dt><dd>{list(isolated)}</dd></div>
                    <div><dt>{tr('Unchanged', '保持不变')}</dt><dd>{list(unchanged)}</dd></div>
                  </dl>
                </>
              )}
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
