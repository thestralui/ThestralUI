// an explicit undefined caller prop is absent (mergeProps treats it like React
// defaultProps do), and must never disturb neighbours either. flex shares an
// atomic slot with flexDirection and flexWrap, so <XStack flex={undefined}>
// must keep the styled row instead of dropping the whole slot

import { splitFixtureStyles } from './utils'
import { beforeAll, expect, test } from 'vitest'
import config from '@thestralui/test-config'
import { View, createThestralUI, styled } from 'thestralui/styling'

beforeAll(() => {
  createThestralUI(config.getDefaultThestralUIConfig() as any)
})

const Row = styled(View, { flexDirection: 'row' })

const split = (props: Record<string, any>) =>
  splitFixtureStyles(
    props,
    Row.staticConfig,
    undefined as any,
    'light',
    { unmounted: false } as any,
    { isAnimated: false, noClass: false, resolveValues: 'auto' } as any
  )

test('flex={undefined} keeps the styled flexDirection', () => {
  const plain = split({ gap: 7 })
  const withUndefinedFlex = split({ gap: 7, flex: undefined })
  expect(plain.classNames.flex).toBeTruthy()
  expect(withUndefinedFlex.classNames.flex).toBe(plain.classNames.flex)
})
