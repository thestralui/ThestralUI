import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Accordion } from '@thestralui/ui/components/data-display/accordion/index'
import { render, waitFor, fireEvent } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

test('opening a panel measures it in horizontal flow so it contributes intrinsic width', async () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single" alignSelf="flex-start">
        <Accordion.Item value="a">
          <Accordion.Trigger>FAQ</Accordion.Trigger>
          <Accordion.HeightAnimator testID="measure">
            <Accordion.Content>A wide panel label</Accordion.Content>
          </Accordion.HeightAnimator>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  fireEvent.click(page.getByText('FAQ'))
  const body = page.getByTestId('measure').firstElementChild!
  await waitFor(() => expect(getComputedStyle(body).position).not.toBe('absolute'))
})
test('the open resting panel lets a focus ring extend outside its frame', async () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <Accordion type="single" defaultValue="item">
        <Accordion.Item value="item">
          <Accordion.HeightAnimator testID="open-panel" disableClassName>
            <Accordion.Content>
              <button type="button">Focus</button>
            </Accordion.Content>
          </Accordion.HeightAnimator>
        </Accordion.Item>
      </Accordion>
    </ThestralUIProvider>
  )
  const panel = page.getByTestId('open-panel')
  await waitFor(() => expect(panel.style.minHeight).toBe('0px'))
  expect(getComputedStyle(panel).overflow).not.toBe('hidden')
})
