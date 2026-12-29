import { expect, test } from 'vitest'

import { isClauseObject } from '../../../../devtools/compiler/static/src/helpers/isClauseObject'

const registry = new Map([
  ['lg', 'media'],
  ['press', 'pseudo'],
])

test('recognizes an inherited first clause without evaluating its payload', () => {
  const prototype = Object.defineProperty({}, 'lg:press', {
    enumerable: true,
    get() {
      throw Error('classification must not resolve the style')
    },
  })
  const clauses = Object.create(prototype)
  expect(isClauseObject(clauses, registry)).toBe(true)
  clauses.width = 8
  expect(isClauseObject(clauses, registry)).toBe(false)
  clauses.default = 10
  expect(isClauseObject(clauses, registry)).toBe(true)
})

test('keeps empty, unknown and structured keys out of the modifier registry', () => {
  for (const value of [{}, { '': 0 }, { 'lg:missing': 0 }, { width: 0, press: 1 }]) {
    expect(isClauseObject(value, registry)).toBe(false)
  }
})
