import { render } from '@testing-library/react-native'
import {
  FloatingDelayGroup,
  useDelayGroup,
  useDelayGroupContext,
} from '../../packages/thestralui/src/setup/positioning/index'
import { useEffect } from 'react'
import { expect, test, vi } from 'vitest'

test('opening another native delay group member respects the current owner', () => {
  const onOpenChange = vi.fn()
  function Member({ open }: { open: boolean }) {
    const { setCurrentId } = useDelayGroupContext()
    useEffect(() => setCurrentId('first'), [setCurrentId])
    useDelayGroup(
      {
        open,
        onOpenChange,
        refs: {
          reference: { current: null },
          floating: { current: null },
          domReference: { current: null },
        },
        elements: { reference: null, floating: null, domReference: null },
        dataRef: { current: {} },
      },
      { id: 'second' }
    )
    return null
  }
  const renderGroup = (open: boolean) => (
    <FloatingDelayGroup delay={200}>
      <Member open={open} />
    </FloatingDelayGroup>
  )
  const screen = render(renderGroup(false))
  screen.rerender(renderGroup(true))
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
})
