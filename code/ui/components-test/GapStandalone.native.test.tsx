import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Spacer } from '@thestralui/spacer'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/web'
import { render } from '@testing-library/react-native'
import { expect, test } from 'vitest'
test('a standalone Spacer import initializes the native view host', () => {
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  const page = render(
    <ThestralUIProvider config={config}>
      <Spacer testID="gap" size={12} />
    </ThestralUIProvider>
  )
  expect(['View', 'RCTView']).toContain(page.getByTestId('gap').type)
})

test('the standalone native entry loads the native host package as a runtime dependency', () => {
  // Vitest redirects both web and core to the same preconfigured native-test
  // module. Check the published entry independent of that test-only alias.
  const base = resolve(process.cwd(), '../spacer')
  const manifest = JSON.parse(readFileSync(resolve(base, 'package.json'), 'utf8'))
  const entry = readFileSync(resolve(base, 'dist/esm/Spacer.native.js'), 'utf8')
  expect(entry).toContain('@thestralui/core')
  expect(manifest.dependencies['@thestralui/core']).toBeDefined()
})
