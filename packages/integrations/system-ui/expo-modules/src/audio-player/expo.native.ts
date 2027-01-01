import type { EngineProps } from '@thestralui/contracts/rendering/transport'
import type { AudioPlayer } from 'expo-audio'
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'

type Command = Pick<EngineProps, 'playing' | 'revision'>

function applyCommand(
  player: AudioPlayer,
  next: EngineProps,
  expected: RefObject<Command | undefined>
) {
  if (player.muted !== next.muted) player.muted = next.muted
  const pending = expected.current
  if (!pending && player.playing === next.playing) return
  expected.current = { revision: next.revision, playing: next.playing }
  if (pending?.playing === next.playing) return
  if (next.playing) player.play()
  else player.pause()
}

export function AudioEngine(props: EngineProps) {
  // Expo resolves the native module as soon as the peer is evaluated.
  const { useAudioPlayer, useAudioPlayerStatus } =
    require('expo-audio') as typeof import('expo-audio')
  const allowed = /^(https|file|content|asset):/i.test(props.uri)
  const player = useAudioPlayer(allowed ? props.uri : null, { updateInterval: 250 })
  const status = useAudioPlayerStatus(player)
  const seed = useRef(props.startAt)
  const playing = useRef(false)
  const expected = useRef<Command | undefined>(undefined)
  const latest = useRef(props)
  useLayoutEffect(() => {
    latest.current = props
  })
  const { bind, onError } = props

  useEffect(() => {
    if (!allowed) return onError('unsupported')
    bind({
      seekTo: (time) => {
        seed.current = 0
        player.seekTo(time).catch(() => onError('interrupted'))
      },
    })
    return () => bind(null)
  }, [player, allowed, bind, onError])

  useEffect(() => {
    const owner = latest.current
    if (status.error) return owner.onError('network')
    if (status.isLoaded && seed.current && status.duration > 0) {
      const time = Math.min(seed.current, status.duration)
      seed.current = 0
      player.seekTo(time).catch(() => owner.onError('interrupted'))
    }
    if (status.playing && !owner.playing) {
      player.pause()
      return
    }
    const ended = status.didJustFinish
    owner.onPlayback({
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
      owner.onIntent({
        revision: owner.revision,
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
      owner.onIntent({
        revision: command?.revision ?? owner.revision,
        playing: status.playing,
        cause: command || status.playing ? 'command' : 'interruption',
      })
    }
  }, [status, player])

  useEffect(() => {
    if (!allowed) return
    applyCommand(player, latest.current, expected)
  }, [player, allowed, props.revision])
  return null
}
