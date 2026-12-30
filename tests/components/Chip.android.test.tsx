import { act, render } from '@testing-library/react-native'
import { Chip } from '@thestralui/private-ui/chip'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { expect, test, vi } from 'vitest'

test('a Material filter keeps its disclosure in the chip and updates selected state', () => {
  const change = vi.fn()
  const app = render(
    <ThestralUIProvider config={createThestralUI(getDefaultThestralUIConfig('native'))}>
      <Chip native disclosure onSelectedChange={change}>
        Trips
      </Chip>
    </ThestralUIProvider>
  )
  const filter = app.UNSAFE_root.findByType('MaterialActionView' as never)
  expect(filter.props.configuration).toMatchObject({
    title: 'Trips',
    filterChip: true,
    imagePlacement: 'trailing',
    systemImage: 'chevron.down',
    selected: false,
  })
  act(() => filter.props.onActivate())
  expect(change).toHaveBeenCalledExactlyOnceWith(true)
  expect(filter.props.configuration.selected).toBe(true)
})
