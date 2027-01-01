import {
  useImperativeHandle,
  useInsertionEffect,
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
type Session = {
  source: PlayerProps['source']
  Engine: PlayerProps['engine']
  attempt: number
  startAt: number
}

function initial(media: Session) {
  return {
    media,
    snapshot: { state: 'loading', seconds: media.startAt, duration: null } as Playback,
    ended: false,
    interrupted: false,
    error: undefined as PlayerError | undefined,
    videoControls: {} as Parameters<NonNullable<EngineProps['onVideoControls']>>[0],
  }
}

function controls(media: Session) {
  return {
    view: initial(media),
    handle: null as PlayerHandle | null,
    pending: undefined as number | undefined,
    lastReport: -Infinity,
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
  const [view, setView] = useState(() =>
    initial({ source, Engine, attempt, startAt: seconds(props.startAt ?? 0) })
  )
  const { media } = view
  if (media.source !== source || media.Engine !== Engine || media.attempt !== attempt) {
    const startAt = media.source === source ? media.startAt : seconds(props.startAt ?? 0)
    setView(initial({ source, Engine, attempt, startAt }))
  }
  // A host may bind and emit several events before React renders the next snapshot.
  const active = useRef(controls(media))
  useInsertionEffect(() => {
    active.current = controls(media)
  }, [media])
  const update = useEvent((patch: Partial<Omit<typeof view, 'media'>>) => {
    const next = { ...active.current.view, ...patch }
    active.current.view = next
    setView(next)
  })
  const [latched, latch] = useState(false)
  const previous = useRef(desired)
  const stopped = useRef(false)
  const playing = enabled && desired && !latched && !view.error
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
    if (force || now - active.current.lastReport >= 250) {
      active.current.lastReport = now
      props.onProgress?.(time, duration)
    }
  })
  const seek = useEvent((value: number) => {
    const { view, handle } = active.current
    if (!enabled || view.error || !Number.isFinite(value)) return
    const duration = view.snapshot.duration
    const time = seconds(value, duration)
    if (duration === null || !handle) {
      active.current.pending = time
      return
    }
    active.current.pending = undefined
    update({ snapshot: { ...view.snapshot, seconds: time } })
    handle.seekTo(time)
    report(time, duration, true)
  })
  useImperativeHandle(props.ref, () => ({ seekTo: seek }), [seek])
  useIsomorphicLayoutEffect(() => {
    const { interrupted, ended } = active.current.view
    if (!playing || !(interrupted || ended)) return
    update({ interrupted: false, ended: false })
    if (ended) seek(0)
  }, [media, playing, seek, update])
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
    if (!live.current || active.current.view.error === error) return
    stop()
    // A denied autoplay must leave the mounted surface available for a user gesture.
    update(error === 'interrupted' ? { interrupted: true } : { error })
    props.onError?.(error)
  })
  useIsomorphicLayoutEffect(() => {
    if (source && !Engine) fail('unavailable')
  }, [media, source, Engine, fail])
  const accept = useEvent((snapshot: Playback) => {
    const { view, pending, handle } = active.current
    if (view.error) return
    const duration =
      snapshot.duration !== null &&
      Number.isFinite(snapshot.duration) &&
      snapshot.duration >= 0
        ? snapshot.duration
        : null
    const time = seconds(snapshot.seconds, duration)
    const end = snapshot.state === 'ended' && view.snapshot.state !== 'ended'
    update({ snapshot: { state: snapshot.state, seconds: time, duration } })
    if (pending !== undefined && handle && duration !== null) seek(pending)
    else report(time, duration, end)
  })
  const intent = useEvent((event: Parameters<EngineProps['onIntent']>[0]) => {
    if (event.revision !== revision || event.cause === 'command') return
    if (!enabled && event.playing) {
      // A host can still send Play during the transition out of fullscreen.
      reconcile()
      return
    }
    if (event.cause === 'interruption') {
      update({ interrupted: true })
      stop()
    } else if (event.cause === 'end') {
      if (active.current.view.ended) return
      update({ ended: true })
      stop()
      props.onEnded?.()
    } else play(event.playing)
  })
  const volume = useEvent((next: boolean, version: number) => {
    if (version !== revision || next === muted) return
    if (enabled) mute(next)
    else reconcile()
  })
  const events = useMemo(
    () => ({
      bind(handle: PlayerHandle | null) {
        if (!current(media)) return
        active.current.handle = handle
        if (handle && active.current.pending !== undefined) seek(active.current.pending)
      },
      onPlayback: (snapshot: Playback) => {
        if (current(media)) accept(snapshot)
      },
      onVideoControls: (videoControls: typeof view.videoControls) => {
        if (current(media)) update({ videoControls })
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
    [media, current, accept, fail, intent, volume, seek, update]
  )
  const host: EngineProps = {
    ...events,
    revision,
    uri: source ?? '',
    label: props.label,
    playing,
    muted,
    startAt: media.startAt,
    systemControls: systemControls && enabled,
    disabled: !enabled,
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
    error: view.error,
    interrupted: view.interrupted && !playing,
    ended: view.ended,
    videoControls: view.videoControls,
    snapshot: view.snapshot,
  }
}
