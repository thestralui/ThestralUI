import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import type { Ref } from 'react'
import { act, create } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'
import { FastList } from '../fast-list/src/FastList.native'

const { scrollToEnd } = vi.hoisted(() => ({ scrollToEnd: vi.fn() }))

vi.mock('react-native', async (load) => {
  const rn = await load<typeof import('react-native')>()
  return {
    ...rn,
    Platform: { ...rn.Platform, OS: 'android' },
    I18nManager: { isRTL: false },
    AccessibilityInfo: {
      addEventListener: () => ({ remove() {} }),
      isScreenReaderEnabled: async () => false,
    },
  }
})

vi.mock('@legendapp/list/react-native', async () => {
  const { useLayoutEffect, useImperativeHandle, useRef } = await import('react')
  const ports = { getNativeScrollRef: () => ({ scrollToEnd }) }
  return {
    LegendList(props: {
      ref: Ref<typeof ports>
      onLoad?: (event: { elapsedTimeInMs: number }) => void
    }) {
      // Android can complete the child layout before the parent's ref is attached.
      const initialLoad = useRef(props.onLoad)
      useLayoutEffect(() => initialLoad.current?.({ elapsedTimeInMs: 5 }), [])
      useImperativeHandle(props.ref, () => ports, [])
      return null
    },
  }
})

test('an RTL pager aligns the measured first page when its child loads before the parent layout', async () => {
  let tree!: ReturnType<typeof create>
  const config = createThestralUI(getDefaultThestralUIConfig('native'))
  await act(async () => {
    tree = create(
      <ThestralUIProvider config={config} defaultTheme="light">
        <FastList
          horizontal
          dir="rtl"
          snapToInterval={390}
          data={['first', 'next', 'last']}
          getFixedItemSize={() => 390}
          renderItem={() => null}
        />
      </ThestralUIProvider>
    )
  })
  await vi.waitFor(() =>
    expect(scrollToEnd).toHaveBeenCalledExactlyOnceWith({ animated: false })
  )
  await act(async () => tree.unmount())
})
