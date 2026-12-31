import { useLayoutEffect, useRef, useState, type Dispatch } from 'react'
import { ids, members, name, names, recipients, vlan, type Action, type Game, type Event } from './engine'
import { previewCampusMove } from './campusTrial'

export function role(port: number, zh: boolean) {
  return (zh ? ['教师', '成绩服务器', '学生 1', '学生 2', '访客']
    : ['Teacher', 'Grade server', 'Student 1', 'Student 2', 'Guest'])[port]
}

type PreviewProps = { g: Game; zh: boolean; send: Dispatch<Event> }
type Proposal = { action: Action; back?: Action }

function CampusPreview({ g, zh, send }: PreviewProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [proposal, setProposal] = useState<Proposal | null>(null)
  const tr = (en: string, cn: string) => zh ? cn : en
  const { c, p } = g
  const source = p.source
  const label = (port: number) => name(port) + ' · ' + role(port, zh)
  const propose = (port: number, to = (c[port] + 1) % p.count) => setProposal({ action: { port, to } })
  const action = proposal?.action
  const trial = action && previewCampusMove(g, action)
  const alternative = proposal?.back ?? trial?.alternative
  useLayoutEffect(() => {
    if (proposal && !dialog.current?.open) dialog.current?.showModal()
  }, [proposal])

  function outcome(result: NonNullable<typeof trial>) {
    const origin = name(source)
    const network = vlan(result.senderVlan)
    const added = names(result.addedUnexpected)
    const still = names(result.stillUnexpected)
    const missing = names(result.missing)
    if (added) return tr(
      'New unintended receiver' + (result.addedUnexpected.length > 1 ? 's' : '') + ' · ' + added +
        ' would receive broadcasts from ' + origin + ' on ' + network + '.',
      '新增意外接收者 ' + added + '。' + added + ' 将与 ' + origin + ' 同属 ' + network + '。')
    if (still) return tr(
      'No new unintended receivers. ' + still + ' would still receive broadcasts from ' + origin + '.',
      '没有新增意外接收者。' + still + ' 仍会收到 ' + origin + ' 的广播。')
    if (missing) return tr(
      missing + ' would miss the broadcast. Check which devices share ' + network + ' with ' + origin + '.',
      missing + ' 还收不到广播。检查谁与 ' + origin + ' 同属 ' + network + '。')
    return result.complete
      ? tr('All three groups would match. Apply the move and check the network.',
        '三组都将符合要求。应用这一步后，点击“验证配置”。')
      : tr('This sender would reach the intended group. Other groups still need work.',
        '这个发送方的广播范围符合要求。其他组仍需调整。')
  }

  function reception(receives: boolean, wanted: boolean) {
    const extra = receives && !wanted
    return <span className="trial-reception" data-state={extra ? 'extra' : receives ? 'expected' : 'filtered'}>
      <span aria-hidden="true">{extra ? '!' : receives ? '✓' : '–'}</span>
      {extra ? tr('Unintended', '意外收到') : receives ? tr('Receives', '正常收到') : tr('Filtered', '被隔离')}
    </span>
  }

  return <>
    <button className="preview-entry" data-id="preview-move" aria-haspopup="dialog" onClick={() => propose(source)}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 12h4c6 0 3-7 9-7h4m-4-3 4 3-4 3M8 12c6 0 3 7 9 7h4m-4-3 4 3-4 3"/>
        <circle cx="3" cy="12" r="2"/>
      </svg>
      {tr('Preview a move', '预演一步')}
    </button>
    <dialog className="campus-preview" aria-labelledby="preview-title" aria-describedby="preview-tip"
      ref={dialog} onClose={() => setProposal(null)}>
      {proposal && action && trial && <>
        <div className="preview-head">
          <h2 id="preview-title">{tr('Preview a move', '预演一步')}</h2>
          <button className="preview-close" aria-label={tr('Close', '关闭')} onClick={() => dialog.current?.close()}>×</button>
        </div>
        <p id="preview-tip">{tr('Compare the effects. Only applied moves count.', '比较移动前后的广播范围，应用后才计步。')}</p>
        <div className="trial-controls">
          <label>
            {tr('Move device', '移动设备')} · {vlan(c[action.port])}
            <select data-id="preview-port" value={action.port}
              onChange={e => propose(Number(e.currentTarget.value))}>
              {ids(c.length).map(i => <option key={i} value={i}>{label(i)}</option>)}
            </select>
          </label>
          <div>
            <span id="preview-destination">{tr('Destination', '移至')}</span>
            <div className="trial-targets" role="group" aria-labelledby="preview-destination">
              {ids(p.count).filter(v => v !== c[action.port]).map(v =>
                <button key={v} data-preview-vlan={(v + 1) * 10} className={'v' + v} aria-pressed={v === action.to}
                  onClick={() => propose(action.port, v)}>{vlan(v)}</button>)}
            </div>
          </div>
        </div>
        <table>
          <caption>{tr('Broadcast from ', '广播源 ')}<b>{label(source)}</b></caption>
          <thead><tr>
            <th scope="col">{tr('Device', '设备')}</th>
            <th scope="col">{tr('Before', '当前')}</th>
            <th scope="col">{tr('Preview', '预演后')}</th>
          </tr></thead>
          <tbody>
            {trial.rows.map(({ port, before, after, wanted }) =>
              <tr key={port} data-preview-receiver={name(port)} data-changed={before !== after}>
                <th scope="row"><b>{name(port)}</b> {role(port, zh)}</th>
                <td>{reception(before, wanted)}</td>
                <td>{reception(after, wanted)}</td>
              </tr>)}
          </tbody>
        </table>
        <div className="trial-summary" data-tone={trial.addedUnexpected.length ? 'extra' : trial.complete ? 'complete' : 'info'}>
          <p role="status" data-id="preview-outcome">{outcome(trial)}</p>
          {alternative && <button data-id="preview-alternative" onClick={() =>
            setProposal({ action: alternative, back: proposal.back ? undefined : action })}>
            {proposal.back
              ? tr('Preview ' + name(alternative.port) + ' first again', '返回先移动 ' + name(alternative.port) + ' 的方案')
              : tr('Would moving ' + name(alternative.port) + ' first prevent this?',
                '先移动 ' + name(alternative.port) + '，能避免新增意外接收者吗？')}
            <span aria-hidden="true">→</span>
          </button>}
        </div>
        <div className="trial-actions">
          <button data-id="cancel-preview" onClick={() => dialog.current?.close()}>{tr('Cancel', '取消')}</button>
          <button data-id="apply-preview" className="primary" onClick={() => {
            dialog.current?.close()
            send({ type: 'move', action })
          }}>{tr('Apply ', '应用 ')}{name(action.port)} → {vlan(action.to)}</button>
        </div>
      </>}
    </dialog>
  </>
}

