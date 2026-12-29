import Script from 'next/script'
import * as React from 'react'
import { ThemeProvider } from './provider'
import type { ThemeProviderProps } from './UseThemeProps'

function inline(source: string) {
  return <script key="next-themes-script">{source}</script>
}

function beforeInteractive(source: string) {
  return (
    <Script id="next-themes-script" strategy="beforeInteractive">
      {source}
    </Script>
  )
}

export const NextThemeProvider: React.FunctionComponent<ThemeProviderProps> = React.memo(
  ({ skipNextHead, ...props }) => (
    <ThemeProvider {...props} renderScript={skipNextHead ? inline : beforeInteractive} />
  )
)
