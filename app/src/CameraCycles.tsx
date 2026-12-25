import { useEffect, useRef, useState } from 'react'
import { type useLabCamera } from './camera'
import { cycleReport, cycleTarget, released, type Cycle } from './field'

export function saveReport(kind: 'actions' | 'soak' | 'cycles', data: object) {
  const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.download = 'PaperNet-field' + (kind === 'actions' ? '' : '-' + kind) + '.json'
  link.href = URL.createObjectURL(file)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}

type Props = {
  cam: ReturnType<typeof useLabCamera>
  home: boolean
  setCycling: (busy: boolean) => void
  reset: () => void
}

export function CameraCycles({ cam, home, setCycling, reset }: Props) {
  const [rounds, setRounds] = useState<Cycle[]>([])
  const [interrupted, setInterrupted] = useState(false)
  const [opening, setOpening] = useState(false)
  const started = useRef(0)
  const r = cycleReport(rounds, interrupted)
  const done = interrupted || rounds.length === cycleTarget
  const ready = home && cam.live && cam.fresh()
  useEffect(() => {
    if (opening && !cam.waiting && !cam.live) {
      setOpening(false)
      setInterrupted(true)
    }
  }, [opening, cam.waiting, cam.live])
  function open() {
    started.current = performance.now()
    setOpening(true)
    setCycling(true)
    void cam.open(() => {})
  }
  function close(cancel: boolean) {
    const video = cam.video.current
    const stream = video?.srcObject
    const tracks = stream instanceof MediaStream ? stream.getTracks() : []
    const { size, samples } = cam.meter.current
    const aligned = !cancel && home && cam.fresh()
    cam.stop()
    setOpening(false)
    if (tracks.length) {
      const cycle = {
        seconds: Number(((performance.now() - started.current) / 1000).toFixed(2)),
        size, samples, aligned, tracks: tracks.length,
        ended: tracks.filter(t => t.readyState === 'ended').length,
        detached: video?.srcObject === null,
      }
      setRounds(prev => [...prev, cycle])
      if (!released(cycle) || !aligned) setInterrupted(true)
    } else setInterrupted(true)
  }
  function restart() {
    setOpening(false)
    setRounds([])
    setInterrupted(false)
    reset()
  }
  return <>
    <div className="kicker"><b>相机开关</b><span>已确认 {r.completed} / {cycleTarget}</span></div>
    <h1>{done ? interrupted ? '测试未完成' : '已完成 5 次开关'
      : cam.live ? ready ? '已对齐，请关闭相机' : '请对齐三张卡'
      : '第 ' + (rounds.length + 1) + ' 次开启'}</h1>
    <p>{done ? interrupted ? '本轮已停止。只统计对齐后正常关闭并释放轨道的次数。'
        : '五次视频轨道均已结束，播放器已与视频流断开。请另行确认设备指示灯。'
      : '将 A、C 放在左侧，B 放在右侧。每次手动开启，等待三张卡稳定后点击关闭。'}</p>
    {cam.error && <p role="alert" className="alert">{cam.error === 'NotAllowedError'
      ? '请确认浏览器已允许使用相机。' : '请检查设备连接和浏览器权限后再试。'}</p>}
    <ol className="cycle-log">
      {Array.from({ length: cycleTarget }, (_, i) => {
        const item = rounds[i]
        return <li key={i}><b>第 {i + 1} 次</b>
          {item ? <span className={released(item) && item.aligned ? 'success' : ''}>
            {item.samples} 次检测 · {released(item) ? item.aligned ? '已释放' : '已取消' : '释放异常'}
          </span> : <span>{!done && i === rounds.length && opening ? '正在检查' : '待测'}</span>}
        </li>
      })}
    </ol>
    <div className="actions">
      {done ? <>
        <button className="primary" data-id="export" onClick={() => saveReport('cycles', r)}>导出开关记录 JSON</button>
        <button className="field-text" data-id="restart" onClick={restart}>清除记录，重新准备</button>
      </> : <>
        {cam.live
          ? <button className="primary" data-id="close" disabled={!ready} onClick={() => close(false)}>关闭并检查释放</button>
          : <button className="primary" data-id="open" disabled={opening} onClick={open}>
            {opening ? '等待相机授权…' : '开启相机'}
          </button>}
        {(opening || rounds.length > 0) && <button className="field-text" data-id="stop" onClick={() => close(true)}>提前结束</button>}
      </>}
    </div>
  </>
}
