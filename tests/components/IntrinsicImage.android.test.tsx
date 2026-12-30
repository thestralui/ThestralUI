import { act, render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Image } from '@thestralui/ui/components/media/image/index'
import { Image as Host } from 'react-native'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test('an oversized image keeps its intrinsic size inside the clipped frame with objectFit none', () => {
  const onLoad = vi.fn()
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Image src="a" width={100} height={60} objectFit="none" onLoad={onLoad} />
    </ThestralUIProvider>
  )
  const host = view.UNSAFE_getByType(Host)
  act(() => host.props.onLoad({ nativeEvent: { source: { width: 400, height: 240 } } }))
  expect(host.props.style).toMatchObject({ width: 400, height: 240 })
  expect(onLoad).toHaveBeenCalledOnce()
  let frame = host.parent
  while (frame && typeof frame.type !== 'string') frame = frame.parent
  expect(frame?.props.style).toMatchObject({ width: 100, height: 60, overflow: 'hidden' })
})
