import { buildSync } from 'esbuild'
import { resolve } from 'node:path'
import type { Page } from '@playwright/test'

// A separate document lets browser tests exercise focus, scroll and portal
// ownership without the app shell's own tab stops and global styles.
export function browserCase(
  entry: string,
  globalName: string,
  options?: {
    development?: boolean
    reactNativeWeb?: boolean
    island?: boolean
    layer?: string
  }
) {
  let script: string
  return async (page: Page) => {
    script ??= buildSync({
      entryPoints: [resolve(__dirname, entry)],
      tsconfig: resolve(__dirname, '../../apps/harness/tsconfig.json'),
      globalName,
      bundle: true,
      write: false,
      jsx: 'automatic',
      alias: options?.reactNativeWeb ? { 'react-native': 'react-native-web' } : undefined,
      define: {
        ...(options?.reactNativeWeb && { global: 'window' }),
        __DEV__: String(!!options?.development),
        'process.env.NODE_ENV': JSON.stringify(
          options?.development ? 'development' : 'production'
        ),
        ...(options?.island && { 'process.env.THESTRALUI_RUNTIME': '"island"' }),
        ...(options?.layer && {
          'process.env.THESTRALUI_CSS_LAYER': JSON.stringify(options.layer),
        }),
        'process.env.THESTRALUI_TARGET': '"web"',
        'process.env': '{}',
      },
    }).outputFiles[0].text
    await page.addScriptTag({ content: script })
  }
}
