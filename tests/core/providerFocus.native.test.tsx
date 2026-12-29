import { render } from '@testing-library/react-native'
import { expect, test, vi } from 'vitest'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import {
  ComponentContext,
  useConfiguration,
} from '@thestralui/ui/styling/ComponentContext'

test('a nested provider retains the focus notification from the enclosing control', () => {
  const config = createThestralUI({ themes: { light: { color: 'red' } } })
  const update = vi.fn()
  function Field() {
    useConfiguration().setParentFocusState?.({ focusWithin: true })
    return null
  }
  render(
    <ComponentContext.Provider setParentFocusState={update}>
      <ThestralUIProvider config={config}>
        <Field />
      </ThestralUIProvider>
    </ComponentContext.Provider>
  )
  expect(update).toHaveBeenCalledWith({ focusWithin: true })
})
