import { expect, test } from 'vitest'

import { extractForWeb } from './lib/extract'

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

test('a styled component subpath lowers on web', async () => {
  const output = await extractForWeb(source, options)

  expect(output.diagnostics).toEqual([])
  expect(output.stats).toMatchObject({
    found: 1,
    lowered: 1,
    flattened: 1,
    bailed: 0,
  })
})
