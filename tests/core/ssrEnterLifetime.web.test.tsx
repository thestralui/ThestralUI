import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import { createThestralUI, ThestralUIProvider, View } from 'thestralui/styling'
import { getAllRules } from '../../packages/thestralui/src/setup/styling/helpers/insertStyleRule'

test('SSR scopes an authored fade to the entering host and releases it without hydration', () => {
  const config = createThestralUI(getDefaultThestralUIConfig())
  const root = document.createElement('div')
  root.innerHTML = renderToString(
    <ThestralUIProvider config={config} disableInjectCSS>
      <View data-testid="fade" opacity="1 enter:0" transition="500ms" />
      <View data-testid="steady" opacity={1} transition="500ms" />
    </ThestralUIProvider>
  )
  const fade = root.querySelector('[data-testid="fade"]')!
  expect(root.querySelector('.t_unmounted')).toBeNull()
  expect([...root.querySelectorAll('.t_ssr_enter')]).toEqual([fade])
  const css = getAllRules().join('\n')
  expect(css).toContain('.t_ssr_enter:focus-within{transition:none!important}')
  expect(css).toMatch(/@starting-style\s*\{[^{}]*\.t_ssr_enter[^{}]*\{opacity:0\}/)
})
