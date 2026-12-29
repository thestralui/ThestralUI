import { ThestralUIProvider } from 'thestralui/styling'
import { ThemeUpdate } from 'thestralui'
import { View } from 'thestralui/tailwind'
import { createElement, type ComponentProps } from 'react'

type ProviderProps = ComponentProps<typeof ThestralUIProvider>
const config = {} as NonNullable<ProviderProps['config']>

export function RuntimeGraphApp() {
  return createElement(
    ThestralUIProvider,
    { config, defaultTheme: 'light' },
    createElement(ThemeUpdate, null, createElement(View, { className: 'dark:bg-blue-4' }))
  )
}
