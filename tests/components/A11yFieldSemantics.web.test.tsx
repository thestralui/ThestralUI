import '@testing-library/jest-dom'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { cleanup, render } from '@testing-library/react'
import { Button, Checkbox, RadioGroup, Switch } from 'thestralui'
import { afterEach, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

test('required controls expose required on the accessible widget', () => {
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Checkbox aria-label="必須" required />
      <Switch aria-label="承認" required />
      <RadioGroup aria-label="اللون" required defaultValue="red">
        <RadioGroup.Item aria-label="أحمر" value="red" />
      </RadioGroup>
    </ThestralUIProvider>
  )
  expect(view.getByRole('checkbox', { name: '必須' })).toHaveAttribute(
    'aria-required',
    'true'
  )
  expect(view.getByRole('switch', { name: '承認' })).toHaveAttribute(
    'aria-required',
    'true'
  )
  expect(view.getByRole('radiogroup', { name: 'اللون' })).toHaveAttribute(
    'aria-required',
    'true'
  )
  expect(view.getByRole('radio', { name: 'أحمر' })).toHaveAttribute(
    'aria-required',
    'true'
  )
})

test('warns when an icon-only button has no accessible label', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const icon = <svg aria-hidden="true" />
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Button icon={icon} aria-label="編集" />
    </ThestralUIProvider>
  )
  expect(view.getByRole('button', { name: '編集' })).toBeVisible()
  expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('icon-only Button'))
  view.rerender(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Button icon={icon} />
    </ThestralUIProvider>
  )
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('icon-only Button'))
})

test('distinguishes an externally labeled icon button from an ID or a blank label', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const icon = <svg aria-hidden="true" />
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <label htmlFor="edit">編集</label>
      <Button id="edit" icon={icon} />
    </ThestralUIProvider>
  )
  expect(view.getByRole('button', { name: '編集' })).toBeVisible()
  expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('icon-only Button'))
  view.rerender(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Button id="id-only" icon={icon} />
      <Button icon={icon} aria-label=" " title="" />
    </ThestralUIProvider>
  )
  expect(view.getAllByRole('button', { name: '' })).toHaveLength(2)
  expect(
    warn.mock.calls.filter(([message]) => String(message).includes('icon-only Button'))
  ).toHaveLength(2)
})
