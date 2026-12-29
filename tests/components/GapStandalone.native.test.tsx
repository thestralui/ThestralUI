import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Spacer } from 'thestralui/spacer'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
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
  const base = resolve(process.cwd(), '../../packages/thestralui')
  const manifest = JSON.parse(readFileSync(resolve(base, 'package.json'), 'utf8'))
  const path = manifest.exports['./spacer']['react-native']
  const entry = readFileSync(resolve(base, path), 'utf8')
  const setup = readFileSync(
    resolve(base, manifest.exports['./styling']['react-native']),
    'utf8'
  )
  expect(setup).toContain('../setup/runtime.native.js')
  const runtime = readFileSync(resolve(base, 'dist/esm/setup/runtime.native.js'), 'utf8')
  expect(runtime).toContain('./host-bindings.native.js')
  const bindings = readFileSync(
    resolve(base, 'dist/esm/setup/host-bindings.native.js'),
    'utf8'
  )
  expect(bindings).toContain('./host-factories.native.js')
  expect(entry).toContain('@thestralui/ui/components/layout/spacer/index')
  expect(manifest.dependencies['@thestralui/ui']).toBeDefined()
  expect(manifest.dependencies['@thestralui/native']).toBeDefined()
})
