import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { Accordion } from '@thestralui/accordion'
import { render, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('horizontal navigation uses a row layout', async () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single" orientation="horizontal" testID="row" disableClassName />
    </ThestralUIProvider>
  )
  await waitFor(() => expect(page.getByTestId('row').style.flexDirection).toBe('row'))
})
