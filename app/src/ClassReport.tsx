import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { summarize } from './report'
import { difficulties } from './study'
import './report.css'

type Stats = ReturnType<typeof summarize>
type Translate = (en: string, cn: string) => string

function Summary({ data: s, tr }: { data: Stats; tr: Translate }) {
  const [oral, setOral] = useState(['', ''])
  const [confirmed, setConfirmed] = useState(false)
  const valid = oral.every(v => !v || (/^(0|[1-9]\d*)$/.test(v) && Number(v) <= s.total))
  const ready = valid && (!s.identicalRows || confirmed)
  const stages = [tr('Before', '前测'), tr('After', '后测')]
  const measures = [
    ['correct', tr('Both decisions correct', '两项全对')],
    ['broadcast', tr('Broadcast prediction', '广播预测正确')],
    ['grouping', tr('Port change', '端口调整正确')],
  ] as const
  const times = (n: number) => n + tr(' s', ' 秒')
  const labels = [
    tr('Skipped', '未回答'), tr('Recipients', '接收方'), tr('Port', '端口'),
    tr('Explanation', '解释'), tr('Controls', '操作'), tr('No difficulty', '无困难'),
  ]
  return <>
    {!!s.identicalRows && <section className="warning">
      <b>{tr('Identical extra rows included', '计入的重复行数')} · {s.identicalRows}</b>
      <label className="controls"><input type="checkbox" checked={confirmed}
        onChange={e => setConfirmed(e.target.checked)} />
        {tr('I verified one export per participant.', '我已核实每人只导出一份。')}</label>
    </section>}
    <article className={ready ? '' : 'unverified'}>
      <div className="topline"><h2>{tr('Paired self-checks', '配对自测结果')}</h2>
        <strong>{s.total} {tr(s.total === 1 ? 'record' : 'records', '份记录')}</strong></div>
      <p>{tr('Form order', '作答顺序')}　I → II　{s.firstI}　 /　II → I　{s.total - s.firstI}</p>
      <div className="measures">
        {measures.map(([key, name]) => <section key={key}>
          <h3>{name}</h3>
          {[s.before, s.after].map((stats, i) => <div className="bar" key={i}>
            <span>{stages[i]}</span><div><i style={{ width: stats[key] / s.total * 100 + '%' }}/></div>
            <b>{stats[key]}/{s.total}</b>
          </div>)}
        </section>)}
      </div>
      <h3>{tr('Both correct, by record', '逐份对照 · 两项全对')}</h3>
      <div className="changes">{[
        [tr('After only', '仅后测全对'), s.gained], [tr('Before only', '仅前测全对'), s.lost],
        [tr('Both times', '两次都全对'), s.both], [tr('Neither time', '两次均未全对'), s.neither],
      ].map(([label, val]) => <div key={label}>{label}<b>{val}</b></div>)}</div>
      <div className="details">
        <section><h3>{tr('Median time on screen', '前台用时中位数')}</h3>
          <p>{stages[0]} {times(s.before.medianSeconds)}　→　{stages[1]} {times(s.after.medianSeconds)}</p>
          <p>{tr('Practice', '练习')} {times(s.practiceMedian)}　·　{tr('Used hints', '使用提示')} {s.hints}/{s.total}</p>
        </section>
        <section><h3>{tr('Reported difficulty', '自报困难')}</h3>
          <div className="feedback">{difficulties.map((d,i) => <span key={d}>{labels[i]} {s.difficulty[d]}</span>)}</div>
        </section>
      </div>
      <h3>{tr('Can explain isolation · observer counts', '能独立解释隔离原理 · 观察者手工统计')}</h3>
      <p className="controls">{tr('Enter a count only if everyone was assessed. Leave unobserved stages blank.',
        '仅当全员均被观察时填写该阶段人数。未观察请留空。')}</p>
      <div className="oral">{stages.map((label,i) => <label key={i}>{label}
        <input type="text" inputMode="numeric" aria-label={label} value={oral[i]} placeholder="—"
          onChange={e => setOral(oral.map((v,j) => j === i ? e.target.value : v))}/>
        <b>{oral[i] === '' ? tr('Unmeasured', '未测量') : oral[i] + '/' + s.total}</b>
      </label>)}</div>
      {!valid && <p role="alert">{tr('Enter a whole number from 0 to ', '请填写非负整数，最多为 ')}{s.total}</p>}
      <p className="limit">{tr('Each file counts once. The two forms use different senders. These observations alone cannot establish a learning effect.',
        '每份文件计一次，两张试卷的发送方不同。结果只描述所选记录，不能单凭前后变化推断教学效果。')}</p>
      <button className="controls" disabled={!ready} onClick={() => window.print()}>{tr('Print or save PDF', '打印或保存为 PDF')}</button>
    </article>
  </>
}

