import type { EngineProps } from '@thestralui/contracts/rendering/transport'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { useEffect, useRef } from 'react'

export function AudioEngine(props: EngineProps) {
  const allowed = /^(https|file|content|asset):/i.test(props.uri)
  const player = useAudioPlayer(allowed ? props.uri : null, { updateInterval: 250 })
  const status = useAudioPlayerStatus(player)
  const seed = useRef(props.startAt)
  const playing = useRef(false)
  const expected = useRef<{ revision: number; playing: boolean } | undefined>(undefined)

  useEffect(() => {
    if (!allowed) return props.onError('unsupported')
    props.bind({
      seekTo: (time) => {
        seed.current = 0
        player.seekTo(time).catch(() => props.onError('interrupted'))
      },
    })
    return () => props.bind(null)
  }, [player, allowed, props.bind, props.onError])

  useEffect(() => {
    if (status.error) return props.onError('network')
    if (status.isLoaded && seed.current && status.duration > 0) {
      const time = Math.min(seed.current, status.duration)
      seed.current = 0
      player.seekTo(time).catch(() => props.onError('interrupted'))
    }
    if (status.playing && !props.playing) {
      player.pause()
      return
    }
    const ended = status.didJustFinish
    props.onPlayback({
      duration: status.duration > 0 ? status.duration : null,
      seconds: status.currentTime,
      state: ended
        ? 'ended'
        : !status.isLoaded
          ? 'loading'
          : status.isBuffering
            ? 'buffering'
            : status.playing
              ? 'playing'
              : 'paused',
    })
    if (ended || status.mediaServicesDidReset) {
      playing.current = false
      expected.current = undefined
      props.onIntent({
        revision: props.revision,
        playing: false,
        cause: ended ? 'end' : 'interruption',
      })
    } else if (
      !status.isBuffering &&
      status.isLoaded &&
      playing.current !== status.playing
    ) {
      playing.current = status.playing
      const command =
        expected.current?.playing === status.playing ? expected.current : undefined
      expected.current = undefined
      props.onIntent({
        revision: command?.revision ?? props.revision,
        playing: status.playing,
        cause: command || status.playing ? 'command' : 'interruption',
      })
    }
  }, [status, player])

  useEffect(() => {
    if (!allowed) return
    player.muted = props.muted
    if (props.playing !== player.playing || expected.current) {
      expected.current = { revision: props.revision, playing: props.playing }
      if (props.playing) player.play()
      else player.pause()
    }
  }, [player, allowed, props.revision])
  return null
}
