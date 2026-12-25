import type { ColorTokens, ThemeTokens } from '@thestralui/core'
import {
  createStyledHOC,
  getNativeCapabilities,
  getTokens,
  SystemProgress,
  resolveControl,
  useTheme,
  variableToString,
} from '@thestralui/core'
import type { YStackProps } from '@thestralui/stacks'
import { YStack } from '@thestralui/stacks'
import { ActivityIndicator } from 'react-native'

type SpinnerExtraProps = {
  size?: 'small' | 'large'
  color?: (ColorTokens | ThemeTokens | (string & {})) | null
}

export type SpinnerProps = Omit<YStackProps, 'children' | keyof SpinnerExtraProps> &
  SpinnerExtraProps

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
  // Material reserves 4dp around its standard 40dp ring and 2dp around
  // the compact 20dp ring. Older hosts still use the system indicator.
  const diameter =
    platform === 'android'
      ? circular === 'large'
        ? 48
        : 24
      : circular === 'large'
        ? 37
        : 20
  const progress = {
    circular,
    value: null,
    tint: color,
    style: { alignSelf: 'center', width: diameter, height: diameter },
  }
  return (
    <YStack ref={ref} role="progressbar" {...stackProps}>
      {modules.ThestralComponents?.circularProgress ? (
        <SystemProgress {...progress} />
      ) : (
        <ActivityIndicator
          size={size}
          color={color ?? null}
          animating
          hidesWhenStopped={false}
        />
      )}
    </YStack>
  )
})
