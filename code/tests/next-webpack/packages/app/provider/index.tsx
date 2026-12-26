import { useColorScheme } from 'react-native'
import {
  CustomToast,
  ThestralUIProvider,
  type ThestralUIProviderProps,
  Toast,
  config,
  isWeb,
} from '@my/ui'

export function Provider({
  children,
  defaultTheme = 'light',
  ...rest
}: Omit<ThestralUIProviderProps, 'config'> & { defaultTheme?: string }) {
  const colorScheme = useColorScheme()
  const theme = defaultTheme || (colorScheme === 'dark' ? 'dark' : 'light')

  return (
    <ThestralUIProvider config={config} defaultTheme={theme} {...rest}>
      <Toast swipeDirection="horizontal" duration={6000} native={isWeb ? [] : ['mobile']}>
        {children}
        <CustomToast />
      </Toast>
    </ThestralUIProvider>
  )
}
