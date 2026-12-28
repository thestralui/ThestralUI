import { expect, test } from 'vitest'

import { extractForNative } from './lib/extract'

const source = `
  import { Separator } from 'thestralui/separator'
  export function Test() {
    return <Separator width={100} />
  }
`

const options = {
  options: {
    components: ['thestralui/separator'],
  },
}

test('a styled component subpath lowers on native', async () => {
  const output = await extractForNative(source, options)

  expect(output.diagnostics).toEqual([])
  expect(output.stats).toMatchObject({
    found: 1,
    lowered: 1,
    flattened: 1,
    bailed: 0,
  })
})

test('only a native opt-in retains the runtime host', async () => {
  const native = await extractForNative(
    source.replace('<Separator ', '<Separator native '),
    options
  )
  expect(native.stats).toMatchObject({ found: 1, flattened: 0, bailed: 1 })
  expect(native.diagnostics[0]?.message).toContain('native prop')
  const drawn = await extractForNative(
    source.replace('<Separator ', '<Separator native={false} '),
    options
  )
  expect(drawn.stats).toMatchObject({ found: 1, flattened: 1, bailed: 0 })
})
