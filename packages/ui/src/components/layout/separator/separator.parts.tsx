'use client'

import { isWeb } from '../../../runtime/environment'
import { View } from '../../../styling/View'
import { styled } from '../../../styling/styled'
import { type NativeValue } from '../../../../../core/src/controls/platform'
import { shouldRenderNativePlatform } from '../../../runtime/ports/control-mode'
import { SystemSeparator } from '../../../styling/systemComponents'

// Unstyled Separator: orientation + layout + the collapsed 1px rule only (an
// invisible line, transparent by default). The theme line color lives in the
// thestralui skin (code/ui/thestralui/src/components/Separator.tsx).
export const Separator = styled(
  View,
  {
    displayName: 'Separator',
    ...(isWeb && {
      role: 'separator',
      'aria-orientation': 'horizontal',
      'data-orientation': 'horizontal',
    }),
    borderColor: 'transparent',
    flexShrink: 0,
    alignSelf: 'stretch',
    borderWidth: 0,
    flex: 1,
    height: 0,
    maxHeight: 0,
    borderBottomWidth: 1,
    y: -0.5,

    variants: {
      native: styled.dynamic<NativeValue<'mobile' | 'ios' | 'android'>>(() => undefined),
      opaque: { true: {}, false: {} },
      vertical: {
        true: {
          y: 0,
          x: -0.5,
          height: isWeb ? 'initial' : 'auto',
          // maxHeight auto WILL BE passed to style attribute, but for some reason not used?
          // almost seems like a react or browser bug, but for now `initial` works
          // also, it doesn't happen for `height`, but for consistency using the same values
          maxHeight: isWeb ? 'initial' : 'auto',
          width: 0,
          maxWidth: 0,
          borderBottomWidth: 0,
          borderRightWidth: 1,
          ...(isWeb && {
            'aria-orientation': 'vertical',
            'data-orientation': 'vertical',
          }),
        },
      },
    } as const,
  },
  {
    renderNative({ native, opaque, vertical, children, ref, ...frame }) {
      const platform = shouldRenderNativePlatform(native)
      if (platform !== 'ios' && platform !== 'android') return
      if (
        (vertical == null || typeof vertical === 'boolean') &&
        !children &&
        !frame.asChild &&
        !(platform === 'android' && opaque)
      ) {
        return (
          <View {...frame} ref={ref} asChild>
            <SystemSeparator vertical={vertical} opaque={opaque} />
          </View>
        )
      }
      if (process.env.NODE_ENV !== 'production')
        console.warn(
          '[ThestralUI] Separator native does not support conditional orientation, children, asChild or Android opaque. Using the drawn separator.'
        )
    },
  }
)
