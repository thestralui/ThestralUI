'use client'

import { getStyleTags } from '../../../runtime/ports/wrapStyleTags'
import { html } from '../../../styling/html/html'
import { type ThestralUIElement } from '../../../styling/types/types'
import { useMessages } from '../../../behaviors/messages/MessageProvider'
import { useTheme } from '../../../styling/theme/useTheme'
import { useThemeScheme } from '../../../styling/theme/useThemeName'
import * as Vector from '../../../runtime/ports/vector'
import { useDirection } from '../../../hooks/use-direction'
import { useEffect, useId, useRef, useState } from 'react'
import { chartHeight, chartModel, type ChartProps } from './chart.model'
import { formatControlMessage } from '@thestralui/core/messages'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import {
  observeChart,
  hasChartFocus,
  chartOffset,
} from '../../../runtime/ports/chart-layout'

const chartCSS = `
.t-content-chart { position:relative; margin:0; width:100%; min-width:0; color:CanvasText; }
.t-content-chart:focus-visible { outline:2px solid Highlight; outline-offset:3px; border-radius:4px; }
.t-content-chart svg { display:block; width:100%; }
.t-content-chart [role=status] { position:absolute; inset-inline-end:0; top:0; padding:.25em .55em; border:1px solid currentColor; border-radius:.4em; background:Canvas; color:CanvasText; pointer-events:none; }
.t-content-chart [role=table], .t-content-chart .chart-summary { position:absolute; width:1px; height:1px; clip-path:inset(50%); overflow:hidden; }
`

// The adaptive look uses the common vector drawing on the web.
export const SystemPlot = undefined

