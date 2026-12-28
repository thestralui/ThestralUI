import { expect, test } from '@playwright/test'
import { buildSync } from 'esbuild'
import { resolve } from 'node:path'

const titles = {
  ar: 'هل تريد حفظ إعدادات الإشعارات وتفضيلات ملخص البريد الإلكتروني الأسبوعي لهذا الحساب؟',
  ja: 'このアカウントの通知設定と毎週のメール配信に関する変更を保存してもよろしいですか？',
  de: 'Möchten Sie die Einstellungen für den wöchentlichen Versand Ihrer persönlichen Benachrichtigungen speichern?',
}

// The i18n-quality reflow runner mounts browser bundles directly, without a test-app server.
const { outputFiles } = buildSync({
  stdin: {
    contents: `
      import { createRoot } from 'react-dom/client'
      import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
      import { getDefaultThestralUIConfig } from '@thestralui/config-default'
      import { PortalProvider } from '@thestralui/portal'
      import { CombinedFormScreen } from './CombinedFormScreen'
      const config = createThestralUI(getDefaultThestralUIConfig('web'))
      createRoot(document.getElementById('root')).render(
        <ThestralUIProvider config={config} defaultTheme="light">
          <PortalProvider shouldAddRootHost>
            <CombinedFormScreen reviewTitle={document.title} />
          </PortalProvider>
        </ThestralUIProvider>
      )
    `,
    resolveDir: resolve(__dirname, '../../../../apps/harness/src/usecases'),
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

for (const [lang, title] of Object.entries(titles)) {
  test(`T-42 ${lang} settings review reflows and retains focus and the draft`, async ({
    page,
  }) => {
    const dir = lang === 'ar' ? 'rtl' : 'ltr'
    await page.setViewportSize({ width: 320, height: 800 })
    await page.setContent(
      `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><title>${title}</title></head><body><div id="root"></div></body></html>`
    )
    await page.addScriptTag({ content: outputFiles[0].text })
    await page.getByRole('tab', { name: 'Notifications' }).click()
    const digest = page.getByRole('switch', { name: 'Email digest' })
    await digest.click()
    await page.getByRole('button', { name: 'Review changes' }).click()
    const dialog = page.getByRole('dialog', { name: title })
    const heading = dialog.getByRole('heading', { name: title })
    const edit = dialog.getByRole('button', { name: 'Keep editing' })
    await expect(heading).toHaveCSS('direction', dir)
    await edit.focus()

    for (const zoom of [1, 2, 4]) {
      await page.setViewportSize({ width: 320 * zoom, height: 800 * zoom })
      await page.locator('html').evaluate((el, value) => {
        el.style.zoom = String(value)
      }, zoom)
      await expect(edit).toBeFocused()
      await expect(dialog).toContainText('Daily digest')
      expect(
        await heading.evaluate((el) => {
          const range = document.createRange()
          range.selectNodeContents(el)
          const lines = [...range.getClientRects()]
          const bounds = el.closest('[role="dialog"]')!.getBoundingClientRect()
          return {
            wrapped: new Set(lines.map((line) => Math.round(line.top))).size > 1,
            fits: lines.every(
              (line) => line.left >= bounds.left - 1 && line.right <= bounds.right + 1
            ),
            visible: bounds.left >= -1 && bounds.right <= innerWidth + 1,
            pageFits: document.documentElement.scrollWidth <= innerWidth + 1,
          }
        })
      ).toEqual({ wrapped: true, fits: true, visible: true, pageFits: true })
    }
    await edit.click()
    await expect(dialog).toBeHidden()
    await expect(digest).toBeChecked()
  })
}
