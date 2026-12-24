import { useEffect, useState, type RefObject } from 'react'

export const emptyMeter = () => ({ samples: 0, complete: 0, size: '' })
type Props = { zh: boolean; meter: RefObject<ReturnType<typeof emptyMeter>> }

// Only count animation callbacks while the user is monitoring the lab.
// The detector maintains its own counters, independent of the display refresh rate.
function Readings({ zh, meter }: Props) {
  const [stats, setStats] = useState({ seconds: 0, frames: 0, ...emptyMeter() })
  useEffect(() => {
    const start = performance.now()
    const initial = { ...meter.current }
    let frames = 0, id = 0
    function count() {
      frames++
      id = requestAnimationFrame(count)
    }
    id = requestAnimationFrame(count)
    const timer = window.setInterval(() => {
      const current = meter.current
      setStats({
        seconds: (performance.now() - start) / 1000,
        samples: current.samples - initial.samples,
        complete: current.complete - initial.complete,
        size: current.size,
        frames,
      })
    }, 1000)
    return () => {
      cancelAnimationFrame(id)
      clearInterval(timer)
    }
  }, [meter])
  const { seconds, frames, samples, complete, size } = stats
  const rate = (n: number) => seconds ? (n / seconds).toFixed(1) : '—'
  const time = (n: number) => String(Math.floor(n)).padStart(2, '0')
  const values = [
    [zh ? '测量时长' : 'Elapsed', time(seconds / 60) + ':' + time(seconds % 60)],
    [zh ? '视频尺寸' : 'Video size', size || '—'],
    [zh ? '页面刷新' : 'Page refresh', rate(frames) + ' fps'],
    [zh ? '检测频率' : 'Detection', rate(samples) + ' Hz'],
    [zh ? '三卡齐全 / 检测次数' : 'All three / samples', complete + ' / ' + samples],
  ]
  return (
    <div className="readings">
      <dl>
        {values.map(([label, value], i) => (
          <div key={i}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <p>{zh
        ? '从展开时开始取平均值。三卡齐全只表示检测到三个不同编号，移动仍需连续三次稳定。收起后清零。'
        : 'Averages since opening. Three unique markers count as a complete sample. A move still needs three stable samples. Close to reset.'}</p>
    </div>
  )
}

export function CameraMeter(props: Props) {
  const [open, setOpen] = useState(false)
  return (
    <details className="camera-meter" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{props.zh ? '相机读数' : 'Camera stats'}</summary>
      {open && <Readings {...props} />}
    </details>
  )
}
