import type { Dispatch } from 'react'
import { ids, members, name, names, recipients, vlan, type Game, type Event } from './engine'

export function role(port: number, zh: boolean) {
  return (zh ? ['教师', '成绩服务器', '学生 1', '学生 2', '访客']
    : ['Teacher', 'Grade server', 'Student 1', 'Student 2', 'Guest'])[port]
}

// Matching the exact membership checks both required links and isolation.
export function CampusAudit({ g, zh, send }: { g: Game; zh: boolean; send: Dispatch<Event> }) {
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
