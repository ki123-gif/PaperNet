import { useEffect, useRef, useState } from 'react'
import { role } from './Campus'
import { Board } from './board'
import { compareMove, name, names, vlan, type Game } from './engine'

type Props = {
  game: Game
  icons: string[][] | null
  zh: boolean
}

export function MoveReview({ game, icons, zh }: Props) {
  const modal = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState(game.moves)
  const [playing, setPlaying] = useState(false)
  const [open, setOpen] = useState(false)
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
          setOpen(true)
          modal.current?.showModal()
        }}
      >
        {title}
      </button>
      <dialog
        ref={modal}
        className="move-review"
        aria-labelledby="move-title"
        onClose={() => {
          setOpen(false)
          setPlaying(false)
        }}
      >
        <div className="review-head">
          <h2 id="move-title">{title}</h2>
          <button aria-label={tr('Close', '关闭')} onClick={() => modal.current?.close()}>×</button>
        </div>
        {open && (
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
