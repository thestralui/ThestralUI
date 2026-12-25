import { useState } from 'react'
import { act } from 'react-test-renderer'
import { expect, test } from 'vitest'
import { a11y, loadSameStyle, nativeBlur, pressControl } from './glassNativeFixture'

test('switching Reduce Transparency preserves a draft inside the glass', async () => {
  const screen = await loadSameStyle(nativeBlur, 'light', 'regular', (Glass, View) => {
    function Draft() {
      const [saved, setSaved] = useState(false)
      return <View testID={saved ? 'draft' : 'empty'} onPress={() => setSaved(true)} />
    }
    return (
      <Glass>
        <Draft />
      </Glass>
    )
  })
  try {
    const child = screen.find('View').find((n) => n.props.testID === 'empty')!
    await pressControl(child)
    for (const reduce of [true, false]) {
      await act(async () => a11y.change(reduce))
      expect(screen.find('View').find((n) => n.props.testID === 'draft')).toBe(child)
    }
  } finally {
    await act(async () => screen.tree.unmount())
  }
})
