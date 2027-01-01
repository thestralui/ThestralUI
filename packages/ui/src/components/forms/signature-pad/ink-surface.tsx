import { createElement, useMemo, useRef, useState } from 'react'
import { useDragRevision, useDragSession } from '../../../behaviors/gestures/drag-session'
import { isWeb, useIsomorphicLayoutEffect } from '../../../runtime/environment'
import { useEvent } from '../../../runtime/event'
import { ThestralUIProvider as frames } from '../../../runtime/ports/component-host'
import { inkView } from '../../../runtime/ports/ink'
import { Circle, Path, Svg } from '../../../runtime/ports/vector'
import { View } from '../../../styling/types/native-view'
import {
  maxPoints,
  pathData,
  sample,
  type InkPoint,
  type Stroke,
} from './signature-pad.model'

type Props = {
  strokes: readonly Stroke[]
  system: boolean
  enabled: boolean
  testID?: string
  height: number
  complete(stroke: Stroke): void
  error(reason: 'limit' | 'capture'): void
}
const ink = '#16181c'

function Drawing({ strokes, preview }: { strokes: readonly Stroke[]; preview?: Stroke }) {
  return (
    <Svg viewBox="0 0 1000 500" width="100%" height="100%">
      {(preview ? [...strokes, preview] : strokes).map((stroke, index) =>
        stroke.length === 1 ? (
          <Circle
            key={index}
            cx={stroke[0].x * 1000}
            cy={stroke[0].y * 500}
            r={3}
            fill={ink}
          />
        ) : (
          <Path
            key={index}
            d={pathData(stroke)}
            fill="none"
            stroke={ink}
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )
      )}
    </Svg>
  )
}

export function InkSurface({
  strokes,
  enabled,
  system,
  height,
  complete,
  error,
  testID,
}: Props) {
  const [width, measure] = useState(2 * height)
  const [epoch, reset] = useState(0)
  const revision = useDragRevision(width, enabled, system, strokes, epoch)
  const [preview, paint] = useState<Stroke>()
  const points = useRef<InkPoint[]>([])
  const frame = useRef<number | undefined>(undefined)
  const live = useRef<number | undefined>(undefined)
  useIsomorphicLayoutEffect(() => {
    live.current = revision
    return () => {
      live.current = undefined
    }
  }, [revision])
  const receive = useEvent(
    (token: number, result: Stroke | 'limit' | 'cancel' | 'capture') => {
      if (!enabled || token !== live.current) return
      live.current = undefined
      reset((n) => n + 1)
      if (result === 'cancel') return
      if (typeof result === 'string') error(result)
      else complete(result)
    }
  )
  function add({ x, y }: InkPoint) {
    const next = sample(x / width, (y * 2) / width)
    const last = points.current.at(-1)
    if ((last?.x !== next.x || last.y !== next.y) && points.current.length <= maxPoints)
      points.current.push(next)
  }
  function clear() {
    if (frame.current !== undefined) frames.cancelFrame(frame.current)
    frame.current = undefined
    points.current = []
    paint(undefined)
  }
  const drag = useDragSession({
    axis: 'ink',
    owner: revision,
    disabled: !enabled || !isWeb,
    onStart(point) {
      points.current = []
      add(point)
      paint(points.current.slice())
    },
    onMove(point) {
      add(point)
      frame.current ??= frames.requestFrame(() => {
        frame.current = undefined
        paint(points.current.slice())
      })
    },
    onEnd(point) {
      add(point)
      const stroke = points.current
      clear()
      complete(stroke)
    },
    onCancel: clear,
  })
  const Host = useMemo(() => (!isWeb && enabled ? inkView() : undefined), [enabled])
  return (
    <View
      minHeight={height}
      width="100%"
      justifyContent="center"
      onLayout={({ nativeEvent: { layout } }) => {
        if (layout.width > 0) measure(layout.width)
      }}
    >
      <View
        width="100%"
        aspectRatio={2}
        borderRadius={10}
        overflow="hidden"
        position="relative"
        backgroundColor="#ffffff"
        direction="ltr"
        aria-hidden
        testID={isWeb || !Host ? testID : undefined}
        {...drag.handlers}
      >
        <View
          position="absolute"
          pointerEvents="none"
          left={16}
          right={16}
          bottom="20%"
          height={1}
          backgroundColor="#aeb4bd"
        />
        {(!Host || !system) && (
          <View position="absolute" inset={0} pointerEvents="none">
            <Drawing strokes={strokes} preview={preview} />
          </View>
        )}
        {Host &&
          createElement(Host, {
            configuration: {
              revision,
              enabled,
              previewOnly: !system,
              strokes: system ? strokes : [],
            },
            testID,
            style: { width, height: width / 2 },
            onComplete: ({ nativeEvent }) =>
              receive(nativeEvent.revision, nativeEvent.points),
            onCancel: ({ nativeEvent }) =>
              receive(nativeEvent.revision, nativeEvent.reason),
          })}
        <View
          position="absolute"
          pointerEvents="none"
          inset={0}
          borderWidth={1}
          borderRadius={10}
          borderColor="#737780"
        />
      </View>
    </View>
  )
}
