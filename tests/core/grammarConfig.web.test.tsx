process.env.THESTRALUI_TARGET = 'web'

import { expect, test } from 'vitest'

import config from '@thestralui/test-config'
import { createThestralUI } from 'thestralui/styling'
import { getConfigRevisionSnapshot } from '@thestralui/ui/styling/grammarConfig'

test('config revisions are stable and content-derived', () => {
  const base = config.getDefaultThestralUIConfig()
  const current = createThestralUI(base)
  const first = getConfigRevisionSnapshot(current)
  expect(getConfigRevisionSnapshot(current)).toEqual(first)

  const changed = createThestralUI({
    ...base,
    tokens: {
      ...base.tokens,
      space: { ...base.tokens.space, brandNew: 123 },
    },
  })
  expect(getConfigRevisionSnapshot(changed).revision).not.toBe(first.revision)
})
