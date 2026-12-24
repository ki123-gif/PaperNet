import { useEffect, useState } from 'react'

// Expand the whole lesson so that controls, camera messages and answers remain reachable.
export function useFullscreen() {
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    const sync = () => setExpanded(document.fullscreenElement === document.documentElement)
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.fullscreenElement && !document.querySelector('dialog[open]'))
        setExpanded(false)
    }
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  async function toggle() {
    const root = document.documentElement
    if (expanded) {
      if (document.fullscreenElement === root) {
        try {
          await document.exitFullscreen()
        } catch {
          setExpanded(document.fullscreenElement === root)
        }
      } else setExpanded(false)
      return
    }
    if (document.fullscreenEnabled && root.requestFullscreen) {
      try {
        await root.requestFullscreen()
        return
      } catch {
        // Embedded browsers may block fullscreen even after a user gesture.
      }
    }
    setExpanded(true)
  }
  return { expanded, toggle }
}
