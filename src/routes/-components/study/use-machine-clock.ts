import { useEffect, useState } from 'react'

import { SLOWDOWN } from './kinematics'

/** Machine time in seconds. It follows the animation on `turning` and stops when `chart` is off screen. */
export function useMachineClock(
  turning: React.RefObject<HTMLElement | null>,
  chart: React.RefObject<HTMLElement | null>,
  running: boolean,
) {
  const [seconds, setSeconds] = useState(0)

  useEffect(
    function followAnimation() {
      if (!chart.current) return
      const animation = turning.current?.getAnimations()[0]
      let frame = 0
      const read = () => setSeconds(Number(animation?.currentTime ?? 0) / 1000 / SLOWDOWN)
      const tick = () => {
        read()
        frame = requestAnimationFrame(tick)
      }
      const observer = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame)
        if (entry.isIntersecting && running) tick()
        else read()
      })
      observer.observe(chart.current)
      return () => {
        observer.disconnect()
        cancelAnimationFrame(frame)
      }
    },
    [turning, chart, running],
  )

  return seconds
}
