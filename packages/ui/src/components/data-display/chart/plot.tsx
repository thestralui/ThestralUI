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
import { barPath, project, type Series } from './projection.model'

const focus = `[data-chart-plot]:focus-visible { outline: 2px solid Highlight; outline-offset: 3px }
@media (forced-colors: active) {
  [data-chart-plot] [stroke]:not([stroke=none]) { stroke: CanvasText }
  [data-chart-plot] [fill]:not([fill=none]) { fill: CanvasText }
}`

type PlotProps = ChartProps & {
  model: Series
  height: number
  index?: number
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
  height: requestedHeight,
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
  const [tip, setTip] = useState({ width: 0, height: 0 })
  const [hover, setHover] = useState<number>()
  const origin = useRef(0)
  const type = useControlTypography('caption')
  const [lineHeight, setLineHeight] = useState(type.token.lineHeight)
  const theme = useTheme()
  const ink = color
  const height = Math.max(requestedHeight, Math.ceil(lineHeight * ticks.length * 1.2))
  const foreground = theme.color?.val ?? '#777777'
  const rtl = direction === 'rtl'
  const { x, y, bar, labels, vertices, baseline, nearest } = project(
    model,
    width,
    height,
    rtl,
    lineHeight
  )
  const active = hover != null && hover < points.length ? hover : index
  const point = points[active ?? 0]!
  const tipY = y(point.value)
  const tipLeft = Math.max(0, Math.min(width - tip.width, x(active ?? 0) - tip.width / 2))
  const tipTop = tipY > tip.height + 12 ? tipY - tip.height - 12 : tipY + 12
  const spoken = useLeafMessage('chart.dataPoint', '{label} · {value}', {
    label: point.label,
    value: point.valueLabel,
  })
  const inspectAt = (offset: number) => inspect(start + nearest(offset))
  const step = rtl ? -1 : 1
  const current = start + (index ?? 0)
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
            <Text
              color="color"
              key={i}
              {...type.text}
              direction="ltr"
              numberOfLines={1}
              onLayout={
                i === 0
                  ? ({ nativeEvent }) => {
                      if (nativeEvent.layout.height > 0)
                        setLineHeight(nativeEvent.layout.height)
                    }
                  : undefined
              }
            >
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
                  setHover(undefined)
                  inspect(next)
                },
                onPointerDown(event) {
                  if (event.button !== 0 || event.isPrimary === false) return
                  setHover(undefined)
                  captureDrag(event.currentTarget, event.pointerId, true)
                  inspectAt(event.clientX - pointerBounds(event.currentTarget).left)
                },
                onPointerMove(event) {
                  const offset = event.clientX - pointerBounds(event.currentTarget).left
                  if (event.buttons & 1) inspectAt(offset)
                  else if (event.pointerType === 'mouse') setHover(nearest(offset))
                },
                onPointerLeave() {
                  setHover(undefined)
                },
              }
            : {
                ...(isAndroid
                  ? { role: 'slider' as const }
                  : { accessibilityRole: 'adjustable' as const }),
                accessibilityValue:
                  index == null
                    ? undefined
                    : {
                        min: 1,
                        max: total,
                        now: current + 1,
                        text: spoken,
                      },
                accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
                onAccessibilityAction({ nativeEvent }) {
                  if (nativeEvent.actionName === 'increment')
                    inspect(index == null ? start : current + 1)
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
                  <Vector.Path
                    key={i}
                    d={barPath(x(i), y(p.value), bar, baseline)}
                    fill={ink}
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
              {active != null && (
                <Vector.G>
                  <Vector.Line
                    x1={x(active)}
                    x2={x(active)}
                    y1={0}
                    y2={height}
                    stroke={foreground}
                    strokeDasharray="3 4"
                    opacity={0.5}
                  />
                  <Vector.Circle
                    cx={x(active)}
                    cy={tipY}
                    r={4.5}
                    stroke={theme.background?.val}
                    strokeWidth={2}
                    fill={ink}
                  />
                </Vector.G>
              )}
            </Vector.Svg>
            <View position="relative">
              {labels.map((tick, i) => (
                <Text
                  key={tick.index}
                  {...type.text}
                  color="color"
                  position={i === 0 ? 'relative' : 'absolute'}
                  top={0}
                  width={tick.width}
                  textAlign="center"
                  left={tick.left}
                  numberOfLines={1}
                >
                  {points[tick.index]!.label}
                </Text>
              ))}
            </View>
          </View>
          {isWeb && active != null && (
            <View
              role="tooltip"
              pointerEvents="none"
              position="absolute"
              direction={direction}
              maxWidth="100%"
              left={tipLeft}
              top={tipTop}
              backgroundColor="color"
              borderRadius={8}
              paddingHorizontal={10}
              paddingVertical={6}
              onLayout={({ nativeEvent: { layout } }) => {
                if (layout.width !== tip.width || layout.height !== tip.height)
                  setTip({ width: layout.width, height: layout.height })
              }}
            >
              <Text
                {...type.text}
                color="background"
                role="status"
                unicodeBidi="plaintext"
                testID={testID && testID + '-value'}
              >
                {spoken}
              </Text>
            </View>
          )}
        </View>
      </View>
      {!isWeb && index != null && (
        <Text
          {...type.text}
          color="color"
          aria-hidden
          testID={testID && testID + '-value'}
        >
          {spoken}
        </Text>
      )}
    </View>
  )
}
