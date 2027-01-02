import { useLayoutEffect, useRef, useState } from 'react'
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
  const track = useRef<TextTrack | null>(null)
  const [hasFrame, setHasFrame] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  // A plain-text transcript is a single, optional whole-clip description. Keep
  // timed captions from the stream intact and never send the text to a URL.
  useLayoutEffect(() => {
    const media = node.current!
    if (!description || typeof VTTCue === 'undefined' || !media.addTextTrack) return
    // An empty <track> can discard manually added cues when Chromium tries to
    // load it on first use. A script-created track belongs to the media node.
    const captions = (track.current ??= media.addTextTrack(
      'captions',
      descriptionLabel,
      language
    ))
    const plain = description
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
    let cue: VTTCue | undefined
    const sync = () => {
      if (cue?.track === captions) captions.removeCue(cue)
      cue = undefined
      if (!Number.isFinite(media.duration) || media.duration <= 0) return
      cue = new VTTCue(0, media.duration, plain)
      captions.addCue(cue)
    }
    sync()
    media.addEventListener('durationchange', sync)
    return () => {
      media.removeEventListener('durationchange', sync)
      if (cue?.track === captions) captions.removeCue(cue)
    }
  }, [description, descriptionLabel, language])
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
    const video = media instanceof HTMLVideoElement ? media : null
    const document = media.ownerDocument
    function fullscreenChange() {
      setFullscreen(document.fullscreenElement === media)
    }
    function controls() {
      if (!video) return
      const tracks = Array.from(video.textTracks).filter(
        (item) => item.kind === 'subtitles' || item.kind === 'captions'
      )
      const captions = tracks.find((item) => item !== track.current) ?? tracks[0]
      const apple = video as HTMLVideoElement & { webkitEnterFullscreen?: () => void }
      latest.current.onVideoControls?.({
        fullscreen:
          document.fullscreenEnabled && video.requestFullscreen
            ? () => {
                void video.requestFullscreen().catch(() => {})
              }
            : apple.webkitEnterFullscreen?.bind(apple),
        captions: captions
          ? (visible) => {
              captions.mode = visible ? 'showing' : 'hidden'
            }
          : undefined,
      })
    }
    video?.textTracks.addEventListener('addtrack', controls)
    video?.textTracks.addEventListener('removetrack', controls)
    document.addEventListener('fullscreenchange', fullscreenChange)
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
        cause: command
          ? 'command'
          : owner.systemControls || media.controls
            ? 'user'
            : 'interruption',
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
      loadedmetadata: () => {
        ready()
        controls()
      },
      loadeddata: () => setHasFrame(true),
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
    // Data saver may withhold the first frame until the user presses play.
    const fallback = video && setTimeout(() => setHasFrame(true), 1500)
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
      if (fallback) clearTimeout(fallback)
      video?.textTracks.removeEventListener('addtrack', controls)
      video?.textTracks.removeEventListener('removetrack', controls)
      document.removeEventListener('fullscreenchange', fullscreenChange)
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
  useLayoutEffect(() => {
    const doc = node.current?.ownerDocument
    if (props.disabled && fullscreen && doc && doc.fullscreenElement === node.current)
      void doc.exitFullscreen().catch(() => {})
  }, [fullscreen, props.disabled])
  const common = {
    ref: (element: HTMLMediaElement | null) => {
      node.current = element
    },
    'aria-label': props.label,
    preload: 'metadata',
    controls:
      !props.disabled &&
      (fullscreen ||
        (props.systemControls && (Surface === 'audio' || hasFrame || props.playing))),
  } as const
  return (
    <Surface
      {...common}
      {...(Surface === 'video'
        ? {
            playsInline: true,
            poster: props.poster,
            disablePictureInPicture: true,
            style: { width: '100%', height: '100%', objectFit: 'contain' as const },
          }
        : {
            hidden: !props.systemControls,
            style: { width: '100%' },
          })}
    />
  )
}

export function BrowserVideo(props: BrowserProps) {
  return <Media kind="video" {...props} />
}
export function BrowserAudio(props: BrowserProps) {
  return <Media kind="audio" {...props} />
}
