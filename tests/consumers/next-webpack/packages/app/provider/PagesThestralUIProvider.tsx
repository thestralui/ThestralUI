'use client'

import '@thestralui/core/reset.css'
import '@thestralui/font-inter/css/400.css'
import '@thestralui/font-inter/css/700.css'
import '@thestralui/polyfill-dev'

import type { ReactNode } from 'react'
import Script from 'next/script'
import { ThemeProvider, useRootTheme } from 'thestralui/theme-persistence'
import { Provider } from 'app/provider'

export const PagesThestralUIProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useRootTheme()

  return (
    <ThemeProvider
        renderScript={(source) => (
          <Script id="next-themes-script" strategy="beforeInteractive">{source}</Script>
        )}
      defaultTheme="light"
      onChangeTheme={(next) => {
        setTheme(next as any)
      }}
    >
      <Provider defaultTheme={theme || 'light'}>{children}</Provider>
    </ThemeProvider>
  )
}
