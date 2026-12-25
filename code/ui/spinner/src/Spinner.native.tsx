import type { ColorTokens, ThemeTokens } from '@thestralui/core'
import {
  createStyledHOC,
  Slottable,
  getNativeCapabilities,
  getTokens,
  SystemProgress,
  resolveControl,
  useTheme,
  variableToString,
} from '@thestralui/core'
import type { YStackProps } from '@thestralui/stacks'
import { YStack } from '@thestralui/stacks'
import { ActivityIndicator, PixelRatio } from 'react-native'

type SpinnerExtraProps = {
  size?: 'small' | 'large'
  color?: (ColorTokens | ThemeTokens | (string & {})) | null
}

export type SpinnerProps = Omit<YStackProps, keyof SpinnerExtraProps> & SpinnerExtraProps

export const Spinner = createStyledHOC(YStack, (props: SpinnerProps, ref) => {
  const { size, color: colorProp, ...stackProps } = props
  const theme = useTheme()
  if (resolveControl('Spinner').kind !== 'native') return null
  let color = colorProp as string
  const token = color ? (theme[color] ?? getTokens().color[color]) : undefined
  if (token) {
    color = variableToString(token)
  }
  const { platform, modules } = getNativeCapabilities()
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
    tint: color,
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
      {modules.ThestralComponents?.circularProgress ? (
        <SystemProgress {...progress} />
      ) : (
        <ActivityIndicator
          accessible={false}
          size={size}
          color={color ?? null}
          style={{ maxWidth: '100%', maxHeight: '100%', flexShrink: 1 }}
          animating
          hidesWhenStopped={false}
        />
      )}
      {stackProps.asChild ? <Slottable>{props.children}</Slottable> : props.children}
    </YStack>
  )
})
