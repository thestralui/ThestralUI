// @vitest-environment node
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { AsyncResource } from 'node:async_hooks'
import { expect, test } from 'vitest'
import { createThestralUI } from '../web/src'
import { getAllRules, updateRules } from '../web/src/helpers/insertStyleRule'
import { mutateThemes } from '../theme/src/_mutateTheme'

test('interleaved server extractions cannot consume one another’s styles', () => {
  const config = createThestralUI(getDefaultThestralUIConfig('web'))
  const extract = () => config.getNewCSS({ exclude: 'design-system' })
  updateRules('shared', ['.shared { color: red }'])
  expect(extract()).toContain('.shared')
  expect(extract()).toContain('.shared')
  updateRules('late', ['.late { color: blue }'])
  expect(extract()).toContain('.late')
  expect(extract()).toContain('.late')
})
test('server extraction releases rules after abandoned renders', async () => {
  const request = new AsyncResource('render')
  const other = new AsyncResource('render')
  const rendering = request.runInAsyncScope(async () => {
    updateRules('shell', ['.shell { color: red }'])
    await Promise.resolve()
    expect(getAllRules().join('')).toContain('.shell')
    expect(getAllRules().join('')).not.toContain('.abandoned')
  })
  other.runInAsyncScope(() => {
    updateRules('abandoned', ['.abandoned { color: green }'])
    expect(getAllRules().join('')).toContain('.abandoned')
    expect(getAllRules().join('')).not.toContain('.shell')
  })
  await rendering
  expect(getAllRules().join('')).not.toContain('.abandoned')
})
test('server mutation ignores a named batch without a document', () => {
  expect(
    mutateThemes({
      themes: [{ name: 'dark', theme: { color: 'red' } }],
      batch: 'preview',
    })
  ).toEqual({ themes: {}, themesRaw: {}, cssRules: [] })
})
