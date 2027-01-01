import { useLayoutEffect, useRef } from 'react'
import type { EngineProps, PlayState } from '@thestralui/contracts/rendering/transport'

function allowed(uri: string, document: Document) {
  try {
    const url = new URL(uri, document.baseURI)
    return (
      url.protocol === 'https:' ||
      (url.protocol === 'blob:' && url.origin === document.location.origin)
    )
  } catch {
    return false
  }
}

type BrowserProps = EngineProps & {
  description?: string
  descriptionLabel?: string
  language?: string
}

function Media({
  kind: Surface,
  description,
  descriptionLabel,
  language,
  ...props
}: BrowserProps & { kind: 'audio' | 'video' }) {
  const node = useRef<HTMLMediaElement | null>(null)
  const track = useRef<HTMLTrackElement>(null)
  // A plain-text transcript is a single, optional whole-clip description. Keep
  // timed captions from the stream intact and never send the text to a URL.
  useLayoutEffect(() => {
    const media = node.current!
    const captions = track.current?.track
    if (!description || !captions || typeof VTTCue === 'undefined') return
    const plain = description
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
    let cue: VTTCue | undefined
    const sync = () => {
      if (cue) captions.removeCue(cue)
      cue = undefined
      if (!Number.isFinite(media.duration) || media.duration <= 0) return
      cue = new VTTCue(0, media.duration, plain)
      captions.addCue(cue)
    }
    sync()
    media.addEventListener('durationchange', sync)
    return () => {
      media.removeEventListener('durationchange', sync)
      if (cue) captions.removeCue(cue)
    }
  }, [description])
  const latest = useRef(props)
  const commands = useRef<((next: EngineProps) => void) | null>(null)
  useLayoutEffect(() => {
    latest.current = props
  })
  useLayoutEffect(() => {
    const media = node.current!
    const { bind, startAt } = latest.current
    if (!allowed(props.uri, media.ownerDocument)) {
      latest.current.onError('unsupported')
      return
    }
    let active = true
    let started = false
    let pending: { revision: number; playing: boolean } | undefined
    let mute: { revision: number; value: boolean } | undefined
    let seeking: number | undefined = startAt || undefined
    const snapshot = (state: PlayState) => {
      latest.current.onPlayback({
        state,
        seconds: media.currentTime,
        duration: Number.isFinite(media.duration) ? media.duration : null,
      })
    }
    function seek(seconds: number) {
      if (!Number.isFinite(media.duration)) {
        seeking = seconds
        return
      }
      seeking = undefined
      media.currentTime = Math.min(media.duration, Math.max(0, seconds))
    }
    function ready() {
      if (seeking !== undefined) seek(seeking)
      snapshot(media.paused ? 'ready' : 'playing')
    }
    function state(playing: boolean) {
      if (media.ended || media.paused === playing) return
      const command = pending?.playing === playing ? pending : undefined
      pending = undefined
      const owner = latest.current
      owner.onIntent({
        revision: command?.revision ?? owner.revision,
        playing,
        cause: command ? 'command' : owner.systemControls ? 'user' : 'interruption',
      })
      snapshot(playing ? 'playing' : 'paused')
    }
    function volume() {
      const revision =
        mute?.value === media.muted ? mute.revision : latest.current.revision
      mute = undefined
      latest.current.onMutedChange(media.muted, revision)
    }
    const events: Partial<Record<keyof HTMLMediaElementEventMap, () => void>> = {
      loadedmetadata: ready,
      durationchange: ready,
      canplay: ready,
      play: () => state(true),
      pause: () => state(false),
      playing: () => snapshot('playing'),
      timeupdate: () =>
        snapshot(media.ended ? 'ended' : media.paused ? 'paused' : 'playing'),
      seeking: () => snapshot('buffering'),
      seeked: () => snapshot(media.paused ? 'paused' : 'playing'),
      waiting: () => snapshot('buffering'),
      volumechange: volume,
      ended: () => {
        snapshot('ended')
        latest.current.onIntent({
          revision: latest.current.revision,
          playing: false,
          cause: 'end',
        })
      },
      error: () =>
        latest.current.onError(media.error?.code === 2 ? 'network' : 'unsupported'),
    }
    for (const [name, listener] of Object.entries(events))
      media.addEventListener(name, listener)
    bind({ seekTo: seek })
    media.src = props.uri
    commands.current = (next) => {
      if (media.muted !== next.muted) {
        mute = { revision: next.revision, value: next.muted }
        media.muted = next.muted
      }
      if (pending?.playing === next.playing) {
        pending.revision = next.revision
        return
      }
      if (started && media.paused !== next.playing && !pending) return
      started = true
      const command = { revision: next.revision, playing: next.playing }
      if (!next.playing) {
        pending = media.paused ? undefined : command
        if (!media.paused) media.pause()
        return
      }
      pending = command
      const denied = () => {
        if (!active || command !== pending) return
        pending = undefined
        latest.current.onIntent({
          revision: command.revision,
          playing: false,
          cause: 'interruption',
        })
        latest.current.onError('interrupted')
      }
      try {
        media.play().catch(denied)
      } catch {
        denied()
      }
    }
    return () => {
      active = false
      commands.current = null
      bind(null)
      for (const [name, listener] of Object.entries(events))
        media.removeEventListener(name, listener)
      media.pause()
      media.removeAttribute('src')
      media.load()
    }
  }, [props.uri])
  useLayoutEffect(() => {
    commands.current?.(latest.current)
  }, [props.uri, props.revision])
  const common = {
    ref: (element: HTMLMediaElement | null) => {
      node.current = element
    },
    'aria-label': props.label,
    preload: 'metadata',
    controls: props.systemControls,
  } as const
  return (
    <Surface
      {...common}
      {...(Surface === 'video'
        ? {
            playsInline: true,
            disablePictureInPicture: true,
            style: { width: '100%', height: '100%', objectFit: 'contain' as const },
          }
        : {
            hidden: !props.systemControls,
            style: { width: '100%' },
          })}
    >
      {description && (
        <track ref={track} kind="captions" label={descriptionLabel} srcLang={language} />
      )}
    </Surface>
  )
}

export function BrowserVideo(props: BrowserProps) {
  return <Media kind="video" {...props} />
}
export function BrowserAudio(props: BrowserProps) {
  return <Media kind="audio" {...props} />
}
