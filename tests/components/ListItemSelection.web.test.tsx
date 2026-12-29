import { defaultConfig } from '@thestralui/config/v6'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, styled, ThestralUIProvider } from '@thestralui/core'
import { fireEvent, render } from '@testing-library/react'
import { useState } from 'react'
import { ListItem } from 'thestralui'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

test('selectable menu rows reserve one accessory and change their visible and accessible check together', () => {
  function Menu() {
    const [active, setActive] = useState('Favourites')
    return (
      <ul role="menu">
        {['Favourites', 'Weekend'].map((name) => (
          <ListItem
            key={name}
            title={name}
            render={name === 'Weekend' ? 'div' : 'li'}
            role="menuitemcheckbox"
            checked={active === name}
            onPress={() => setActive(name)}
          />
        ))}
      </ul>
    )
  }
  const page = render(
    <ThestralUIProvider config={config}>
      <Menu />
    </ThestralUIProvider>
  )
  try {
    const first = page.getByRole('menuitemcheckbox', {
      name: 'Favourites',
      checked: true,
    })
    const second = page.getByRole('menuitemcheckbox', { name: 'Weekend', checked: false })
    expect(first.querySelector('[data-testid="symbol-check"]')).not.toBeNull()
    expect(second.querySelector('[data-testid="symbol-check"]')).toBeNull()
    expect(first.tagName).toBe('LI')
    expect(second.tagName).toBe('DIV')
    for (const option of [first, second]) {
      expect(option.tabIndex).toBe(0)
      option.focus()
      expect(document.activeElement).toBe(option)
    }
    fireEvent.keyDown(second, { key: 'Enter' })
    expect(page.getByRole('menuitemcheckbox', { checked: true })).toBe(second)
    expect(first.querySelector('[data-testid="symbol-check"]')).toBeNull()
    expect(second.querySelector('[data-testid="symbol-check"]')).not.toBeNull()
    first.focus()
    fireEvent.keyDown(first, { key: ' ' })
    expect(page.getByRole('menuitemcheckbox', { checked: true })).toBe(first)
  } finally {
    page.unmount()
  }
})

test('presentation rows keep their resting paint while actionable rows retain pointer feedback', () => {
  const Heading = styled(ListItem.Frame, {
    render: 'div',
    role: 'presentation',
    backgroundColor: 'transparent',
    size: false,
  })
  const page = render(
    <ThestralUIProvider config={config}>
      <Heading data-testid="heading">
        <button type="button">See all</button>
      </Heading>
      <ListItem.Frame render="div" role="button" data-testid="action" onPress={() => {}}>
        Read reviews
      </ListItem.Frame>
    </ThestralUIProvider>
  )
  try {
    const hasFeedback = (element: HTMLElement, state: string) =>
      [...document.styleSheets].some((sheet) =>
        [...sheet.cssRules].some((rule) =>
          [...element.classList].some((name) =>
            rule.cssText.includes('.' + name + ':where(:' + state + ')')
          )
        )
      )
    const heading = page.getByTestId('heading')
    const action = page.getByTestId('action')
    for (const state of ['hover', 'active']) {
      expect(hasFeedback(action, state), state).toBe(true)
      expect(hasFeedback(heading, state), state).toBe(false)
    }
    expect(heading.contains(page.getByRole('button', { name: 'See all' }))).toBe(true)
  } finally {
    page.unmount()
  }
})

test('ordinary list actions accept Enter and Space and leave static and disabled rows out of tab order', () => {
  const press = vi.fn()
  const view = render(
    <ThestralUIProvider config={config}>
      <ListItem title="Save" onPress={press} />
      <ListItem title="Disabled" onPress={press} disabled />
      <ListItem title="Static" />
    </ThestralUIProvider>
  )
  const action = view.getByRole('button', { name: 'Save' })
  expect(action.tabIndex).toBe(0)
  expect(view.getByRole('listitem').tabIndex).toBe(-1)
  expect(view.getByRole('button', { name: 'Disabled' }).tabIndex).toBe(-1)
  for (const key of ['Enter', ' ']) {
    fireEvent.keyDown(action, { key })
    fireEvent.keyDown(action, { key, repeat: true })
  }
  expect(press).toHaveBeenCalledTimes(2)
})

test('conditional active state keeps the inactive row hover on web', () => {
  const darkOnly: Record<string, boolean> = { dark: true }
  const config = createThestralUI(defaultConfig)
  const page = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <ListItem.Frame
        testID="inactive"
        active={false}
        disableClassName
        forceStyle="hover"
      />
      <ListItem.Frame testID="active" active disableClassName forceStyle="hover" />
      <ListItem.Frame
        testID="web-off"
        active={{ default: true, web: false }}
        disableClassName
        forceStyle="hover"
      />
      <ListItem.Frame
        testID="web-on"
        active={{ default: false, web: true }}
        disableClassName
        forceStyle="hover"
      />
      <ListItem.Frame
        testID="no-match"
        active={darkOnly}
        disableClassName
        forceStyle="hover"
      />
    </ThestralUIProvider>
  )
  const hover = (id: string) => page.getByTestId(id).style.backgroundColor
  expect(hover('inactive')).toBeTruthy()
  expect(hover('inactive')).not.toEqual(hover('active'))
  expect(hover('web-off')).toEqual(hover('inactive'))
  expect(hover('web-on')).toEqual(hover('active'))
  expect(hover('no-match')).toEqual(hover('inactive'))
})
