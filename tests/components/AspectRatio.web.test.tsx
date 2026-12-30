import '@testing-library/jest-dom'

import { AspectRatio } from '@thestralui/private-ui/aspect-ratio'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { render } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('keeps child semantics and forwards an explicit role, label and ref to the frame', () => {
  let frame: unknown
  const { getByRole, getByTestId } = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <AspectRatio testID="layout">
        <button type="button">Play</button>
      </AspectRatio>
      <AspectRatio
        role="group"
        aria-label="Previews"
        ref={(node) => {
          frame = node
        }}
      />
    </ThestralUIProvider>
  )
  const layout = getByTestId('layout')
  expect(layout).not.toHaveAttribute('role')
  expect(layout).toContainElement(getByRole('button', { name: 'Play' }))
  expect(getByRole('group', { name: 'Previews' })).toBe(frame)
})
