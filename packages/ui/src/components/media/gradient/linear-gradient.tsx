/**
 * Adapted from expo-linear-gradient
 * https://github.com/expo/expo/blob/main/packages/expo-linear-gradient/src/LinearGradient.web.tsx
 *
 * MIT License
 * Copyright (c) 2015-present 650 Industries, Inc. (aka Expo)
 */

import { html } from '../../../styling/html/html'
import { View } from '../../../styling/types/native-view'
import { normalizeColor } from '../../../../../core/src/style/to-css/normalizeColor'
import { isWeb } from '../../../runtime/environment'
import * as React from 'react'
import { platformGradient } from './platform-gradient'

type NativeLinearGradientPoint = [x: number, y: number]

export type LinearGradientPoint = { x: number; y: number } | NativeLinearGradientPoint

// start and end are the gradient's points here, not View's logical insets.
export type LinearGradientProps = Omit<
  React.ComponentProps<typeof View>,
  'start' | 'end'
> & {
  colors: readonly string[]
  initialWidth?: number
  initialHeight?: number
  locations?: readonly number[] | null
  start?: LinearGradientPoint | null
  end?: LinearGradientPoint | null
}

// The absolutely positioned fill can live inside an inline gradient on the
// web. Use a phrasing host there and View for the native drawing layer.
const GradientView = (isWeb ? html.span : View) as React.ComponentType<any>

export function LinearGradient({
  colors,
  locations,
  start,
  end,
  initialWidth,
  initialHeight,
  ...props
}: LinearGradientProps) {
  const startX = Array.isArray(start) ? start[0] : start?.x
  const startY = Array.isArray(start) ? start[1] : start?.y
  const endX = Array.isArray(end) ? end[0] : end?.x
  const endY = Array.isArray(end) ? end[1] : end?.y
  const normalizedStart = React.useMemo<NativeLinearGradientPoint>(
    () => [startX ?? 0.5, startY ?? 0],
    [startX, startY]
  )
  const normalizedEnd = React.useMemo<NativeLinearGradientPoint>(
    () => [endX ?? 0.5, endY ?? 1],
    [endX, endY]
  )

  // Keep measuring even during an axis-aligned phase. A later diagonal
  // can reuse the same host without receiving another layout event.
  const [layout, setLayout] = React.useState<{ width: number; height: number }>()
  const height = layout?.height || initialHeight || 1
  const width = layout?.width || initialWidth || 1

  const linearGradientBackgroundImage = React.useMemo(() => {
    return getLinearGradientBackgroundImage(
      colors,
      locations,
      normalizedStart,
      normalizedEnd,
      width,
      height
    )
  }, [colors, locations, normalizedStart, normalizedEnd, width, height])

  const brush = platformGradient(props, colors, locations, normalizedStart, normalizedEnd)
  if (brush) return brush

  return (
    <GradientView
      {...props}
      {...(isWeb
        ? {
            style: [
              props.style,
              { backgroundImage: linearGradientBackgroundImage, borderRadius: 'inherit' },
            ],
          }
        : { backgroundImage: linearGradientBackgroundImage })}
      onLayout={(event: Parameters<NonNullable<LinearGradientProps['onLayout']>>[0]) => {
        const { width, height } = event.nativeEvent.layout

        setLayout((oldLayout) => {
          // don't set new layout state unless the layout has actually changed
          if (width !== oldLayout?.width || height !== oldLayout?.height) {
            return { height, width }
          }

          return oldLayout
        })

        if (props.onLayout) {
          props.onLayout(event)
        }
      }}
    />
  )
}

function getLinearGradientBackgroundImage(
  colors: readonly string[],
  locations?: readonly number[] | null,
  startPoint?: NativeLinearGradientPoint | null,
  endPoint?: NativeLinearGradientPoint | null,
  width = 1,
  height = 1
) {
  const { angle, start, end } = gradientAxis(width, height, startPoint, endPoint)
  // CSS extends the color axis to both support lines of the frame. Project
  // authored endpoints onto that axis so inset stops keep their positions.
  const offsets =
    start === 0 && end === 1
      ? locations
      : colors.map((_, index) => {
          const position = locations?.[index] ?? index / Math.max(1, colors.length - 1)
          return start + Math.min(1, Math.max(0, position)) * (end - start)
        })
  const gradientColors = calculateGradientColors(colors, offsets)
  return `linear-gradient(${angle}deg, ${gradientColors.join(', ')})`
}

function gradientAxis(
  width: number,
  height: number,
  startPoint?: NativeLinearGradientPoint | null,
  endPoint?: NativeLinearGradientPoint | null
) {
  const getControlPoints = () => {
    let correctedStartPoint: LinearGradientPoint = [0, 0]
    if (Array.isArray(startPoint)) {
      correctedStartPoint = [
        startPoint[0] != null ? startPoint[0] : 0.0,
        startPoint[1] != null ? startPoint[1] : 0.0,
      ]
    }
    let correctedEndPoint: LinearGradientPoint = [0.0, 1.0]
    if (Array.isArray(endPoint)) {
      correctedEndPoint = [
        endPoint[0] != null ? endPoint[0] : 0.0,
        endPoint[1] != null ? endPoint[1] : 1.0,
      ]
    }
    return [correctedStartPoint, correctedEndPoint] as const
  }

  const [start, end] = getControlPoints()
  start[0] *= width
  end[0] *= width
  start[1] *= height
  end[1] *= height
  const py = end[1] - start[1]
  const px = end[0] - start[0]

  const angle = 90 + (Math.atan2(py, px) * 180) / Math.PI
  const extent = Math.abs(px) * width + Math.abs(py) * height
  if (!extent) return { angle, start: 0, end: 1 }
  const project = ([x, y]: NativeLinearGradientPoint) =>
    0.5 + ((x - width / 2) * px + (y - height / 2) * py) / extent
  return { angle, start: project(start), end: project(end) }
}

function calculateGradientColors(
  colors: readonly string[],
  locations?: readonly number[] | null
) {
  return colors.map((color: string, index: number): string | void => {
    const output = normalizeColor(color)
    if (locations && locations[index] !== undefined) {
      const location = Math.max(0, Math.min(1, locations[index]))
      // Convert 0...1 to 0...100
      const percentage = location * 100
      return `${output} ${percentage}%`
    }
    return output
  })
}
