import { Adapt } from '@thestralui/ui/components/overlays/adapt/index'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Dialog } from '@thestralui/ui/components/overlays/dialog/index'
import { Popover } from '@thestralui/ui/components/overlays/popover/index'
import { Sheet } from '@thestralui/ui/components/overlays/sheet/index'
import { render } from '@testing-library/react'
import { test, expect } from 'vitest'
const config = createThestralUI(getDefaultThestralUIConfig())
const target = (
  <Adapt when>
    <Sheet modal>
      <Sheet.Container>
        <Adapt.Contents />
      </Sheet.Container>
    </Sheet>
  </Adapt>
)
test('the destination Sheet inherits Dialog labels and description references', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Dialog open>
        {target}
        <Dialog.Content aria-label="Settings">
          <Dialog.Title>Preferences</Dialog.Title>
          <Dialog.Description>Edit shortcuts</Dialog.Description>
        </Dialog.Content>
      </Dialog>
    </ThestralUIProvider>
  )
  const panel = page.getByText('Edit shortcuts').closest('[role="dialog"]')!
  expect(panel.getAttribute('aria-label')).toBe('Settings')
  expect(panel.getAttribute('aria-labelledby')).toBe(page.getByText('Preferences').id)
  expect(panel.getAttribute('aria-describedby')).toBe(page.getByText('Edit shortcuts').id)
})
test('a destination Sheet carries Popover.Content identity, role and name', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Popover open>
        {target}
        <Popover.Content role="alertdialog" aria-label="Choices" id="options">
          <span>Options</span>
        </Popover.Content>
      </Popover>
    </ThestralUIProvider>
  )
  const panel = page.getByText('Options').closest('[role="alertdialog"]')
  expect(panel?.id).toBe('options')
  expect(panel?.getAttribute('aria-label')).toBe('Choices')
})
