'use client'

import { ThestralUIProvider as Provider } from 'thestralui/styling'
import { ThemeProvider, useRootTheme } from 'thestralui/theme-persistence'
import { useServerInsertedHTML } from 'next/navigation'
import { StyleSheet } from 'react-native'
import config from '../thestralui.config'

export function ThestralUIProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useRootTheme()

  useServerInsertedHTML(() => {
    // The web alias provides the server sheet in addition to the native API.
    const webSheet = StyleSheet as typeof StyleSheet & {
      getSheet(): { id: string; textContent: string }
    }
    const rnwStyle = webSheet.getSheet()
    return (
      <>
        {/* Pre-generated CSS from thestralui build */}
        <link rel="stylesheet" href="/thestralui.generated.css" />
        <style
          dangerouslySetInnerHTML={{ __html: rnwStyle.textContent }}
          id={rnwStyle.id}
        />
        <style
          dangerouslySetInnerHTML={{
            __html: config.getNewCSS(),
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `document.documentElement.classList.add('t_unmounted')`,
          }}
        />
      </>
    )
  })

  return (
    <ThemeProvider
      defaultTheme="light"
      onChangeTheme={(next) => {
        setTheme(next as any)
      }}
    >
      <Provider config={config} defaultTheme={theme || 'light'}>
        {children}
      </Provider>
    </ThemeProvider>
  )
}
