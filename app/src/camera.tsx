import { useEffect, useRef, useState } from 'react'
import { inspectFrame, cell } from './vision'
import { blankTracking, track, accepted } from './tracking'
import { name, same, type Game, type Event } from './engine'
import { emptyMeter } from './meter'

const blankFrame = { duplicates: [] as number[], brightness: 128 }
export function useCameraFeed() {
  const [live, setLive] = useState(false),
    [stalled, setStalled] = useState(false),
    [error, setError] = useState(''),
    [waiting, setWaiting] = useState(false)
  const video = useRef<HTMLVideoElement>(null),
    [marks, setMarks] = useState(blankTracking),
    [aligned, align] = useState(false)
  const camera = useRef<MediaStream | null>(null),
    session = useRef(0),
    lastFrame = useRef(0)
  const [ratio, setRatio] = useState(4 / 3)
  const meter = useRef(emptyMeter())
  const [quality, setQuality] = useState(blankFrame)
  const ready = accepted(marks)
  function stop() {
    ++session.current
    camera.current?.getTracks().forEach((t) => {
      t.onended = null
      t.stop()
    })
    camera.current = null
    meter.current = emptyMeter()
    lastFrame.current = 0
    setStalled(false)
    if (video.current) video.current.srcObject = null
    setWaiting(false)
    setLive(false)
    setMarks(blankTracking())
    align(false)
  }
  function realign() {
    align(false)
    setQuality(blankFrame)
    setMarks(blankTracking())
  }
  function fresh() {
    return !document.hidden && !!lastFrame.current && performance.now() - lastFrame.current <= 450
  }
  async function open(onReady: () => void) {
    const id = ++session.current
    setWaiting(true)
    setError('')
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotSupportedError')
      const s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 960 }, height: { ideal: 720 } },
      })
      if (session.current !== id) {
        s.getTracks().forEach((t) => t.stop())
        return
      }
      camera.current = s
      const el = video.current!
      el.srcObject = s
      const source = s.getVideoTracks()[0]
      if (!source || source.readyState === 'ended') throw new DOMException('', 'NotFoundError')
      source.onended = () => {
        if (id === session.current) {
          stop()
          setError('ended')
        }
      }
      // An acquired stream may never deliver its first frame. Do not time out permission prompts.
      const timeout = window.setTimeout(() => {
        if (id === session.current) {
          stop()
          setError('NoFrames')
        }
      }, 6000)
      try {
        await el.play()
      } finally {
        window.clearTimeout(timeout)
      }
      if (session.current !== id) return
      onReady()
      setWaiting(false)
      setLive(true)
      realign()
    } catch (e) {
      if (id === session.current) {
        stop()
        setError((e as Error)?.name || 'denied')
      }
    }
  }
  useEffect(() => {
    const visibility = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', stop)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', stop)
    }
  }, [])
  useEffect(() => {
    if (!live) return
    const el = video.current!,
      buf = document.createElement('canvas')
    const ctx = buf.getContext('2d', { willReadFrequently: true })!
    const source = camera.current?.getVideoTracks()[0]
    if (!source) return
    const id = session.current
    let frameId = 0, submitted = 0, sampled = -1, paused = false
    const started = performance.now()
    const hasFrameCallback = typeof el.requestVideoFrameCallback === 'function'
    // A MediaStream clock can keep advancing over the same frozen image.
    function presented() {
      if (session.current !== id) return
      submitted++
      frameId = el.requestVideoFrameCallback(presented)
    }
    if (hasFrameCallback) frameId = el.requestVideoFrameCallback(presented)
    function invalidate() {
      if (paused || session.current !== id) return
      paused = true
      lastFrame.current = 0
      setStalled(true)
      realign()
    }
    source.addEventListener('mute', invalidate)
    const token = window.setInterval(() => {
      if (id !== session.current) return
      const sequence = hasFrameCallback
        ? submitted
        : el.getVideoPlaybackQuality?.().totalVideoFrames || el.currentTime
      if (source.muted || performance.now() - (lastFrame.current || started) > 450) invalidate()
      if (source.muted || el.readyState < 2 || sequence === sampled || !el.videoWidth || !el.videoHeight)
        return
      sampled = sequence
      if (paused) {
        paused = false
        setStalled(false)
      }
      const scale = Math.min(1, 640 / Math.max(el.videoHeight, el.videoWidth))
      const w = Math.round(el.videoWidth * scale),
        h = Math.round(el.videoHeight * scale)
      if (buf.width !== w || buf.height !== h) {
        buf.width = w
        buf.height = h
        setRatio(el.videoWidth / el.videoHeight)
        realign()
      }
      ctx.drawImage(el, 0, 0, w, h)
      const { hits, duplicates, brightness } = inspectFrame(ctx.getImageData(0, 0, w, h))
      const now = performance.now()
      lastFrame.current = now
      meter.current.samples++
      if (hits.every(Boolean)) meter.current.complete++
      meter.current.size = el.videoWidth + ' × ' + el.videoHeight
      setQuality({ duplicates, brightness })
      setMarks((prev) => track(prev, hits, now))
    }, 86)
    return () => {
      clearInterval(token)
      source.removeEventListener('mute', invalidate)
      if (hasFrameCallback) el.cancelVideoFrameCallback(frameId)
    }
  }, [live])
  return {
    open,
    stop,
    live,
    error,
    waiting,
    video,
    ratio,
    marks,
    meter,
    ...quality,
    aligned,
    align,
    ready,
    stalled,
    fresh,
    realign,
    clear: () => setError(''),
  }
}

