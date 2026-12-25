import { styled, View } from '@thestralui/core'
import { createSwitch } from '@thestralui/switch'
import { expect, test } from 'vitest'
test('creating a switch leaves the shared frame and thumb contexts intact', () => {
  const Frame = styled(View, {})
  const Thumb = styled(View, {})
  const frame = Frame.staticConfig.context
  const thumb = Thumb.staticConfig.context
  const Custom = createSwitch({ Frame, Thumb })
  expect(Custom).toBeDefined()
  expect(Frame.staticConfig.context).toBe(frame)
  expect(Thumb.staticConfig.context).toBe(thumb)
})
