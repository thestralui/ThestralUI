process.env.THESTRALUI_TARGET = 'native'

import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import {
  createStyledHOC,
  ThestralUIProvider,
  View,
  createThestralUI,
  styled,
} from 'thestralui/styling'
import { render } from '@testing-library/react-native'
import { View as NativeView } from 'react-native'
import type { ComponentPropsWithoutRef } from 'react'
import { expect, test } from 'vitest'

// regression: styled HOCs pass data-disable-theme to the inner component of
// every styled HOC. on native that flag must be IGNORED because honoring it
// skips the theme subscription, and since components are React.memo'd nothing
// re-renders the leaf on theme change, leaving resolved token colors stale.
// (web is safe via CSS variables.) guards the native branch of disableThemeProp
// in createComponent.

const config = createThestralUI(getDefaultThestralUIConfig('native'))

const Custom = createStyledHOC(View, (props, ref) => <View ref={ref} {...props} />)

const findStyleValue = (node: any, key: string): any => {
  if (!node) return undefined
  const styles = Array.isArray(node.props?.style) ? node.props.style : [node.props?.style]
  for (const s of styles.flat(Infinity)) {
    if (s && key in s) return s[key]
  }
  for (const child of node.children || []) {
    const found = findStyleValue(child, key)
    if (found !== undefined) return found
  }
  return undefined
}

test('styled HOC leaf updates token color on theme switch (native)', () => {
  const ui = (theme: string) => (
    <ThestralUIProvider config={config} defaultTheme={theme}>
      <Custom backgroundColor="color" width={10} height={10} />
    </ThestralUIProvider>
  )
  const { rerender, toJSON } = render(ui('light'))
  const before = findStyleValue(toJSON(), 'backgroundColor')
  rerender(ui('dark'))
  const after = findStyleValue(toJSON(), 'backgroundColor')
  expect(before).toBeTruthy()
  expect(after).toBeTruthy()
  expect(after).not.toBe(before)
})

test('nested styled HOC resolves a native state-string before the host leaf', () => {
  const NativeLeaf = createStyledHOC(
    View,
    (props: ComponentPropsWithoutRef<typeof NativeView>, ref) => (
      <NativeView
        {...props}
        ref={(node) => {
          if (typeof ref === 'function') return ref(node)
          if (ref) ref.current = node
        }}
      />
    )
  )
  const Skin = styled(NativeLeaf, {})
  const AppSkin = styled(Skin, {
    opacity: '1 enter:0 exit:0',
  })

  const { UNSAFE_getByType } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <AppSkin testID="leaf" />
    </ThestralUIProvider>
  )

  expect(UNSAFE_getByType(NativeView).props).toMatchObject({
    style: { opacity: 1 },
  })
})
