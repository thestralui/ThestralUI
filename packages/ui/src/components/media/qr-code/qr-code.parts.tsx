'use client'

import { useMemo, useState } from 'react'
import { useLook } from '../../../behaviors/control-mode/use-look'
import { useLeafMessage } from '../../../behaviors/messages/use-leaf-message'
import { useDirection } from '../../../hooks/use-direction'
import { useWindowDimensions } from '../../../hooks/use-window-dimensions'
import { isWeb } from '../../../runtime/environment'
import { encodeQR } from '../../../runtime/ports/qr'
import { Path, Rect, Svg } from '../../../runtime/ports/vector'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { fitsInput, horizontalRuns } from './qr-code.model'
import type { QRCodeProps } from './qr-code.types'

export function QRCode(props: QRCodeProps) {
  const { value, errorCorrection = 'M', size = 192, alternative, loading, error } = props
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const caption = useControlTypography(system ? 'footnote' : 'body')
  const { scale } = useWindowDimensions()
  const [available, measure] = useState(Infinity)
  const code = useMemo(() => {
    if (!value || !fitsInput(value)) return
    try {
      const { size, data } = encodeQR(value, errorCorrection)
      return { size, path: horizontalRuns(data) }
    } catch {
      // Actual capacity depends on the mode and correction level.
      return
    }
  }, [value, errorCorrection])
  const empty = useLeafMessage('kit.empty', 'Nothing here', undefined, props.emptyText)
  const busy = useLeafMessage('kit.loading', 'Loading')
  const long = useLeafMessage('qr.tooLong', 'This code contains too much data')
  const small = useLeafMessage('qr.tooSmall', 'More space is needed to show this code')
  const side = Number.isFinite(size) ? Math.min(size, available) : 0
  const pitch = code ? Math.floor((side * scale) / code.size) : 0
  const message =
    error || (loading ? busy : !value ? empty : !code ? long : pitch < 2 ? small : null)
  const extent = code ? (pitch * code.size) / scale : 0

  // Native SVG truncates numeric dimensions. Let its parent own fractional points.
  const length = isWeb ? extent : '100%'

  return (
    <View
      style={props.style}
      direction={direction}
      testID={props.testID}
      gap={8}
      alignItems="center"
      onLayout={({ nativeEvent }) => {
        if (nativeEvent.layout.width > 0) measure(nativeEvent.layout.width)
      }}
    >
      {message !== null || !code ? (
        <Text
          color="color"
          {...caption.text}
          role="status"
          aria-busy={!error && !!loading}
        >
          {message}
        </Text>
      ) : (
        <View
          accessible
          role="img"
          accessibilityLabel={props.label}
          direction="ltr"
          width={side}
          height={side}
          alignItems="center"
          justifyContent="center"
          backgroundColor="#fff"
          {...(isWeb ? { style: { forcedColorAdjust: 'none' } } : {})}
        >
          <View width={extent} height={extent}>
            <Svg
              width={length}
              height={length}
              viewBox={'0 0 ' + code.size + ' ' + code.size}
              {...(isWeb ? { shapeRendering: 'crispEdges', 'aria-hidden': true } : {})}
            >
              <Rect width={code.size} height={code.size} fill="#fff" />
              <Path d={code.path} fill="#000" />
            </Svg>
          </View>
        </View>
      )}
      {typeof alternative === 'string' || typeof alternative === 'number' ? (
        <Text color="color" {...caption.text} textAlign="center">
          {alternative}
        </Text>
      ) : (
        alternative
      )}
    </View>
  )
}
