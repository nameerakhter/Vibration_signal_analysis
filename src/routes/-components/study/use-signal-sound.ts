import { useEffect, useRef, useState } from 'react'

import { SAMPLING_RATE } from '@/lib/bearing'

/** One gain for every recording, so quiet recordings stay quiet. The largest peak is 3.63 g. */
const GAIN_PER_G = 0.2
const FADE_SECONDS = 0.04

type Status = 'stopped' | 'playing' | 'failed'

export function useSignalSound() {
  const [status, setStatus] = useState<Status>('stopped')
  const audio = useRef<AudioContext | null>(null)

  const close = () => {
    void audio.current?.close()
    audio.current = null
  }

  useEffect(function closeOnUnmount() {
    return close
  }, [])

  const stop = () => {
    close()
    setStatus('stopped')
  }

  const play = async (request: Promise<Float32Array>) => {
    close()
    setStatus('playing')
    const context = new AudioContext()
    audio.current = context
    try {
      const signal = await request
      if (audio.current !== context) return
      const source = createSource(context, signal)
      source.onended = () => {
        if (audio.current === context) stop()
      }
      await context.resume()
    } catch {
      if (audio.current !== context) return
      close()
      setStatus('failed')
    }
  }

  return { status, play, stop }
}

function createSource(context: AudioContext, signal: Float32Array) {
  const buffer = context.createBuffer(1, signal.length, SAMPLING_RATE)
  buffer.getChannelData(0).set(signal)
  const source = context.createBufferSource()
  source.buffer = buffer
  const gain = context.createGain()
  const now = context.currentTime
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(GAIN_PER_G, now + FADE_SECONDS)
  source.connect(gain).connect(context.destination)
  source.start()
  return source
}
