'use client'

import '@thestralui/core/reset.css'
import '@thestralui/font-inter/css/400.css'
import '@thestralui/font-inter/css/700.css'
import '@thestralui/polyfill-dev'

import type { ReactNode } from 'react'
import { NextThemeProvider, useRootTheme } from '@thestralui/next-theme'
import '@my/ui'
import { Provider } from 'app/provider'

// Pages Router provider - uses next/script with beforeInteractive (no skipNextHead)
export const PagesThestralUIProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useRootTheme()

  return (
    <NextThemeProvider
      // Don't skip - let next/script handle injection with beforeInteractive
      defaultTheme="light"
      onChangeTheme={(next) => {
        setTheme(next as any)
      }}
    >
      <Provider defaultTheme={theme || 'light'}>{children}</Provider>
    </NextThemeProvider>
  )
}
