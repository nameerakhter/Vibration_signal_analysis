import { useEffect, useRef, useState } from 'react'

export const SLOWDOWN = 200

/** Machine time in seconds, SLOWDOWN times slower than real time. Stops off screen. */
export function useMachineClock(playing: boolean, start: number, end: number) {
  const [seconds, setSeconds] = useState(start)
  const [visible, setVisible] = useState(true)
  const figure = useRef<HTMLDivElement>(null)

  useEffect(function trackVisibility() {
    if (!figure.current) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(figure.current)
    return () => observer.disconnect()
  }, [])

  useEffect(
    function runClock() {
      if (!playing || !visible) return
      let previous = performance.now()
      let frame = requestAnimationFrame(function tick(now) {
        const elapsed = Math.max(0, Math.min(now - previous, 100)) / 1000 / SLOWDOWN
        previous = now
        setSeconds((current) => (current + elapsed > end ? start : current + elapsed))
        frame = requestAnimationFrame(tick)
      })
      return () => cancelAnimationFrame(frame)
    },
    [playing, visible, start, end],
  )

  return { seconds: seconds > end ? start : seconds, figure }
}
