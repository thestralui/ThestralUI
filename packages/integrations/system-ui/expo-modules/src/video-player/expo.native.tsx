import type { EngineProps, PlayState } from '@thestralui/contracts/rendering/transport'
import { useVideoPlayer, VideoView } from 'expo-video'
import { useEffect, useRef, useLayoutEffect } from 'react'

export function VideoEngine(props: EngineProps) {
  const allowed = /^(https|file|content|asset):/i.test(props.uri)
  const player = useVideoPlayer(allowed ? props.uri : null)
  const latest = useRef(props)
  const expected = useRef<{ revision: number; playing: boolean } | undefined>(undefined)
  const mute = useRef<{ revision: number; muted: boolean } | undefined>(undefined)
  useLayoutEffect(() => {
    latest.current = props
  })
  useEffect(() => {
    if (!allowed) return props.onError('unsupported')
    let seed = props.startAt
    let ready = false
    let ended = false
    const snapshot = (state: PlayState) => {
      latest.current.onPlayback({
        state,
        seconds: player.currentTime,
        duration: player.duration > 0 ? player.duration : null,
      })
    }
    function status() {
      if (player.status === 'error') return latest.current.onError('unsupported')
      if (player.status !== 'readyToPlay')
        return snapshot(ready ? 'buffering' : 'loading')
      if (seed && player.duration > 0) {
        player.currentTime = Math.min(seed, player.duration)
        seed = 0
      }
      ready = true
      snapshot(player.playing ? 'playing' : 'ready')
    }
    const subscriptions = [
      player.addListener('statusChange', ({ error }) => {
        if (error && /network|connect|timeout/i.test(error.message))
          latest.current.onError('network')
        else status()
      }),
      player.addListener('playingChange', ({ isPlaying }) => {
        if (!isPlaying && (ended || player.status === 'loading')) return
        if (isPlaying) ended = false
        const owner = latest.current
        const command =
          expected.current?.playing === isPlaying ? expected.current : undefined
        expected.current = undefined
        if (!command && isPlaying && !owner.playing && !owner.systemControls) {
          player.pause()
          return
        }
        owner.onIntent({
          playing: isPlaying,
          revision: command?.revision ?? owner.revision,
          cause: command ? 'command' : owner.systemControls ? 'user' : 'interruption',
        })
        snapshot(isPlaying ? 'playing' : 'paused')
      }),
      player.addListener('mutedChange', ({ muted }) => {
        const revision =
          mute.current?.muted === muted ? mute.current.revision : latest.current.revision
        mute.current = undefined
        latest.current.onMutedChange(muted, revision)
      }),
      player.addListener('timeUpdate', () => {
        if (ready && !ended && player.status === 'readyToPlay')
          snapshot(player.playing ? 'playing' : 'paused')
      }),
      player.addListener('playToEnd', () => {
        ended = true
        expected.current = undefined
        snapshot('ended')
        latest.current.onIntent({
          playing: false,
          revision: latest.current.revision,
          cause: 'end',
        })
      }),
    ]
    player.timeUpdateEventInterval = 0.25
    player.staysActiveInBackground = false
    props.bind({
      seekTo(seconds) {
        seed = 0
        player.currentTime = seconds
      },
    })
    status()
    return () => {
      props.bind(null)
      for (const item of subscriptions) item.remove()
    }
  }, [player, allowed])
  useEffect(() => {
    if (!allowed) return
    if (player.muted !== props.muted) {
      mute.current = { revision: props.revision, muted: props.muted }
      player.muted = props.muted
    }
    if (player.playing !== props.playing || expected.current) {
      expected.current = { revision: props.revision, playing: props.playing }
      if (props.playing) player.play()
      else player.pause()
    }
  }, [player, allowed, props.revision])
  return (
    <VideoView
      player={player}
      style={{ width: '100%', height: '100%' }}
      accessibilityLabel={props.label}
      nativeControls={props.systemControls}
      contentFit="contain"
      allowsPictureInPicture={false}
      fullscreenOptions={{ enable: props.systemControls }}
    />
  )
}
