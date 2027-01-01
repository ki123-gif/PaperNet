import { useEffect, useRef, useState } from 'react'
import { PerspectiveCamera, type Matrix4Tuple } from 'three'
import { makeHardware } from './rig'
import { focal, markerMatrix } from './pose'
import type { Track } from './tracking'

type Props = { marks: Track[]; raw: boolean; onRenderer: (v: 'model'|'label') => void }
type Render = (tracks: Track[]) => void

// One transparent drawing surface for all three models. The camera sampling
// canvas contains only unmodified input pixels, never this overlay.
export function ARScene({marks,raw,onRenderer}: Props) {
  const canvas=useRef<HTMLCanvasElement>(null)
  const draw=useRef<Render|null>(null)
  const latest=useRef(marks)
  const [lost,setLost]=useState(false)
  useEffect(()=>{
    latest.current=marks
    if(!raw) draw.current?.(marks)
  },[marks,raw])
  useEffect(()=>{
    const element=canvas.current
    if(!element || lost) return
    function fallback() { setLost(true); onRenderer('label') }
    let rig: ReturnType<typeof makeHardware>
    try { rig=makeHardware(element,false,true) } catch { fallback(); return }
    if(!rig) {fallback();return}
    const hardware=rig
    const lens=new PerspectiveCamera(50,1,1,50000)
    hardware.router.visible=false
    for (const station of hardware.stations) station.root.matrixAutoUpdate=false
    let width=0,height=0
    function render(tracks: Track[]){
      const w=element!.clientWidth, h=element!.clientHeight
      if(!w || !h) return
      try {
        if(w!==width || h!==height) {
          width=w; height=h
          lens.fov=360/Math.PI*Math.atan(h/(2*focal(w,h)))
          lens.aspect=w/h
          lens.updateProjectionMatrix()
          hardware.size(w,h,Math.min(2,Math.max(1,window.devicePixelRatio)))
        }
        const ids: number[]=[]
        for (const [i,station] of hardware.stations.entries()) {
          const t=tracks[i]
          const quad=t?.hit?.corners
          const mat=quad && t.n>=3 && t.group>=0 && markerMatrix(quad,w,h)
          const obj=station.root
          obj.visible=!!mat
          if(!mat) continue
          station.setGroup(t.group)
          if(station.topID) station.topID.visible=mat[10]<.41
          obj.matrix.set(...mat as Matrix4Tuple)
          obj.matrixWorldNeedsUpdate=true
          ids.push(i)
        }
        hardware.render(lens)
        element!.dataset.models=ids.join(',')
      } catch { fallback() }
    }
    draw.current=render
    const resize=new ResizeObserver(()=>render(latest.current))
    resize.observe(element)
    element.addEventListener('webglcontextlost',fallback)
    render(latest.current)
    return ()=>{
      resize.disconnect()
      draw.current=null
      element.removeEventListener('webglcontextlost',fallback)
      hardware.dispose()
    }
  },[lost,onRenderer])
  if(lost) return null
  return <canvas aria-hidden="true" className="ar-models" hidden={raw} ref={canvas} />
}
