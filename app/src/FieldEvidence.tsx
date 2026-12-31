import { useState } from 'react'
import { checks, readEvidence, type Entry, type Evidence } from './fieldEvidenceData'
import { attempts, covers, cycleTarget, released, soakMinutes, type FieldMode } from './field'
import './evidence.css'

type Tr = (en: string, cn: string) => string
const names = (tr: Tr) => ({
  actions: tr('Card movement', '纸卡动作'), soak: tr('10-minute hold', '10 分钟长测'),
  cycles: tr('Camera release', '相机开关'),
})
const reason = (tr: Tr) => ({
  complete: '', stopped: tr('Stopped early', '提前结束'), stream: tr('Video interrupted', '视频中断'),
  size: tr('Frame size changed', '画面尺寸改变'), gap: tr('Sampling gap', '采样中断'),
  still: tr('Baseline failed', '静置检查异常'), interrupted: tr('Interrupted', '开关测试中断'),
})
const sources = (tr: Tr) => [
  tr('Unknown', '待核对'), tr('Physical cards', '实拍纸卡'), tr('Synthetic / virtual', '合成或虚拟输入'),
]
function Choice({ title, options, value, onChange }: {
  title: string; options: string[]; value: number; onChange: (v: number) => void
}) {
  return <label className="ev-choice">
    <span>{title}</span>
    <select value={value} onChange={e => onChange(Number(e.target.value))}>
      {options.map((text, i) => <option key={i} value={i}>{text}</option>)}
    </select>
    <b>{options[value]}</b>
  </label>
}

