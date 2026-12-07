import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { Dismissable } from '@thestralui/dismissable'
import { fireEvent, render } from '@testing-library/react'
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

test('handles the first outside pointerdown after a layer opens during pointerdown', () => {
  const onOutside = vi.fn()
  function Fixture() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button type="button" onPointerDown={() => flushSync(() => setOpen(true))}>
          Open
        </button>
        <button type="button">Outside</button>
        {open && (
          <Dismissable onPointerDownOutside={onOutside}>
            <button type="button">Inside</button>
          </Dismissable>
        )}
      </>
    )
  }

  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Fixture />
    </ThestralUIProvider>
  )
  fireEvent.pointerDown(view.getByText('Open'), { pointerType: 'mouse' })
  fireEvent.pointerDown(view.getByText('Inside'), { pointerType: 'mouse' })
  expect(onOutside).toHaveBeenCalledTimes(0)
  fireEvent.pointerDown(view.getByText('Outside'), { pointerType: 'mouse' })
  expect(onOutside).toHaveBeenCalledTimes(1)
})
