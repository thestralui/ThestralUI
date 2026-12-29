import { render } from '@testing-library/react'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { ZStack } from '@thestralui/ui/components/layout/stack/index'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

test('a stacked badge leaves the rest of the underlying button clickable', () => {
  const screen = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <button type="button">Standalone</button>
      <ZStack>
        <button type="button">Photo</button>
        <button type="button">Save</button>
      </ZStack>
    </ThestralUIProvider>
  )
  const photo = screen.getByRole('button', { name: 'Photo' })
  const badge = screen.getByRole('button', { name: 'Save' })
  const layer = badge.parentElement!
  expect(layer.parentElement).toBe(photo.parentElement)
  expect(getComputedStyle(layer).position).toBe('absolute')
  expect(getComputedStyle(layer).pointerEvents).toBe('none')
  expect(getComputedStyle(badge).pointerEvents).toBe('auto')
  const standalone = screen.getByRole('button', { name: 'Standalone' })
  expect(getComputedStyle(photo).pointerEvents).toBe(
    getComputedStyle(standalone).pointerEvents
  )
})
