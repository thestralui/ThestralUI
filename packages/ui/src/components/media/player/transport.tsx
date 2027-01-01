'use client'

import { useState, type ReactNode } from 'react'
import { useStatus } from '../../../behaviors/accessibility/use-status'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { isAndroid, isIos, isWeb } from '../../../runtime/environment'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { Slider } from '../../forms/slider/slider.skin'
import { PlayerButton } from './player-button'
import { clock } from './transport.model'
import type { PlayerProps } from './transport.types'
import { usePlayback } from './use-playback'

type FrameProps = {
  settings: PlayerProps & { poster?: string }
  video?: (
    engine: ReactNode,
    poster: boolean,
    waiting: boolean,
    caption?: string
  ) => ReactNode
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
    videoControls,
  } = usePlayback(settings, video ? 'video' : 'audio', systemControls)
  const { seconds, duration, state } = snapshot
  // UIKit draws individual tick marks for 100 or fewer steps. Even short
  // clips need a continuous scrubber, with finer precision on that track.
  const step = system && isIos ? Math.min(0.1, (duration || 1) / 200) : 0.1
  const [expanded, show] = useState(false)
  const text = useControlTypography('body')
  const timer = useControlTypography('footnote')
  const [captionsFor, setCaptions] = useState<typeof host.bind>()
  const captions = host.bind === captionsFor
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
  const fullscreen = useLeafMessage('player.fullscreen', 'Full screen')
  const subtitle = useLeafMessage('player.captions', 'Captions')
  const busy =
    (state === 'buffering' || state === 'loading') && !ended && (!video || playing)
  const plain =
    typeof transcript === 'string' && transcript.trim() ? transcript : undefined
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
    isWeb && !settings.engine && plain
      ? {
          description: plain,
          descriptionLabel: script,
          language: settings.locale ?? pageLanguage?.(),
        }
      : undefined
  const engine =
    source && !error && Engine ? (
      <Engine
        key={source + ':' + attempt}
        {...host}
        {...description}
        poster={video && host.systemControls ? settings.poster : undefined}
      />
    ) : null
  return (
    <View
      role="group"
      aria-label={label}
      direction={direction}
      style={settings.style}
      testID={testID}
      minWidth={0}
      gap={6}
    >
      <Text color="color" {...labelStyle.text}>
        {label}
      </Text>
      {video
        ? video(
            engine,
            !engine ||
              (!seconds &&
                !playing &&
                (!host.systemControls || (!isWeb && state === 'loading'))),
            !!engine && busy,
            captions && !videoControls.captions ? plain : undefined
          )
        : engine}
      {!!message && !(video && busy && engine) && (
        <Text
          color="color"
          {...text.text}
          aria-busy={!!source && !error && !interrupted && busy}
        >
          {message}
        </Text>
      )}
      {error && !disabled && (
        <Button native={system} onPress={() => retry()}>
          {again}
        </Button>
      )}
      {engine && !disabled && !systemControls && (
        <View flexDirection="row" alignItems="center" gap={2} flexWrap="wrap">
          <PlayerButton
            system={system}
            name={playing ? 'pause' : ended ? 'replay' : 'play'}
            label={playing ? pause : ended ? replay : start}
            testID={testID && testID + '-play'}
            onPress={() => play(!playing)}
          />
          <View
            flexGrow={1}
            flexBasis={video && isAndroid ? 56 : 76}
            paddingHorizontal={11}
            paddingVertical={8}
          >
            <Slider
              aria-label={position}
              native={system}
              dir={direction}
              min={0}
              max={duration || 1}
              step={step}
              value={[seconds]}
              disabled={!duration}
              onValueChange={([next]) => seek(next)}
            >
              <Slider.Track backgroundColor={system ? undefined : 'color/28'}>
                <Slider.TrackActive />
              </Slider.Track>
              <Slider.Thumb
                borderRadius={100}
                index={0}
                aria-label={position}
                aria-valuetext={time}
              />
            </Slider>
          </View>
          <Text color="color" {...timer.text} direction="ltr" paddingHorizontal={4}>
            {time + ' / ' + (duration === null ? '–:–' : clock(duration, format))}
          </Text>
          <View flexDirection="row" alignItems="center" flexShrink={0}>
            <PlayerButton
              system={system}
              name={muted ? 'silent' : 'loud'}
              label={muted ? sound : silence}
              testID={testID && testID + '-mute'}
              onPress={() => mute(!muted)}
            />
            {video && !!(videoControls.captions || plain) && (
              <PlayerButton
                system={system}
                name="captions"
                active={captions}
                label={subtitle}
                onPress={() => {
                  videoControls.captions?.(!captions)
                  setCaptions(() => (captions ? undefined : host.bind))
                }}
              />
            )}
            {video && videoControls.fullscreen && (
              <PlayerButton
                system={system}
                name="fullscreen"
                label={fullscreen}
                onPress={videoControls.fullscreen}
              />
            )}
          </View>
        </View>
      )}
      {transcript != null && (
        <>
          <Button
            testID={testID && testID + '-transcript'}
            native={system}
            alignSelf="flex-start"
            variant="quiet"
            aria-expanded={expanded}
            onPress={() => show((value) => !value)}
          >
            {script}
          </Button>
          {expanded &&
            (typeof transcript === 'string' || typeof transcript === 'number' ? (
              <Text color="color" {...text.text}>
                {transcript}
              </Text>
            ) : (
              transcript
            ))}
        </>
      )}
      {status}
    </View>
  )
}
