import { createRequire } from 'node:module'
import { runInNewContext } from 'node:vm'
import { decodedMappings, encodedMap, TraceMap } from '@jridgewell/trace-mapping'
import { expect, test } from 'vitest'

const minify = createRequire(import.meta.url)('../src/islandMinifier.cjs')

test('island mappings stay inside the generated module when a pure factory is inlined', async () => {
  const code =
    '__d(function(g,r,i,a,m,e,d){"use strict";function createToast(){const toastFunction=message("default")}const toast=/* @__PURE__ */createToast();e.toast=toast;});'
  const filename = 'toast.js'
  const map = encodedMap(
    new TraceMap({
      version: 3,
      file: filename,
      names: [],
      sources: [filename],
      mappings: [
        Array.from(code, (_, i) => [i, 0, 0, i] as [number, number, number, number]),
      ],
    })
  )
  const result = await minify({ code, filename, map, config: {}, reserved: [] })
  const lines = result.code.split(/\r\n?|\n|\u2028|\u2029/)
  const trace = new TraceMap(result.map)
  expect(trace.sources).toEqual([filename])
  const mappings = decodedMappings(trace)
  expect(mappings[0].length).toBeGreaterThan(1)
  for (const [index, line] of mappings.entries()) {
    let previous = 0
    for (const [column] of line) {
      expect(column).toBeGreaterThanOrEqual(previous)
      expect(column).toBeLessThanOrEqual(lines[index].length)
      previous = column
    }
  }

  const calls: string[] = []
  const exports = {}
  runInNewContext(result.code, {
    __d: (factory: (...args: unknown[]) => void) =>
      factory(null, null, null, null, null, exports, null),
    message: (value: string) => calls.push(value),
  })
  expect(calls).toEqual(['default'])
  expect(exports).toStrictEqual({ toast: undefined })
})
