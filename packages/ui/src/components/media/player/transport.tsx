'use client'

import { useState, type ReactNode } from 'react'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isWeb } from '../../../runtime/environment'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { Slider } from '../../forms/slider/slider.parts'
import { clock } from './transport.model'
import type { PlayerProps } from './transport.types'
import { usePlayback } from './use-playback'

type FrameProps = {
  settings: PlayerProps
  video?: (engine: ReactNode, poster: boolean) => ReactNode
}

export function Transport({ settings, video }: FrameProps) {
  const { testID, label, source, disabled, transcript } = settings
  const system = useLook(settings.native)
  const direction = useDirection(settings.direction)
  const systemControls = system && (isWeb || !!video)
  const {
    Engine,
    host,
    playing,
    muted,
    play,
    mute,
    seek,
    retry,
    attempt,
    error,
    interrupted,
    ended,
    snapshot,
  } = usePlayback(settings, video ? 'video' : 'audio', systemControls)
  const { seconds, duration, state } = snapshot
  const [expanded, show] = useState(false)
  const text = useControlTypography('body')
  const labelStyle = useControlTypography('label')
  const digits = numberFormat(
    { minimumIntegerDigits: 2, useGrouping: false },
    settings.locale ?? pageLanguage?.()
  )
  const format = (n: number) => digits.format(n)
  const time = clock(seconds, format)
  const messages = {
    unavailable: useLeafMessage('player.unavailable', 'Player unavailable'),
    network: useLeafMessage('player.network', 'Connection failed'),
    unsupported: useLeafMessage('player.unsupported', 'Unsupported media'),
    interrupted: useLeafMessage('player.interrupted', 'Playback interrupted'),
  }
  const start = useLeafMessage('player.play', 'Play')
  const pause = useLeafMessage('player.pause', 'Pause')
  const replay = useLeafMessage('player.replay', 'Replay')
  const silence = useLeafMessage('player.mute', 'Mute')
  const sound = useLeafMessage('player.unmute', 'Unmute')
  const position = useLeafMessage('player.seek', 'Seek to {time}', { time })
  const script = useLeafMessage('player.transcript', 'Transcript')
  const again = useLeafMessage('kit.retry', 'Try again')
  const empty = useLeafMessage('kit.empty', 'Nothing here')
  const loading = useLeafMessage('kit.loading', 'Loading')
  const buffer = useLeafMessage('player.buffering', 'Buffering')
  const busy = state === 'buffering' || state === 'loading'
  const message = !source
    ? empty
    : error
      ? messages[error]
      : interrupted
        ? messages.interrupted
        : busy
          ? state === 'loading'
            ? loading
            : buffer
          : ''
  const status = useStatus(message)
  const description =
    isWeb && !settings.engine && typeof transcript === 'string' && transcript.trim()
      ? {
          description: transcript,
          descriptionLabel: script,
          language: settings.locale ?? pageLanguage?.(),
        }
      : undefined
  const engine =
    source && !error && Engine ? (
      <Engine key={source + ':' + attempt} {...host} {...description} />
    ) : null
  return (
    <View
      role="group"
      aria-label={label}
      direction={direction}
      style={settings.style}
      testID={testID}
      minWidth={0}
      gap={10}
    >
      <Text {...labelStyle.text}>{label}</Text>
      {video ? video(engine, !engine || (!seconds && !playing)) : engine}
      {!!message && (
        <Text {...text.text} aria-busy={!!source && !error && !interrupted && busy}>
          {message}
        </Text>
      )}
      {error && !disabled && (
        <Button native={system} onPress={() => retry()}>
          {again}
        </Button>
      )}
      {engine && !disabled && !systemControls && (
        <>
          <View paddingHorizontal={12} paddingVertical={6}>
            <Slider
              aria-label={position}
              native={system}
              dir={direction}
              min={0}
              max={duration || 1}
              step={0.1}
              value={[seconds]}
              disabled={!duration}
              onValueChange={([next]) => seek(next)}
            >
              <Slider.Track>
                <Slider.TrackActive />
              </Slider.Track>
              <Slider.Thumb index={0} aria-label={position} aria-valuetext={time} />
            </Slider>
          </View>
          <View flexDirection="row" alignItems="center" gap={8} flexWrap="wrap">
            <Button
              testID={testID && testID + '-play'}
              native={system}
              onPress={() => play(!playing)}
            >
              {playing ? pause : ended ? replay : start}
            </Button>
            <Button
              testID={testID && testID + '-mute'}
              native={system}
              onPress={() => mute(!muted)}
            >
              {muted ? sound : silence}
            </Button>
            <Text {...text.text} direction="ltr">
              {time + ' / ' + (duration === null ? '–:–' : clock(duration, format))}
            </Text>
          </View>
        </>
      )}
      {transcript != null && (
        <>
          <Button
            testID={testID && testID + '-transcript'}
            native={system}
            aria-expanded={expanded}
            onPress={() => show((value) => !value)}
          >
            {script}
          </Button>
          {expanded &&
            (typeof transcript === 'string' || typeof transcript === 'number' ? (
              <Text {...text.text}>{transcript}</Text>
            ) : (
              transcript
            ))}
        </>
      )}
      {status}
    </View>
  )
}
