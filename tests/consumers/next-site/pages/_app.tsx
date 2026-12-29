import 'thestralui/reset.css'

import '../app.css'
import '../public/thestralui.generated.css'

import type { ColorScheme } from 'thestralui/theme-persistence'
import Script from 'next/script'
import { ThemeProvider, useRootTheme } from 'thestralui/theme-persistence'
import type { AppProps } from 'next/app'
import { useRouter } from 'next/router'
import { useMemo } from 'react'
import { ThestralUIProvider } from 'thestralui'

import config from '../thestralui.config'

if (process.env.NODE_ENV === 'production') {
  require('../public/extracted-rules.css')
}

Error.stackTraceLimit = Number.POSITIVE_INFINITY

// prevent next.js from prefetching stuff
if (typeof navigator !== 'undefined') {
  try {
    const browser = navigator as Navigator & { connection?: { saveData?: boolean } }
    browser.connection = browser.connection || {}
    browser.connection.saveData = true
  } catch {
    // ignore err
  }
}

export default function App(props: AppProps) {
  const [theme, setTheme] = useRootTheme()
  const inner = useMemo(
    () => <AppContents {...props} theme={theme} setTheme={setTheme} />,
    [theme, props, setTheme]
  )

  return (
    <>
      <ThemeProvider
        renderScript={(source) => (
          <Script id="next-themes-script" strategy="beforeInteractive">
            {source}
          </Script>
        )}
        onChangeTheme={setTheme as any}
      >
        {inner}
      </ThemeProvider>
    </>
  )
}

function AppContents(
  props: AppProps & {
    theme: ColorScheme
    setTheme: React.Dispatch<React.SetStateAction<ColorScheme>>
  }
) {
  return (
    <>
      <ThestralUIProvider config={config} disableInjectCSS defaultTheme={props.theme}>
        <ContentInner {...props} />
      </ThestralUIProvider>
    </>
  )
}

function ContentInner({ Component, pageProps }: AppProps) {
  const router = useRouter()
  const path = router.asPath

  return useMemo(() => {
    type Layout = (
      page: React.ReactElement,
      props: typeof pageProps,
      path: string
    ) => React.ReactNode
    const getLayout: Layout =
      (Component as typeof Component & { getLayout?: Layout }).getLayout ||
      ((page) => page)
    return getLayout(<Component {...pageProps} />, pageProps, path)
  }, [Component, pageProps, path])
}