// Only the scored lesson commits moves. AR can inspect a free arrangement
// through the same stream lifecycle, detector, and stability gate.
export function useLabCamera(g: Game, dispatch: (e: Event) => void) {
  const feed = useCameraFeed()
  const { marks, live, ready, aligned, align, fresh } = feed
  const positions = marks.map((t) => t.group)
  const synced = ready && same(positions, g.c)
  useEffect(() => {
    if (!live || !ready || !fresh()) return
    if (!aligned) {
      if (synced) align(true)
      return
    }
    if (g.phase !== 'edit') {
      if (!synced) align(false)
      return
    }
    positions.forEach((to, port) => {
      if (g.c[port] !== to) dispatch({ type: 'move', action: { port, to } })
    })
  }, [live, marks, aligned, g.phase])
  return { ...feed, synced }
}

export function PrintCards() {
  return (
    <section className="print">
      <h1>
        PaperNet <span>01 &nbsp; / &nbsp; VLAN LAB</span>
      </h1>
      <p>Print at 100% on A4. Cut along the dashed lines and keep the white borders.</p>
      <p>请用 A4 纸按原尺寸打印，沿虚线剪下三张卡片，保留白边。每个黑色方块边长为 64 毫米。</p>
      <div>
        {[0, 1, 2].map((i) => (
          <article key={i}>
            <svg viewBox="0 0 6 6" shapeRendering="crispEdges">
              <rect width="6" height="6" fill="#000" />
              {Array.from({ length: 36 }, (_, k) =>
                cell(i, k % 6, (k / 6) | 0) ? (
                  <rect key={k} x={k % 6} y={(k / 6) | 0} width="1" height="1" fill="#fff" />
                ) : null,
              )}
            </svg>
            PC {name(i)}
          </article>
        ))}
        <section>
          <h2>First broadcast · 第一次广播</h2>
          <p>
            Open Camera lab. Start with A and C on the left of the camera view and B on the right. Keep
            the three cards flat and clear of the divider.
          </p>
          <p>
            选择“实体实验”。按取景画面摆放，左侧放 A 和 C，右侧放
            B。三张卡平放，避开中线，尽量均匀照明。
          </p>
          <p>Predict who will receive A’s broadcast. Then move one card and check the network.</p>
          <p>先预测谁能收到 A 的广播，再移动一张卡片，验证分组。</p>
        </section>
      </div>
    </section>
  )
}
