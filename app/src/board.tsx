import { useRef, useState, type Dispatch, type PointerEvent, type CSSProperties } from 'react'
import { name, ids, members, trace, vlan, type Game, type Event } from './engine'
import { GradeServer, role } from './Campus'
import type { useLabCamera } from './camera'
type XY = { x: number; y: number }
type Drag = XY & { id: number; moved: boolean; startX: number; startY: number }
type Props = {
  g: Game
  send?: Dispatch<Event>
  cam?: ReturnType<typeof useLabCamera>
  highlight?: number
  zh: boolean
  icons: string[][] | null
}
function layout(c: number[], i: number, count: number): XY {
  const v = c[i],
    group = members(c, v),
    k = group.indexOf(i)
  if (count === 3 && c.length === 5) {
    const x = (v + 0.5) / count
    if (group.length > 3) return {
      x: x + (group.length === 5 && k === 4 ? 0 : k % 2 ? 0.081 : -0.081),
      y: (group.length === 5 ? 0.435 : 0.53) + Math.floor(k / 2) * 0.215,
    }
    return { x, y: group.length === 1 ? 0.64 : group.length === 2 ? 0.49 + k * 0.315 : 0.412 + k * 0.23 }
  }
  if (count === 3) return { x: (v + 0.5) / count, y: 0.68 }
  const cx = v === 0 ? 0.234 : 0.766
  if (group.length > 3) {
    return {
      x: cx + (k % 2 ? 0.102 : -0.102),
      y: (group.length === 4 ? 0.34 : 0.235) + Math.floor(k / 2) * 0.27,
    }
  }
  return {
    x: cx,
    y: group.length === 1 ? 0.52 : group.length === 2 ? 0.315 + k * 0.41 : 0.252 + k * 0.289,
  }
}
const pct = (v: number) => v * 100 + '%'
const led = ['#285ef0', '#008d69', '#c17712']
// SMIL's default clock starts at SVG creation, long before the learner presses Send.
const beginMotion = (animation: SVGAnimateMotionElement | null) => animation?.beginElement?.()
export function Board({ g, send, cam, zh, icons, highlight }: Props) {
  const { p, c, phase } = g
  const area = useRef<HTMLDivElement>(null),
    [drag, setDrag] = useState<Drag | null>(null)
  const live = cam?.live
  const canMove = phase === 'edit' && !live && !!send
  const pos = c.map((_, i) => {
    const hit = live && cam.marks[i]?.hit
    if (hit) return { x: hit.x, y: hit.y }
    return drag && drag.id === i && drag.moved ? drag : layout(c, i, p.count)
  })
  const campus = p.kind === 'campus'
  const center = { x: 0.5, y: campus ? 0.217 : p.count === 3 ? 0.32 : 0.52 }
  function down(i: number, e: PointerEvent<HTMLButtonElement>) {
    if (!canMove || !e.isPrimary || e.button !== 0 || drag) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ ...pos[i], id: i, moved: false, startX: e.clientX, startY: e.clientY })
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    if (!drag || !e.isPrimary || !canMove) return
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 5) return
    const r = area.current!.getBoundingClientRect()
    setDrag({
      ...drag,
      moved: true,
      x: Math.min(0.95, Math.max(0.05, (e.clientX - r.left) / r.width)),
      y: Math.min(0.92, Math.max(0.08, (e.clientY - r.top) / r.height)),
    })
  }
  function place(i: number, to: number) {
    if (canMove) send?.({ type: 'move', action: { port: i, to } })
  }
  function up(e: PointerEvent<HTMLButtonElement>) {
    if (!drag || !e.isPrimary) return
    const i = drag.id
    place(i, drag.moved ? Math.floor(drag.x * p.count) : (c[i] + 1) % p.count)
    setDrag(null)
  }
  const events = trace(g.shown, p.source)
  const visible = phase === 'playing' ? events.slice(0, g.step + 1) : phase === 'review' ? events : []
  const isFrame = phase === 'playing' || phase === 'review'
  const last = phase === 'playing' ? events[g.step] : null
  const maxCount = Math.max(...ids(p.count).map((v) => members(c, v).length))
  const compact = !live && (c.length > 3 || maxCount >= 3),
    packed = maxCount > 3
  const cross = live && !cam.synced
  const positionsOK = cam?.marks.map((m, i) => m.group === g.c[i] && m.n >= 3)
  return (
    <div
      className={
        'desk ' +
        (live ? 'live ' : '') +
        (compact ? 'compact ' : '') +
        (packed ? 'packed ' : '') +
        (campus ? 'swap campus' : p.count === 3 ? 'swap' : '')
      }
    >
      <div className="surface" ref={area} style={{ '--ratio': cam?.ratio } as CSSProperties}>
        {cam && <video aria-hidden="true" muted playsInline ref={cam.video} hidden={!live} />}
        {ids(p.count).map((v) => (
          <div
            className={
              'zone v' + v + (drag?.moved && Math.floor(drag.x * p.count) === v ? ' over' : '')
            }
            key={v}
            style={{ left: pct(v / p.count), width: pct(1 / p.count) }}
          >
            <div className="tag">
              <i />
              {vlan(v)}
            </div>
          </div>
        ))}
        <svg className="wires" viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
          {pos.map(({ x, y }, i) => {
            if (live && !cam.marks[i].hit) return null
            const X = 1000 * x,
              Y = 600 * y,
              sx = center.x * 1000,
              sy = center.y * 600
            const event = visible.find((e) => e.port === i)
            const d =
              campus
                ? 'M500 ' + sy + ' C500 ' + (sy + 90) + ' ' + (X + (c[i] === 1 ? (i % 2 ? 85 : -85) : 0)) + ' ' + (Y - 100) + ' ' + X + ' ' + Y
              : p.count === 3
                ? 'M500 192 C500 310 ' + X + ' 270 ' + X + ' ' + Y
                : 'M' +
                  sx +
                  ' ' +
                  sy +
                  ' C' +
                  (sx + (X - sx) * 0.57) +
                  ' ' +
                  sy +
                  ' ' +
                  (X - (X - sx) * 0.57) +
                  ' ' +
                  Y +
                  ' ' +
                  X +
                  ' ' +
                  Y
            const color = event?.type === 'filtered' ? '#8994a5' : led[c[i]]
            const active = event?.type === 'forward' || event?.type === 'ingress'
            return (
              <g key={i} opacity={isFrame && !event ? 0.32 : 1}>
                <path
                  d={d}
                  stroke={active ? color : '#193962'}
                  strokeWidth={active ? 12 : 6.8}
                  transform="translate(0 3)"
                  opacity={active ? 0.2 : 0.12}
                />
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeDasharray={event?.type === 'filtered' ? '5 5' : undefined}
                  strokeWidth={active ? 6.3 : 4.5}
                />
                {event?.type !== 'filtered' && (
                  <path d={d} stroke="#ffffff" opacity={active ? .72 : .38} strokeWidth="1.25" transform="translate(0 -1)" />
                )}
                {last?.port === i && active && (
                  <circle r="9" fill="#fff" stroke={color} strokeWidth="4" key={g.step}>
                    <animateMotion
                      ref={beginMotion}
                      begin="indefinite"
                      path={d}
                      dur="0.76s"
                      fill="freeze"
                      keyPoints={last.type === 'ingress' ? '1;0' : '0;1'}
                      keyTimes="0;1"
                      calcMode="linear"
                    />
                  </circle>
                )}
              </g>
            )
          })}
        </svg>
        <div className="switch" style={{ top: pct(center.y) }}>
          <div className="lid"><i aria-hidden="true" /> SW–01 <i aria-hidden="true" /></div>
          <div className="rack">
            {ids(8).map((i) => (
              <i className={i < c.length ? 'on' + (i === last?.port ? ' port-' + last.type : '') : ''} key={i} />
            ))}
          </div>
          {last?.type === 'filtered' && (
            <div className="filtered">
              × {name(last.port)} {zh ? '隔离' : 'filtered'}
            </div>
          )}
        </div>
        {pos.map(({ x, y }, i) => {
          if (live && !cam.marks[i].hit) {
            const ghost = cam.marks[i].outline
            return ghost && !cam.duplicates.includes(i) ? (
              <span
                key={i}
                className="lost-card"
                aria-hidden="true"
                style={{ left: pct(ghost.x), top: pct(ghost.y) }}
              >
                {name(i)} ?
              </span>
            ) : null
          }
          const event = visible.find((e) => e.port === i)
          const uri = icons?.[i]?.[c[i]]
          const active = drag?.id === i && drag.moved
          const groupSize = members(c, c[i]).length
          const label = campus ? name(i) + ' · ' + role(i, zh) : 'PC ' + name(i)
          return (
            <button
              type="button"
              key={i}
              data-host={name(i)}
              aria-label={label + ', ' + vlan(c[i])}
              title={campus ? label : undefined}
              className={'host v' + c[i] + (campus && groupSize >= 3 ? ' dense' : '') + (active ? ' moving' : '') + (i === highlight ? ' changed' : '')}
              style={{ left: pct(x), top: pct(y) }}
              disabled={!canMove}
              onPointerDown={(e) => down(i, e)}
              onPointerMove={move}
              onPointerUp={up}
              onLostPointerCapture={() => setDrag(null)}
              onClick={(e) => {
                if (!e.detail) place(i, (c[i] + 1) % p.count)
              }}
              onKeyDown={(e) => {
                if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
                  e.preventDefault()
                  place(i, (c[i] + (e.key === 'ArrowLeft' ? p.count - 1 : 1)) % p.count)
                }
              }}
            >
              <div className="pcbody">
                {campus && i === 1 ? <GradeServer /> : uri ? (
                  <img alt="" draggable={false} src={uri} />
                ) : (
                  <div className="monitor">
                    <b>{name(i)}</b>
                    <i />
                  </div>
                )}
              </div>
              <span className="station">
                <i />
                {campus ? <>{name(i)}<span className="role-text">{role(i, zh)}</span></> : label}
              </span>
              {phase === 'predict' && i === p.source && (
                <span className="sender">{zh ? '发送方' : 'SENDER'}</span>
              )}
              {event && (
                <span className={'event ' + event.type}>
                  {event.type === 'filtered' ? '×' : event.type === 'ingress' ? '↑' : '✓'}
                </span>
              )}
            </button>
          )
        })}
        {cross && (
          <div className="align">
            {zh ? '请按分组摆放' : 'Align cards'} ·{' '}
            {c.map((v, i) => (
              <b key={i}>
                {name(i)} → {(v + 1) * 10} {positionsOK?.[i] ? '✓' : ''}
              </b>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