function Metrics({ row, tr }: { row: Entry; tr: Tr }) {
  let metrics: [string, string | number][]
  let marks: boolean[] = []
  if (row.kind === 'actions') {
    metrics = [
      [tr('Still test', '静置时长'), row.baseline ? row.baseline.seconds + ' s' : '—'],
      [tr('Still moves', '静置误动'), row.baseline?.moves ?? '—'],
      [tr('Incomplete frames', '静置缺卡次数'), row.baseline ? row.missing : '—'],
      [tr('Correct / tried', '跨区正确 / 已测'), row.attempts ? row.correct + ' / ' + row.attempts : '—'],
      [tr('Missed / extra', '漏检 / 多计'), row.attempts ? row.missed + ' / ' + row.extra : '—'],
      [tr('Clean recoveries', '遮挡无误动 / 已测'), row.covers ? row.recovered + ' / ' + row.covers : '—'],
    ]
  } else if (row.kind === 'soak') {
    metrics = [
      [tr('Minutes logged', '完整分钟'), row.minutes.length + ' / ' + soakMinutes],
      [tr('Duration', '实测时长'), row.total.seconds + ' s'],
      [tr('All three / samples', '三卡齐全 / 检测'), row.total.allThree + ' / ' + row.total.samples],
      [tr('Moves', '累计移动'), row.total.moves],
    ]
    marks = row.minutes.map(m => !m.moves && m.samples === m.allThree)
  } else {
    metrics = [
      [tr('Ready and released', '对齐后释放'), row.completed + ' / ' + cycleTarget],
      [tr('Tracks ended', '已结束视频轨道'), row.rounds.reduce((n,r) => n + r.ended, 0) +
        ' / ' + row.rounds.reduce((n,r) => n + r.tracks, 0)],
      [tr('Player detached', '播放器已断开'), row.rounds.filter(r => r.detached).length + ' / ' + row.rounds.length],
    ]
    marks = row.rounds.map(r => r.aligned && r.samples > 0 && released(r))
  }
  return <>
    <dl className="ev-figures">{metrics.map(([label,value]) =>
      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {marks.length > 0 && <div className="ev-segments">
      <span>{row.kind === 'soak' ? tr('Minute', '分钟') : tr('Round', '轮次')}</span>
      {marks.map((ok,i) => <b key={i} data-ok={ok}>{i + 1} {ok ? '✓' : '!'}</b>)}
    </div>}
    <p className="ev-note">{row.kind === 'actions'
      ? tr('Aim for no movement in 30 s, at least 9/' + attempts + ' clean crossings, no extra counts and ' + covers + ' clean recoveries.',
        '目标为静置 30 秒无误动、跨区至少 9/' + attempts + '、无多计、' + covers + ' 次遮挡均无误动。')
      : row.kind === 'soak'
        ? tr('! marks a minute with missing cards or movement. Totals include partial time.',
          '叹号标出有缺卡或移动的分钟。总量包含未满一分钟的记录。')
        : tr('! marks a round without confirmed alignment, samples or release.',
          '叹号标出未对齐、缺少样本或释放异常的轮次。')}</p>
  </>
}

function Sheet({ data, tr }: { data: Evidence; tr: Tr }) {
  const [source, setSource] = useState<Record<FieldMode, number>>({ actions: 0, soak: 0, cycles: 0 })
  const [led, setLed] = useState(0)
  const [heat, setHeat] = useState(0)
  const rows = Object.values(data)
  const varied = new Set(rows.map(r => r.size).filter(Boolean)).size > 1 ||
    (data.cycles?.kind === 'cycles' && data.cycles.varying)
  const simulated = rows.some(r => source[r.kind] === 2)
  const unknown = rows.some(r => !source[r.kind])
  const needsReview = varied || rows.some(r => r.review) || led === 2 || heat === 2
  return <>
    <div className="ev-verdict" aria-live="polite">
      <strong>{tr('Records', '已载入')}　{rows.length} / 3</strong>
      <span>{simulated ? tr('Contains simulated input', '包含模拟输入') : unknown ?
        tr('Source unconfirmed', '来源待核对') : tr('Physical cards · stated by operator', '实拍纸卡 · 操作人自报')}</span>
      {rows.length < 3 && <span>{tr('Partial set', '记录未齐')}</span>}
      {needsReview && <span>{tr('Review needed', '存在异常，需复核')}</span>}
      {varied && <span>{tr('Different video sizes', '画面尺寸不一致')}</span>}
    </div>
    <p className="ev-caution">{tr('Source labels are entered manually. File checks cannot establish hardware performance. Treat synthetic and unknown inputs separately.',
      '输入来源由操作人手动标注，文件核验不能证明真机表现。模拟或未核对的记录请与实拍分开。')}</p>
    {checks.map(k => {
      const row = data[k]
      return <section key={k} className="ev-pane">
        <div className="ev-line"><h2>{names(tr)[k]}</h2>
          {row?.size && <small>{row.size}</small>}
          <strong className="ev-state" data-review={!row || row.review}>{!row ? tr('No record', '未载入')
            : reason(tr)[row.status] || (row.review ? tr('Review counts', '需复查计数') : tr('Log complete', '记录完整'))}</strong>
        </div>
        {row && <>
          <Metrics row={row} tr={tr}/>
          <div className="ev-meta">
            <Choice title={tr('Input source', '输入来源')} options={sources(tr)} value={source[k]} onChange={v => {
              setSource({ ...source, [k]: v })
              if (k === 'cycles') setLed(0)
              if (k === 'soak') setHeat(0)
            }}/>
            {k === 'cycles' && source[k] === 1 && <Choice title={tr('Camera indicator', '相机指示灯')}
              options={[tr('Unobserved', '未观察'), tr('Off after each close', '每次关闭后均熄灭'), tr('Stayed on', '出现未熄灭')]}
              value={led} onChange={setLed}/>}
            {k === 'soak' && source[k] === 1 && <Choice title={tr('Heat or lag', '发热或卡顿')}
              options={[tr('Unobserved', '未观察'), tr('None noticed', '未发现异常'), tr('Noticed', '出现异常')]}
              value={heat} onChange={setHeat}/>}
          </div>
        </>}
      </section>
    })}
    <button className="primary ev-noprint" onClick={() => window.print()}>{tr('Print or save PDF', '打印或保存 PDF')}</button>
  </>
}

export function FieldEvidence({ onBack }: { onBack: () => void }) {
  const [zh, setZh] = useState(true)
  const [batch, setBatch] = useState<Evidence | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [key, setKey] = useState(0)
  const tr: Tr = (en,cn) => zh ? cn : en
  async function load(files: File[]) {
    if (!files.length) return
    setBusy(true)
    setBatch(null)
    setError('')
    setKey(n => n + 1)
    try {
      if (files.length > 3 || files.some(f => f.size > 32768 || !/\.json$/i.test(f.name))) throw new Error('invalid')
      setBatch(readEvidence(await Promise.all(files.map(f => f.text()))))
    } catch (e) {
      setError(e instanceof Error && e.message === 'duplicate' ? 'duplicate' : 'invalid')
    } finally {
      setBusy(false)
    }
  }
  return <div className="field-evidence" lang={zh ? 'zh-CN' : 'en'}>
    <div className="ev-line ev-noprint">
      <button className="field-text" onClick={onBack}>← {tr('Back to checks', '返回纸卡验收')}</button>
      <button className="field-text" onClick={() => setZh(v => !v)}>{zh ? 'English' : '中文'}</button>
    </div>
    <h1>PaperNet · {tr('Camera field notes', '纸卡现场报告')}</h1>
    <div className="ev-upload ev-noprint">
      <p>{tr('Select up to three JSON exports from the same setup, one per check. Replacing the batch clears all manual labels. Files stay in this tab.',
        '选择同一测试环境导出的 1–3 份 JSON，每项一份。重新选择会替换本批记录并清除手工标注。文件只在本页处理。')}</p>
      <label className="primary">{tr('Select JSON files', '选择 JSON 文件')}
        <input type="file" multiple accept=".json" disabled={busy} onChange={e => {
          const files = Array.from(e.target.files || [])
          e.target.value = ''
          void load(files)
        }}/>
      </label>
      {batch && <button className="field-text" onClick={() => setBatch(null)}>{tr('Clear', '清空')}</button>}
    </div>
    {error && <p className="alert" role="alert">{error === 'duplicate'
      ? tr('Two files cover the same check. Select one per check.', '同一项目出现多份记录。每项只选一份。')
      : tr('Batch rejected. Select up to three original PaperNet field JSON exports.', '本批未通过核验。请选择至多三份未经修改的 PaperNet 纸卡 JSON。')}</p>}
    {batch ? <Sheet key={key} data={batch} tr={tr}/> : <section className="ev-guide ev-noprint">
      <h2>{tr('Collect the three records', '准备三份现场记录')}</h2>
      {checks.map((k,i) => <div key={k}><b>0{i+1}</b><div><h3>{names(tr)[k]}</h3>
        <p>{[
          tr('Keep cards still for 30 seconds. Confirm ten crossings and three occlusions.',
            '静置 30 秒，实际移动 A 卡十次、遮挡 C 卡三次。逐次确认。'),
          tr('Leave the cards in place. Check for missing markers, movement and device heat.',
            '保持纸卡不动，逐分钟核对缺卡与误动，留意发热和卡顿。'),
          tr('Open and close the camera five times. Observe the device light after each close.',
            '手动开关五次，每次关闭后都观察设备指示灯。'),
        ][i]}</p></div></div>)}
      <p>{tr('Export each JSON before resetting. Interrupted checks can also be reviewed.',
        '每项结束后先导出 JSON，再重置。中途中断的记录也可汇总。')}</p>
    </section>}
  </div>
}
