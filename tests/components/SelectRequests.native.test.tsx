import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Select } from '@thestralui/ui/components/forms/select/index'
import { useState } from 'react'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('native'))

test.each([true, false])(
  'controlled multiple Select combines one batch but forgets declined choices with native=%s',
  async (native) => {
    const change = vi.fn()
    let accept = false
    function Owner() {
      const [value, setValue] = useState<string[]>([])
      return (
        <Select
          native={native}
          multiple
          value={value}
          onValueChange={(next) => {
            change(next)
            if (accept) setValue(next)
          }}
        >
          <Select.Item value="lisbon" testID="lisbon">
            <Select.ItemText>Lisbon</Select.ItemText>
          </Select.Item>
          <Select.Item value="berlin" testID="berlin">
            <Select.ItemText>Berlin</Select.ItemText>
          </Select.Item>
        </Select>
      )
    }
    let tree!: ReactTestRenderer
    function choose(id: 'lisbon' | 'berlin') {
      if (native) {
        const choices = tree.root.findAll(
          (node) => typeof node.type === 'string' && node.props.configuration?.kind
        )
        choices[id === 'lisbon' ? 0 : 1].props.onInputChange({
          nativeEvent: { value: 'true' },
        })
      } else {
        const item = tree.root
          .findAll(
            (node) => node.props.testID === id && typeof node.props.onPress === 'function'
          )
          .at(-1)!
        item.props.onPress({})
      }
    }
    try {
      await act(async () => {
        tree = create(
          <ThestralUIProvider config={config}>
            <Owner />
          </ThestralUIProvider>
        )
      })
      await act(async () => choose('lisbon'))
      await act(async () => choose('berlin'))
      expect(change.mock.calls).toEqual([[['lisbon']], [['berlin']]])
      change.mockClear()
      accept = true
      await act(async () => {
        choose('lisbon')
        choose('berlin')
      })
      expect(change.mock.calls).toEqual([[['lisbon']], [['lisbon', 'berlin']]])
    } finally {
      await act(async () => tree?.unmount())
    }
  }
)
