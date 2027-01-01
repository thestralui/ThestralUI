import type { EngineProps, PlayState } from '@thestralui/contracts/rendering/transport'
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video'
import { useEffect, useRef, useLayoutEffect, type RefObject } from 'react'

function connect(player: VideoPlayer, latest: RefObject<EngineProps>) {
  const { bind } = latest.current
  let expected: Pick<EngineProps, 'playing' | 'revision'> | undefined
  let mute: Pick<EngineProps, 'muted' | 'revision'> | undefined
  let seed = latest.current.startAt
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
    if (player.status !== 'readyToPlay') return snapshot(ready ? 'buffering' : 'loading')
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
      const command = expected?.playing === isPlaying ? expected : undefined
      expected = undefined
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
      const revision = mute?.muted === muted ? mute.revision : latest.current.revision
      mute = undefined
      latest.current.onMutedChange(muted, revision)
    }),
    player.addListener('timeUpdate', () => {
      if (ready && !ended && player.status === 'readyToPlay')
        snapshot(player.playing ? 'playing' : 'paused')
    }),
    player.addListener('playToEnd', () => {
      ended = true
      expected = undefined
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
  bind({
    seekTo(seconds) {
      seed = 0
      player.currentTime = seconds
    },
  })
  status()
  function dispose() {
    bind(null)
    for (const item of subscriptions) item.remove()
  }
  function apply({ playing, muted, revision }: EngineProps) {
    if (player.muted !== muted) {
      mute = { revision, muted }
      player.muted = muted
    }
    const pending = expected
    if (!pending && player.playing === playing) return
    expected = { revision, playing }
    if (pending?.playing === playing) return
    if (playing) player.play()
    else player.pause()
  }
  return { apply, dispose }
}

export function VideoEngine(props: EngineProps) {
  const allowed = /^(https|file|content|asset):/i.test(props.uri)
  const player = useVideoPlayer(allowed ? props.uri : null)
  const latest = useRef(props)
  const session = useRef<ReturnType<typeof connect> | null>(null)
  useLayoutEffect(() => {
    latest.current = props
  })
  useEffect(() => {
    if (!allowed) return latest.current.onError('unsupported')
    const live = connect(player, latest)
    session.current = live
    return () => {
      session.current = null
      live.dispose()
    }
  }, [player, allowed])
  useEffect(() => {
    session.current?.apply(latest.current)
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
