// @vitest-environment node
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { AsyncResource } from 'node:async_hooks'
import { setTimeout as delay } from 'node:timers/promises'
import { expect, test } from 'vitest'
import { createThestralUI, withCSSRequest } from 'thestralui/styling'
import {
  getAllRules,
  updateRules,
} from '../../packages/thestralui/src/setup/styling/helpers/insertStyleRule'
import { mutateThemes } from '@thestralui/ui/styling/theme/_mutateTheme'

test('server setup leaves React and frame globals absent and supplies a cancelable clock', async () => {
  const { createFrontendViews } =
    await import('../../packages/thestralui/src/setup/styling/internal-runtime')
  createThestralUI(getDefaultThestralUIConfig('web'))
  for (const key of ['React', 'requestAnimationFrame', 'cancelAnimationFrame']) {
    expect(Object.hasOwn(globalThis, key)).toBe(false)
  }
  const host = createFrontendViews('host')
  let canceled = false
  const pending = host.requestFrame(() => {
    canceled = true
  })
  host.cancelFrame(pending)
  const time = await new Promise<number>((resolve) => {
    host.requestFrame(resolve)
  })
  expect(Number.isFinite(time)).toBe(true)
  expect(canceled).toBe(false)
})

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
      expect(extract()).toBe('.late {}')
      return css
    })
  expect(await Promise.all([stream('one'), stream('two')])).toEqual([
    '.one { color: green }',
    '.two { color: green }',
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

test('interleaved SSR streams reuse an uncompiled rule id without sharing its CSS or nonce', async () => {
  const { Suspense, use } = await import('react')
  const { renderToReadableStream } = await import('react-dom/server')
  const { getStyleTags, setNonce } = await import('thestralui/styling')
  const config = createThestralUI(getDefaultThestralUIConfig('web'))
  const id = '_shared_stream'
  const open = (color: string, nonce: string) =>
    withCSSRequest(async () => {
      const pending = Promise.withResolvers<void>()
      const rule = '.' + id + '{color:' + color + '}'
      setNonce(nonce)
      function Style({ late = false }: { late?: boolean }) {
        if (late) use(pending.promise)
        updateRules(id, [rule])
        return getStyleTags([['color', color, id, undefined, [rule]]])
      }
      const stream = await renderToReadableStream(
        <main>
          <Style />
          <Suspense fallback={<span>pending</span>}>
            <Style late />
          </Suspense>
        </main>
      )
      // Observe a real shell before opening the sibling or releasing suspense.
      // React can otherwise coalesce both renders into a single response.
      const [head, body] = stream.tee()
      const reader = head.getReader()
      const chunk = await reader.read()
      void reader.cancel()
      expect(new TextDecoder().decode(chunk.value)).toContain('pending')
      const html = new Response(body).text()
      const extract = () => config.getNewCSS({ exclude: 'design-system' })
      const shell = extract()
      const result = stream.allReady.then(async () => ({
        html: await html,
        shell,
        tail: extract(),
        rules: getAllRules(),
      }))
      return { release: pending.resolve, result, rule, nonce }
    })

  const first = await open('red', 'first-request')
  const second = await open('blue', 'second-request')
  second.release()
  await second.result
  first.release()
  for (const [own, other] of [
    [first, second],
    [second, first],
  ]) {
    const { html, shell, tail, rules } = await own.result
    expect(shell).toBe(own.rule)
    expect(tail).toBe('')
    expect(rules).toEqual([own.rule])
    expect(html).toContain('pending')
    expect(
      html.split('<style nonce="' + own.nonce + '">' + own.rule + '</style>')
    ).toHaveLength(3)
    expect(html).not.toContain(other.nonce)
    expect(html).not.toContain(other.rule)
  }
})