// Matching the exact membership checks both required links and isolation.
export function CampusAudit({ g, zh, send }: PreviewProps) {
  const tr = (en: string, cn: string) => zh ? cn : en
  const { p, c, phase } = g
  const receivers = recipients(c, p.source)
  return (
    <div className="audit">
      <div className="policy">
        {ids(p.count).map(v => {
          const group = members(p.target, v)
          const connected = members(c, c[group[0]])
          const ok = connected.length === group.length && group.every(i => connected.includes(i))
          return <div className="policy-row" key={v} data-ok={ok}>
            <span className={'policy-mark ' + (ok ? 'good' : 'warn')}>{ok ? '✓' : '×'}</span>
            <b>{names(group)}</b>
            <span>{[
              tr('Teacher + grade server', '教师与成绩服务器'),
              tr('Students only', '两台学生电脑'),
              tr('Guest alone', '访客单独分组'),
            ][v]}</span>
          </div>
        })}
      </div>
      <div className="probe">
        <label>
          {tr('Send from', '广播源')}
          <select aria-label={tr('Broadcast sender', '广播发送方')} disabled={phase !== 'edit'}
              value={p.source} onChange={e => send({ type: 'sender', port: Number(e.target.value) })}>
            {ids(c.length).map(i => <option key={i} value={i}>{name(i)} · {role(i, zh)}</option>)}
          </select>
        </label>
        <div aria-live="polite">
          <span>{vlan(c[p.source])} →</span>
          <strong>{receivers.length ? names(receivers) : tr('Nobody', '无人接收')}</strong>
        </div>
      </div>
      {phase === 'edit' && <CampusPreview g={g} zh={zh} send={send} />}
    </div>
  )
}

export function GradeServer() {
  return (
    <svg className="server-icon" viewBox="0 0 112 108" aria-hidden="true">
      <path fill="#495a74" d="M15 20 34 7h60l7 12v62L85 94H15Z"/>
      <path fill="#8193a9" d="M15 20 34 7h60L85 20Z"/>
      <path fill="#33415a" d="M85 20 94 7l7 12v62L85 94Z"/>
      <rect x="12" y="19" width="75" height="76" rx="6" fill="#253449"/>
      {[25,46,67].map(y => <g key={y}>
        <rect x="17" y={y} width="65" height="16" rx="3" fill="#556782"/>
        <rect x="21" y={y+3} width="37" height="10" rx="2" fill="#17263a"/>
        <circle cx="74" cy={y+8} r="3" fill="#72f0be"/>
        <circle cx="65" cy={y+8} r="2" fill="#e5eeff"/>
      </g>)}
      <rect x="24" y="32" width="30" height="36" rx="4" fill="var(--v)" stroke="white" strokeWidth="2"/>
      <text x="39" y="58" textAnchor="middle" fill="white" fontSize="24" fontWeight="bold">B</text>
    </svg>
  )
}
