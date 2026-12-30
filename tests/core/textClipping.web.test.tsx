import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { beforeAll, expect, test } from 'vitest'
import { createThestralUI, Text } from 'thestralui/styling'
import { simplifiedGetSplitStyles } from './utils'

beforeAll(() => createThestralUI(getDefaultThestralUIConfig()))

test.each([{ ellipsis: true }, { numberOfLines: 1 }])(
  'single-line text creates an inline clipping box (%j)',
  (props) => {
    const { style } = simplifiedGetSplitStyles(Text, props, { noClass: true })
    expect(style).toMatchObject({
      display: 'inline-block',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    })
  }
)

test.each([
  { numberOfLines: 2, ellipsis: true },
  { ellipsis: true, numberOfLines: 2 },
])('explicit line limits take priority over ellipsis (%j)', (props) => {
  const { style } = simplifiedGetSplitStyles(Text, props, { noClass: true })
  expect(style).toMatchObject({
    display: '-webkit-box',
    whiteSpace: 'normal',
    WebkitLineClamp: 2,
    overflow: 'hidden',
  })
})