function App() {
  const [zh, setZh] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(0)
  const [batch, setBatch] = useState(0)
  const [data, setData] = useState<Stats | null>(null)
  const tr: Translate = (en, cn) => zh ? cn : en
  useEffect(() => { document.documentElement.lang = zh ? 'zh-CN' : 'en' }, [zh])
  async function load(files: File[]) {
    if (!files.length) return
    setData(null)
    setBatch(n => n + 1)
    setBusy(true)
    setError(0)
    try {
      const rows: string[] = []
      for (const file of files) {
        if (!/\.csv$/i.test(file.name) || file.size > 8192) throw new Error('第 ' + (rows.length + 1) + ' 份')
        rows.push(await file.text())
      }
      setData(summarize(rows))
    } catch (e) {
      const index = e instanceof Error ? Number(e.message.match(/^第 (\d+) 份/)?.[1]) : 0
      setError(index || -1)
    } finally {
      setBusy(false)
    }
  }
  return <main>
    <header><strong>PaperNet <span>/ {tr('Classroom report', '课堂报告')}</span></strong>
      <button className="controls secondary" onClick={() => setZh(!zh)}>{zh ? 'English' : '中文'}</button>
    </header>
    <section className="intro controls">
      <div><h1>{tr('What changed after practice?', '练习前后，哪些答案变了？')}</h1>
        <p>{tr('Select one original CSV per consenting learner. Processing stays in this tab. Choosing again replaces the batch.',
          '每人选一份经同意导出的自测 CSV。仅在本页计算，重新选取会替换本批记录。')}</p></div>
      <div className="buttons">
        <label className="upload">{tr('Select CSV files', '选择 CSV 文件')}
          <input type="file" multiple accept=".csv" disabled={busy} onChange={e => {
            const files = Array.from(e.target.files || [])
            e.target.value = ''
            void load(files)
          }}/>
        </label>
        {data && <button className="secondary" onClick={() => setData(null)}>{tr('Clear', '清空')}</button>}
      </div>
    </section>
    {busy && <p role="status">{tr('Checking responses…', '正在核验作答…')}</p>}
    {error !== 0 && <p role="alert">{error > 0 && tr('File ', '文件序号 ') + error + ' · '}
      {tr('Could not verify this batch. Use unedited PaperNet CSV files. No results were kept.',
        '本批核验失败，请选择未修改的 PaperNet 自测 CSV。未保留统计结果。')}</p>}
    {data ? <Summary key={batch} data={data} tr={tr}/> :
      <section className="guide controls">
        <h2>{tr('Run a short classroom trial', '组织一次课堂试用')}</h2>
        {[
          [tr('Before practice', '独立前测'), tr('Start in Self-check. Alternate I → II and II → I. Ask for a prediction and a one-port fix before showing any hints.',
            '直接打开自测，交替使用 I → II 和 II → I。先独立预测接收方并选择一个端口调整，避免提前给提示。')],
          [tr('Practice', '练习约 10 分钟'), tr('Use the same practice time for everyone and finish at least one puzzle. Note any interruptions separately.',
            '统一练习时长，每人完成至少一道题。中断和额外帮助单独记录。')],
          [tr('After practice', '换题复测'), tr('Before showing results, ask again why the VLAN blocks a broadcast. Tally independent explanations and save one CSV per learner.',
            '查看答案前再次请同学口述为什么广播被隔离。前后两次都统计能独立解释的人数，每人保存一份 CSV。')],
        ].map(([title,body],i) => <div key={i}><b>0{i+1}</b><div><h3>{title}</h3><p>{body}</p></div></div>)}
      </section>}
  </main>
}
createRoot(document.getElementById('root')!).render(<App />)
