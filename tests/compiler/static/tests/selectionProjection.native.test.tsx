import { test, expect } from 'vitest'
import { extractForNative } from './lib/extract'
test.each([
  ['text', true],
  ['none', false],
] as const)(
  'native compiler preserves selection for userSelect=%s',
  async (userSelect, selectable) => {
    const result = await extractForNative(`import { Text } from 'thestralui/styling'
 export function Read(){return <Text userSelect="${userSelect}">Read</Text>}`)
    expect(result.stats).toMatchObject({ flattened: 1, bailed: 0 })
    expect(result.code).toContain(`selectable={${selectable}}`)
  }
)
