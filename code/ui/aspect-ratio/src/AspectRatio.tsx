import { androidMediaSize } from '@thestralui/web/internal-runtime'
import { isWeb } from '@thestralui/constants'
import {
  createStyledHOC,
  styled,
  View,
  type GetProps,
  type SizeTokens,
} from '@thestralui/core'
import { useSyncExternalStore } from 'react'

const Frame = styled(View, {
  displayName: 'AspectRatio',
  position: 'relative',
  // Let a native parent position a fixed-width ratio using its own alignItems.
  ...(isWeb && { alignSelf: 'flex-start' }),
  width: '100%',
  flexShrink: 0,
  overflow: 'hidden',
  backgroundColor: 'background',

  variants: {
    size: styled.dynamic<SizeTokens | number>((size) => ({ width: size })),
  },
})

const subscribe = () => () => {}
const supportsRatio = () =>
  typeof CSS !== 'undefined' && CSS.supports?.('aspect-ratio', '1') === true
const serverSupportsRatio = () => false

function WebSpacer({ ratio }: { ratio: number }) {
  const supported = useSyncExternalStore(subscribe, supportsRatio, serverSupportsRatio)
  // Percentage padding on a child resolves against the frame's own width.
  return supported ? null : (
    <span
      aria-hidden="true"
      style={{ display: 'block', paddingTop: `${100 / ratio}%` }}
    />
  )
}

type RatioProp = {
  /** Width divided by height. Defaults to 1 for a square. */
  ratio?: number
}

export const AspectRatio = createStyledHOC(Frame, (propsIn: RatioProp, ref) => {
  const { ratio = 1, children, ...props }: RatioProp & GetProps<typeof Frame> = propsIn
  const value = Number.isFinite(ratio) && ratio > 0 ? ratio : 1
  // Compute the height from the measured width as Compose does, while
  // retaining Yoga's aspect ratio when the parent constrains that width.
  const width = typeof props.width === 'number' && props.height == null ? props.width : 0
  const measuredWidth = androidMediaSize(width, props)?.size ?? width
  const height = androidMediaSize(measuredWidth / value, props)
  return (
    <Frame
      {...(height && props.bottom == null && { top: height.origin })}
      {...props}
      ref={ref}
      aspectRatio={height ? measuredWidth / height.size : value}
    >
      {isWeb && <WebSpacer ratio={value} />}
      <View position="absolute" inset={0}>
        {children}
      </View>
    </Frame>
  )
})

export type AspectRatioProps = GetProps<typeof AspectRatio>
