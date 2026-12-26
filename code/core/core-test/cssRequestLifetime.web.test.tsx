// @vitest-environment node
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { AsyncResource } from 'node:async_hooks'
import { setTimeout as delay } from 'node:timers/promises'
import { expect, test } from 'vitest'
import { createThestralUI, withCSSRequest } from '../web/src'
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

test('parallel React DOM streams keep independent rules and incremental extraction across awaits', async () => {
  const config = createThestralUI(getDefaultThestralUIConfig('web'))
  const { renderToReadableStream } = await import('react-dom/server')
  const extract = () => config.getNewCSS({ exclude: 'design-system' })
  function Rule({ name }: { name: string }) {
    updateRules(name, ['.' + name + ' { color: green }'])
    return <span>{name}</span>
  }

  updateRules('parent', ['.parent {}'])
  const stream = (name: string) =>
    withCSSRequest(async () => {
      const response = await renderToReadableStream(<Rule name={name} />)
      await response.allReady
      await new Response(response).text()
      const css = extract()
      expect(extract()).toBe('')
      updateRules('late', ['.late {}'])
      expect(extract()).toBe('@layer thestralui {\n.late {}\n}')
      return css
    })
  expect(await Promise.all([stream('one'), stream('two')])).toEqual([
    '@layer thestralui {\n.one { color: green }\n}',
    '@layer thestralui {\n.two { color: green }\n}',
  ])
  expect(getAllRules().join('')).not.toContain('.late')
})

test('synchronous SSR requests discard abandoned and nested rules before a sibling render', () => {
  expect(() =>
    withCSSRequest(() => {
      updateRules('aborted', ['.aborted {}'])
      throw new Error('abort render')
    })
  ).toThrow('abort render')
  withCSSRequest(() => {
    expect(getAllRules()).toEqual([])
    updateRules('outer', ['.outer {}'])
    withCSSRequest(() => {
      updateRules('nested', ['.nested {}'])
      expect(getAllRules()).toEqual(['.nested {}'])
    })
    expect(getAllRules()).toEqual(['.outer {}'])
  })
})

test('unscoped writes inherited from startup cannot join sibling buffers or accumulate across turns', async () => {
  updateRules('startup', ['.startup {}'])
  const a = new AsyncResource('request')
  const b = new AsyncResource('request')
  a.runInAsyncScope(() => updateRules('a', ['.a {}']))
  b.runInAsyncScope(() => {
    updateRules('b', ['.b {}'])
    expect(getAllRules()).toEqual(['.b {}'])
  })
  expect(getAllRules()).toEqual(['.startup {}'])
  await delay(0)
  expect(getAllRules()).toEqual([])
})
