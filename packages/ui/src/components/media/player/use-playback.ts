import {
  useImperativeHandle,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { useControllableState } from '../../../hooks/use-controllable-state'
import { useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { transport } from '../../../runtime/ports/transport'
import { seconds } from './transport.model'
import type {
  EngineProps,
  Playback,
  PlayerError,
  PlayerHandle,
  PlayerProps,
} from './transport.types'

const visibleOnServer = () => true
function instance(startAt: number) {
  return {
    handle: null as PlayerHandle | null,
    snapshot: { state: 'loading', seconds: startAt, duration: null } as Playback,
    pending: undefined as number | undefined,
    ended: false,
    interrupted: false,
    lastReport: -Infinity,
    error: undefined as PlayerError | undefined,
  }
}

export function usePlayback(
  props: PlayerProps,
  kind: 'audio' | 'video',
  systemControls: boolean
) {
  const { source, disabled, engine: Engine = transport[kind] } = props
  const visible = useSyncExternalStore(
    transport.subscribeVisibility,
    transport.isVisible,
    visibleOnServer
  )
  const enabled = !!source && !!Engine && !disabled && visible
  const [desired, setPlaying] = useControllableState({
    prop: props.playing,
    defaultProp: props.defaultPlaying ?? false,
    notifyOnEdit: true,
    onChange: props.onPlayingChange,
  })
  const [muted, setMuted] = useControllableState({
    prop: props.muted,
    defaultProp: props.defaultMuted ?? false,
    preventUpdate: !enabled,
    notifyOnEdit: true,
    onChange: props.onMutedChange,
  })
  const [attempt, retry] = useReducer((n) => n + 1, 0)
  const seed = useMemo(() => seconds(props.startAt ?? 0), [source])
  const media = useMemo(() => instance(seed), [source, attempt, Engine])
  const [, refresh] = useReducer((n) => n + 1, 0)
  const [latched, latch] = useState(false)
  const previous = useRef(desired)
  const stopped = useRef(false)
  const playing = enabled && desired && !latched && !media.error
  // Rejecting an edit still issues a new command to restore the host controls.
  const [edit, reconcile] = useReducer((n) => n + 1, 0)
  const [command, issue] = useState({ media, playing, muted, edit, revision: 1 })
  if (
    command.media !== media ||
    playing !== command.playing ||
    muted !== command.muted ||
    edit !== command.edit
  ) {
    issue({ media, playing, muted, edit, revision: command.revision + 1 })
  }
  const { revision } = command
  const live = useRef(true)
  useIsomorphicLayoutEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])
  const current = useEvent((owner: typeof media) => live.current && owner === media)
  const stop = useEvent(() => {
    if (stopped.current) return
    stopped.current = true
    latch(true)
    if (desired) setPlaying(false)
  })
  useIsomorphicLayoutEffect(() => {
    if (!enabled) stop()
    else if (!previous.current && desired) {
      stopped.current = false
      latch(false)
    }
    previous.current = desired
  }, [desired, enabled, stop])

  const report = useEvent((time: number, duration: number | null, force = false) => {
    const now = Date.now()
    if (force || now - media.lastReport >= 250) {
      media.lastReport = now
      props.onProgress?.(time, duration)
    }
  })
  const seek = useEvent((value: number) => {
    if (!enabled || media.error || !Number.isFinite(value)) return
    const duration = media.snapshot.duration
    const time = seconds(value, duration)
    if (duration === null || !media.handle) {
      media.pending = time
      return
    }
    media.pending = undefined
    media.handle.seekTo(time)
    media.snapshot = { ...media.snapshot, seconds: time }
    report(time, duration, true)
    refresh()
  })
  useImperativeHandle(props.ref, () => ({ seekTo: seek }), [seek])
  useIsomorphicLayoutEffect(() => {
    if (playing) media.interrupted = false
    if (playing && media.ended) {
      media.ended = false
      seek(0)
    }
  }, [media, playing, seek])
  const play = useEvent((next: boolean) => {
    if (!enabled || next === playing) return
    if (next) {
      stopped.current = false
      latch(false)
    }
    if (next !== desired) setPlaying(next)
    reconcile()
  })
  const mute = useEvent((next: boolean) => {
    if (!enabled || next === muted) return
    setMuted(next)
    reconcile()
  })
  const fail = useEvent((error: PlayerError) => {
    if (!live.current || media.error === error) return
    stop()
    // A denied autoplay must leave the mounted surface available for a user gesture.
    if (error === 'interrupted') media.interrupted = true
    else media.error = error
    props.onError?.(error)
    refresh()
  })
  useIsomorphicLayoutEffect(() => {
    if (source && !Engine) fail('unavailable')
  }, [media, fail])
  const accept = useEvent((snapshot: Playback) => {
    if (media.error) return
    const duration =
      snapshot.duration !== null &&
      Number.isFinite(snapshot.duration) &&
      snapshot.duration >= 0
        ? snapshot.duration
        : null
    const time = seconds(snapshot.seconds, duration)
    const end = snapshot.state === 'ended' && media.snapshot.state !== 'ended'
    media.snapshot = { state: snapshot.state, seconds: time, duration }
    if (media.pending !== undefined && media.handle && duration !== null)
      seek(media.pending)
    else report(time, duration, end)
    refresh()
  })
  const intent = useEvent((event: Parameters<EngineProps['onIntent']>[0]) => {
    if (event.revision !== revision || event.cause === 'command') return
    if (event.cause === 'interruption') {
      media.interrupted = true
      stop()
    } else if (event.cause === 'end') {
      if (media.ended) return
      media.ended = true
      stop()
      props.onEnded?.()
      refresh()
    } else play(event.playing)
  })
  const volume = useEvent((next: boolean, version: number) => {
    if (version === revision) mute(next)
  })
  const events = useMemo(
    () => ({
      bind(handle: PlayerHandle | null) {
        media.handle = handle
        if (current(media) && handle && media.pending !== undefined) seek(media.pending)
      },
      onPlayback: (snapshot: Playback) => {
        if (current(media)) accept(snapshot)
      },
      onIntent: (event: Parameters<EngineProps['onIntent']>[0]) => {
        if (current(media)) intent(event)
      },
      onMutedChange: (next: boolean, version: number) => {
        if (current(media)) volume(next, version)
      },
      onError: (error: PlayerError) => {
        if (current(media)) fail(error)
      },
    }),
    [media, current, accept, fail, intent, volume, seek]
  )
  const host: EngineProps = {
    ...events,
    revision,
    uri: source ?? '',
    label: props.label,
    playing,
    muted,
    startAt: seed,
    systemControls: systemControls && !disabled,
  }
  return {
    Engine,
    host,
    playing,
    muted,
    play,
    mute,
    seek,
    retry,
    attempt,
    error: media.error,
    interrupted: media.interrupted && !playing,
    ended: media.ended,
    snapshot: media.snapshot,
  }
}
