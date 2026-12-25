import type { ColorTokens, ThemeTokens } from '@thestralui/core'
import {
  createStyledHOC,
  Slottable,
  getNativeCapabilities,
  getConfig,
  SystemProgress,
  resolveControl,
} from '@thestralui/core'
import type { YStackProps } from '@thestralui/stacks'
import { YStack } from '@thestralui/stacks'
import { ActivityIndicator, PixelRatio, StyleSheet, type ViewStyle } from 'react-native'

type SpinnerExtraProps = {
  size?: 'small' | 'large'
  color?: (ColorTokens | ThemeTokens | (string & {})) | null
}

export type SpinnerProps = Omit<YStackProps, keyof SpinnerExtraProps> & SpinnerExtraProps

// Resolve the indicator paint inside the selected theme using the same
// conditional and token rules as the frame. This renderer adds no native view.
function SpinnerTint({
  style,
  draw,
}: {
  style?: ViewStyle
  draw: (color?: string) => React.ReactNode
}) {
  const paint = StyleSheet.flatten(style)?.backgroundColor
  return draw(paint as string | undefined)
}

export const Spinner = createStyledHOC(YStack, (props: SpinnerProps, ref) => {
  const { size, color: colorProp, ...stackProps } = props
  if (resolveControl('Spinner').kind !== 'native') return null
  const aliases: Readonly<Record<string, string>> = getConfig().shorthands
  let color = colorProp
  for (const key in stackProps) {
    if (aliases[key] === 'color') {
      color ??= Reflect.get(stackProps, key)
      Reflect.deleteProperty(stackProps, key)
    }
  }
  const { platform, modules } = getNativeCapabilities()
  // UIKit's secondary gray can disappear against a light surface. Resolve
  // theme ink inside the frame, preserving an explicit null system tint.
  const tint =
    color === 'currentColor' ||
    (color === undefined &&
      platform === 'ios' &&
      modules.ThestralComponents?.circularProgress)
      ? 'color'
      : (color ?? undefined)
  const circular = size ?? 'small'
  // Material rounds its ring and each inset independently before layout.
  // Rounding their sum can leave a one-pixel overflow on fractional densities.
  const large = circular === 'large'
  const diameter =
    platform === 'android'
      ? PixelRatio.roundToNearestPixel(large ? 40 : 20) +
        2 * PixelRatio.roundToNearestPixel(large ? 4 : 2)
      : large
        ? 37
        : 20
  const progress = {
    circular,
    label: stackProps.accessibilityLabel ?? stackProps['aria-label'],
    value: null,
    style: {
      alignSelf: 'center',
      width: diameter,
      height: diameter,
      maxWidth: '100%',
      maxHeight: '100%',
      flexShrink: 1,
    },
  }
  return (
    <YStack
      ref={ref}
      justifyContent="center"
      alignItems="center"
      accessible={
        !!(
          stackProps.accessibilityLabel ??
          stackProps['aria-label'] ??
          stackProps.onPress
        )
      }
      role={
        stackProps.accessibilityRole == null
          ? stackProps.onPress
            ? 'button'
            : 'progressbar'
          : undefined
      }
      {...stackProps}
    >
      <YStack
        backgroundColor={tint}
        render={
          <SpinnerTint
            draw={(resolved) =>
              modules.ThestralComponents?.circularProgress ? (
                <SystemProgress {...progress} tint={resolved} />
              ) : (
                <ActivityIndicator
                  accessible={false}
                  size={size}
                  color={resolved ?? null}
                  style={{ maxWidth: '100%', maxHeight: '100%', flexShrink: 1 }}
                  animating
                  hidesWhenStopped={false}
                />
              )
            }
          />
        }
      />
      {stackProps.asChild ? <Slottable>{props.children}</Slottable> : props.children}
    </YStack>
  )
})
