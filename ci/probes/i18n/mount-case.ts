import type { Page } from '@playwright/test'
import { build } from 'esbuild'

export async function mountCase(
  page: Page,
  name:
    | 'RtlKeyboardCase'
    | 'ReflowCase'
    | 'TrailingActionsCase'
    | 'NativeSelectReflowCase',
  lang: 'en' | 'ar' | 'ja' | 'de' = 'en'
) {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        import { createRoot } from 'react-dom/client'
        import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
        import { defaultConfig } from 'thestralui/presets/v6'
        import Case from './${name}'
        const config = createThestralUI(defaultConfig)
        createRoot(document.getElementById('root')).render(
          <ThestralUIProvider config={config} defaultTheme="light"><Case /></ThestralUIProvider>
        )
      `,
      resolveDir: __dirname,
      loader: 'tsx',
    },
    bundle: true,
    write: false,
    jsx: 'automatic',
    tsconfigRaw: {},
    alias: { 'react-native': 'react-native-web' },
    define: {
      'process.env': '{}',
      'process.env.NODE_ENV': '"production"',
      __DEV__: 'false',
    },
  })
  await page.setContent(
    `<!doctype html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"></head><body><div id="root"></div></body></html>`
  )
  await page.addScriptTag({ content: outputFiles[0].text })
}
