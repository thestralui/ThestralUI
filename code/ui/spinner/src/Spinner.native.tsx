import type { ColorTokens, ThemeTokens } from '@thestralui/core'
import {
  createStyledHOC,
  getTokens,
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
  return (
    <YStack ref={ref} role="progressbar" {...stackProps}>
      <ActivityIndicator size={size} color={color} animating hidesWhenStopped={false} />
      {props.children}
    </YStack>
  )
})