export function Chart(props: ChartProps) {
  const messages = useMessages()
  const summaryID = useId()
  const theme = useTheme()
  const scheme = useThemeScheme()
  const direction = useDirection(props.direction)
  const { style, token } = useControlTypography('caption')
  const ref = useRef<ThestralUIElement>(null)
  const [width, setWidth] = useState(320)
  const [fontSize, setFontSize] = useState(token.size)
  const [activeIndex, setActive] = useState<number>()
  useEffect(() => {
    const element = ref.current
    return observeChart(element, setWidth, setFontSize)
  }, [token.size])
  const { points, low, high, ticks } = chartModel(props)
  const height = chartHeight(props.height)
  const ink = props.color ?? theme.accent?.val ?? 'Highlight'
  const axisWidth = Math.min(
    width / 3,
    Math.max(...ticks.map((tick) => tick.label.length)) * fontSize * 0.72 + 10
  )
  const rtl = direction === 'rtl'
  const left = rtl ? 4 : axisWidth
  const plotWidth = Math.max(1, width - axisWidth - 4)
  const top = Math.max(8, fontSize * 0.65)
  const end = Math.max(top + 1, height - (token.lineHeight / token.size) * fontSize - 5)
  const y = (value: number) => end - ((value - low) / (high - low)) * (end - top)
  const baseline = y(Math.min(high, Math.max(low, 0)))
  const slot = plotWidth / Math.max(points.length, 1)
  const barWidth = Math.max(0.25, Math.min(42, slot * 0.64))
  const x = (index: number) =>
    left + ((rtl ? points.length - 1 - index : index) + 0.5) * slot
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')
  const labelWidth = points.reduce(
    (longest, p) => Math.max(longest, p.label.length * fontSize * 0.64 + 8),
    1
  )
  const stride = Math.max(1, Math.ceil(labelWidth / slot))
  const active = activeIndex == null ? undefined : points[activeIndex]
  return (
    <html.div
      role="figure"
      className="t-content-chart"
      ref={ref}
      aria-label={props.label}
      aria-describedby={props.summary ? summaryID : undefined}
      data-testid={props.testID}
      dir={direction}
      style={{ ...style, colorScheme: scheme }}
      tabIndex={points.length ? 0 : undefined}
      onFocus={() => setActive(0)}
      onBlur={() => setActive(undefined)}
      onKeyDown={(event) => {
        const current = activeIndex ?? 0
        const step = rtl ? -1 : 1
        const indices: Record<string, number> = {
          ArrowLeft: current - step,
          ArrowRight: current + step,
          Home: 0,
          End: points.length - 1,
        }
        if (!(event.key in indices)) return
        event.preventDefault()
        setActive(Math.max(0, Math.min(points.length - 1, indices[event.key]!)))
      }}
    >
      {getStyleTags([['', '', 'content-chart', undefined, [chartCSS]]])}
      {props.summary && (
        <html.span className="chart-summary" id={summaryID}>
          {props.summary}
        </html.span>
      )}
      <Vector.Svg
        viewBox={`0 0 ${width} ${height}`}
        height={height}
        aria-hidden
        onPointerMove={(event) => {
          const offset = chartOffset(event.currentTarget, event.clientX)
          const index = Math.floor((offset - left) / slot)
          setActive(rtl ? points.length - 1 - index : index)
        }}
        onPointerLeave={() => {
          if (!hasChartFocus(ref.current)) setActive(undefined)
        }}
      >
        {ticks.map((tick) => (
          <Vector.G key={tick.value}>
            <Vector.Line
              x1={left}
              x2={left + plotWidth}
              y1={y(tick.value)}
              y2={y(tick.value)}
              stroke="currentColor"
              strokeOpacity={0.18}
            />
            <Vector.Text
              x={rtl ? left + plotWidth + 5 : left - 5}
              y={y(tick.value)}
              dominantBaseline="middle"
              textAnchor="end"
              fill="currentColor"
            >
              {tick.label}
            </Vector.Text>
          </Vector.G>
        ))}
        {props.mark === 'bar' &&
          points.map((p, i) => (
            <Vector.Rect
              key={i}
              x={x(i) - barWidth / 2}
              y={Math.min(y(p.value), baseline)}
              width={barWidth}
              height={Math.abs(baseline - y(p.value))}
              fill={ink}
              rx={2}
            />
          ))}
        {props.mark === 'area' && points.length > 1 && (
          <Vector.Polygon
            points={`${x(0)},${baseline} ${line} ${x(points.length - 1)},${baseline}`}
            fill={ink}
            fillOpacity={0.22}
          />
        )}
        {(props.mark === 'line' || props.mark === 'area') && (
          <Vector.Polyline
            points={line}
            fill="none"
            stroke={ink}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
        {(props.mark === 'point' || (props.mark !== 'bar' && points.length === 1)) &&
          points.map((p, i) => (
            <Vector.Circle key={i} cx={x(i)} cy={y(p.value)} r={4} fill={ink} />
          ))}
        {points.map((p, i) =>
          i % stride === 0 ? (
            <Vector.Text
              key={i}
              x={x(i)}
              y={end + fontSize + 4}
              textAnchor="middle"
              fill="currentColor"
            >
              {p.label}
            </Vector.Text>
          ) : null
        )}
        {active && activeIndex != null && (
          <Vector.Circle
            cx={x(activeIndex)}
            cy={y(active.value)}
            r={4}
            fill={ink}
            stroke="CanvasText"
          />
        )}
      </Vector.Svg>
      {active && (
        <html.span role="status">
          {formatControlMessage(messages['chart.dataPoint'], {
            label: active.label,
            value: active.valueLabel,
          })}
        </html.span>
      )}
      <html.div role="table" aria-label={props.label}>
        <html.div role="rowgroup">
          <html.div role="row">
            <html.span role="columnheader">{props.xAxisLabel}</html.span>
            <html.span role="columnheader">{props.yAxisLabel}</html.span>
          </html.div>
        </html.div>
        <html.div role="rowgroup">
          {points.map((p, i) => (
            <html.div role="row" key={i}>
              <html.span role="rowheader">{p.label}</html.span>
              <html.span role="cell">{p.valueLabel}</html.span>
            </html.div>
          ))}
        </html.div>
      </html.div>
    </html.div>
  )
}
