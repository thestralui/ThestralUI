import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { Menu } from '@thestralui/ui/components/overlays/menu/index'
import { render } from '@testing-library/react'
import React from 'react'
import { describe, expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

describe('menu content without an explicit Menu.Portal', () => {
  test('renders the trigger and the content', () => {
    render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <Menu open>
          <Menu.Trigger>
            <span data-testid="menu-trigger" />
          </Menu.Trigger>
          <Menu.Content>
            <span data-testid="menu-content-child" />
          </Menu.Content>
        </Menu>
      </ThestralUIProvider>
    )
    expect(document.querySelector('[data-testid="menu-trigger"]')).toBeTruthy()
    expect(document.querySelector('[data-testid="menu-content-child"]')).toBeTruthy()
  })
})
