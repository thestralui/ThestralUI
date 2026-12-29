import { ThestralUIProvider } from '@thestralui/core'
import { ThemeUpdate } from '@thestralui/core/theme-update'
import { View } from '@thestralui/tailwind'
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
