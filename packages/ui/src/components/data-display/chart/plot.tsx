import { useRef, useState } from 'react'
import { useDrawnControl } from '../../../behaviors/control-mode/drawnDesign'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { isAndroid, isWeb } from '../../../runtime/environment'
import { captureDrag, pointerBounds } from '../../../runtime/ports/drag'
import * as Vector from '../../../runtime/ports/vector'
import { getStyleTags } from '../../../runtime/ports/wrapStyleTags'
import { useTheme } from '../../../styling/theme/useTheme'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import type { ChartProps } from './chart.model'
import { project, type Series } from './projection.model'

const focus = `[data-chart-plot]:focus-visible { outline: 2px solid Highlight; outline-offset: 3px }
@media (forced-colors: active) {
  [data-chart-plot] [stroke]:not([stroke=none]) { stroke: CanvasText }
  [data-chart-plot] [fill]:not([fill=none]) { fill: CanvasText }
}`

type PlotProps = ChartProps & {
  model: Series
  height: number
  index: number
  inspect: (index: number) => void
  total: number
  start: number
}

export function Plot(props: PlotProps) {
  if (!useDrawnControl('Chart', 'Plot')) return null
  return <Drawing {...props} />
}

function Drawing({
  model,
  index,
  inspect,
  direction,
  height,
  mark,
  color,
  label,
  yAxisPosition,
  testID,
  total,
  start,
}: PlotProps) {
  const { points, ticks } = model
  const [width, setWidth] = useState(300)
  const origin = useRef(0)
  const type = useControlTypography('caption')
  const theme = useTheme()
  const ink = color ?? theme.accent?.val ?? theme.color?.val ?? '#777777'
  const foreground = theme.color?.val ?? '#777777'
  const rtl = direction === 'rtl'
  const { x, y, bar, slot, vertices, baseline, nearest } = project(
    model,
    width,
    height,
    rtl
  )
  const point = points[index]!
  const spoken = useLeafMessage('chart.dataPoint', '{label} · {value}', {
    label: point.label,
    value: point.valueLabel,
  })
  const stride = Math.max(
    1,
    Math.ceil(
      points.reduce(
        (w, p) => Math.max(w, p.label.length * type.token.size * 0.7 + 10),
        1
      ) / slot
    )
  )
  const inspectAt = (offset: number) => inspect(start + nearest(offset))
  const step = rtl ? -1 : 1
  const current = start + index
  return (
    <View gap={8}>
      {isWeb && getStyleTags([['', '', 'chart-focus', undefined, [focus]]])}
      <View
        flexDirection={yAxisPosition === 'trailing' ? 'row-reverse' : 'row'}
        gap={8}
        direction={direction}
        alignItems="flex-start"
      >
        <View
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          maxWidth="35%"
          height={height}
          justifyContent="space-between"
          alignItems={yAxisPosition === 'trailing' ? 'flex-start' : 'flex-end'}
        >
          {[...ticks].reverse().map((tick, i) => (
            <Text color="color" key={i} {...type.text}>
              {tick.label}
            </Text>
          ))}
        </View>
        <View
          flex={1}
          minWidth={0}
          direction="ltr"
          accessible
          testID={testID}
          aria-label={label}
          tabIndex={0}
          onLayout={({ nativeEvent }) => {
            if (nativeEvent.layout.width > 0) setWidth(nativeEvent.layout.width)
          }}
          {...(isWeb
            ? {
                'data-chart-plot': '',
                role: 'figure' as const,
                touchAction: 'pan-y' as const,
                onKeyDown(event) {
                  const next = {
                    ArrowLeft: current - step,
                    ArrowRight: current + step,
                    Home: 0,
                    End: total - 1,
                  }[event.key]
                  if (typeof next !== 'number') return
                  event.preventDefault()
                  inspect(next)
                },
                onPointerDown(event) {
                  if (event.button !== 0 || event.isPrimary === false) return
                  captureDrag(event.currentTarget, event.pointerId, true)
                  inspectAt(event.clientX - pointerBounds(event.currentTarget).left)
                },
                onPointerMove(event) {
                  if (event.buttons & 1)
                    inspectAt(event.clientX - pointerBounds(event.currentTarget).left)
                },
              }
            : {
                ...(isAndroid
                  ? { role: 'slider' as const }
                  : { accessibilityRole: 'adjustable' as const }),
                accessibilityValue: {
                  min: 1,
                  max: total,
                  now: current + 1,
                  text: spoken,
                },
                accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
                onAccessibilityAction({ nativeEvent }) {
                  if (nativeEvent.actionName === 'increment') inspect(current + 1)
                  if (nativeEvent.actionName === 'decrement') inspect(current - 1)
                },
                onStartShouldSetResponder: () => true,
                onResponderGrant({ nativeEvent }) {
                  origin.current = nativeEvent.pageX - nativeEvent.locationX
                  inspectAt(nativeEvent.locationX)
                },
                onResponderMove({ nativeEvent }) {
                  if (nativeEvent.touches.length === 1)
                    inspectAt(nativeEvent.pageX - origin.current)
                },
              })}
        >
          <View
            pointerEvents="none"
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Vector.Svg
              width="100%"
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              aria-hidden
            >
              {ticks.map((tick, i) => (
                <Vector.Line
                  key={i}
                  x1={0}
                  x2={width}
                  y1={y(tick.value)}
                  y2={y(tick.value)}
                  stroke={foreground}
                  opacity={0.18}
                />
              ))}
              <Vector.Line
                x1={0}
                x2={width}
                y1={baseline}
                y2={baseline}
                stroke={foreground}
                opacity={0.5}
              />
              {mark === 'bar' &&
                points.length > 1 &&
                points.map((p, i) => (
                  <Vector.Rect
                    key={i}
                    x={x(i) - bar / 2}
                    y={Math.min(y(p.value), baseline)}
                    width={bar}
                    height={Math.abs(y(p.value) - baseline)}
                    fill={ink}
                    rx={2}
                  />
                ))}
              {mark === 'area' && points.length > 1 && (
                <Vector.Polygon
                  points={`${x(0)},${baseline} ${vertices} ${x(points.length - 1)},${baseline}`}
                  fill={ink}
                  opacity={0.22}
                />
              )}
              {(mark === 'area' || mark === 'line') && points.length > 1 && (
                <Vector.Polyline
                  points={vertices}
                  stroke={ink}
                  strokeWidth={2.5}
                  fill="none"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              )}
              {(mark === 'point' || points.length === 1) &&
                points.map((p, i) => (
                  <Vector.Circle key={i} cx={x(i)} cy={y(p.value)} r={3.5} fill={ink} />
                ))}
              <Vector.Line
                x1={x(index)}
                x2={x(index)}
                y1={0}
                y2={height}
                stroke={foreground}
                strokeDasharray="3 4"
              />
              <Vector.Circle
                cx={x(index)}
                cy={y(point.value)}
                r={4}
                stroke={foreground}
                strokeWidth={1.5}
                fill={ink}
              />
            </Vector.Svg>
            <View
              height={type.token.lineHeight + 4}
              position="relative"
              overflow="hidden"
            >
              {points.map((p, i) => {
                if (i % stride || p.label.length * type.token.size * 0.7 > width)
                  return null
                const span = Math.min(width, slot * stride)
                return (
                  <Text
                    key={i}
                    {...type.text}
                    color="color"
                    position="absolute"
                    width={span}
                    textAlign="center"
                    left={Math.max(0, Math.min(width - span, x(i) - span / 2))}
                    numberOfLines={1}
                  >
                    {p.label}
                  </Text>
                )
              })}
            </View>
          </View>
        </View>
      </View>
      <Text
        {...type.text}
        color="color"
        role={isWeb ? 'status' : undefined}
        aria-hidden={!isWeb}
        testID={testID && testID + '-value'}
      >
        {spoken}
      </Text>
    </View>
  )
}
