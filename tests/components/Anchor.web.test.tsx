import { render } from '@testing-library/react'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider } from 'thestralui/styling'
import { Anchor } from 'thestralui'
import { expect, test } from 'vitest'

test('anchors with neither destination nor action do not advertise links', () => {
  const page = render(
    <ThestralUIProvider config={createThestralUI(defaultConfig)}>
      <Anchor>Section</Anchor>
      <Anchor href="/">Home</Anchor>
      <Anchor onPress={() => {}}>Action</Anchor>
    </ThestralUIProvider>
  )
  expect(page.getAllByRole('link').map((node) => node.textContent)).toEqual([
    'Home',
    'Action',
  ])
})
