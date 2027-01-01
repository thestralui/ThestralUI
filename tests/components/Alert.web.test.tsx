import '@testing-library/jest-dom'

import { Alert, type AlertProps } from '@thestralui/private-ui/alert'
import { defaultConfig } from 'thestralui/presets/v6'
import { createThestralUI, ThestralUIProvider, useThemeName } from 'thestralui/styling'
import { fireEvent, render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'

const config = createThestralUI(defaultConfig)

function banner(props: AlertProps) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Alert {...props} />
    </ThestralUIProvider>
  )
}

test('updates the live message and lets the caller choose its urgency', () => {
  const app = render(banner({ title: 'Saving' }))
  const status = app.getByRole('status')
  expect(status).toHaveAttribute('aria-atomic', 'true')
  expect(status).toHaveTextContent('Saving')
  expect(app.queryByRole('button')).toBeNull()

  app.rerender(banner({ variant: 'success', description: 'Saved' }))
  expect(app.getByRole('status')).toBe(status)
  expect(status).toHaveTextContent('Saved')
  expect(app.queryByText('Saving')).toBeNull()
  for (const variant of ['warning', 'danger'] as const) {
    app.rerender(banner({ variant, title: 'Connection lost' }))
    expect(app.getByRole('alert')).toHaveTextContent('Connection lost')
  }
  app.rerender(banner({ variant: 'danger', role: 'status', title: 'Trying again' }))
  expect(app.getByRole('status')).toHaveTextContent('Trying again')
})

test('keeps the action independent and dismisses without submitting the surrounding form', () => {
  const onAction = vi.fn()
  const onDismiss = vi.fn()
  const onSubmit = vi.fn((event) => event.preventDefault())
  const app = render(
    <form onSubmit={onSubmit}>
      {banner({
        title: 'Unsaved changes',
        description: 'You can try again.',
        icon: <span role="img" aria-label="Warning symbol" />,
        action: (
          <button type="button" onClick={onAction}>
            Retry
          </button>
        ),
        onDismiss,
        dismissLabel: 'Hide warning',
      })}
    </form>
  )
  expect(app.queryByRole('img')).toBeNull()
  expect(app.getByText('You can try again.')).toBeVisible()
  fireEvent.click(app.getByRole('button', { name: 'Retry' }))
  expect(onAction).toHaveBeenCalledTimes(1)
  expect(onDismiss).not.toHaveBeenCalled()
  const dismiss = app.getByRole('button', { name: 'Hide warning' })
  dismiss.focus()
  expect(dismiss).toHaveFocus()
  fireEvent.click(dismiss)
  expect(onDismiss).toHaveBeenCalledTimes(1)
  expect(onSubmit).not.toHaveBeenCalled()
  expect(app.queryByRole('status')).toBeNull()
})

test.each(['light', 'dark'] as const)(
  'alerts use %s variant themes with preset color fallbacks',
  (scheme) => {
    const themed = createThestralUI({
      ...defaultConfig,
      themes: {
        ...defaultConfig.themes,
        light_warning: { background: '#fff4dc', color: '#3c250c' },
        dark_warning: { background: '#372106', color: '#fff4dc' },
      },
    })
    function Palette({ id }: { id: string }) {
      return <span data-testid={id}>{useThemeName()}</span>
    }
    const view = render(
      <ThestralUIProvider config={themed} defaultTheme={scheme}>
        {(['info', 'success', 'danger', 'warning'] as const).map((variant) => (
          <Alert key={variant} variant={variant} action={<Palette id={variant} />} />
        ))}
        <Alert variant="warning" theme="red" action={<Palette id="override" />} />
      </ThestralUIProvider>
    )
    for (const [variant, hue] of [
      ['success', 'green'],
      ['info', 'accent'],
      ['danger', 'red'],
    ]) {
      expect.soft(view.getByTestId(variant).textContent).toBe(scheme + '_' + hue)
    }
    expect.soft(view.getByTestId('warning').textContent).toBe(scheme + '_warning')
    expect(view.getByTestId('override').textContent).toBe(scheme + '_red')
    view.rerender(
      <ThestralUIProvider config={config} defaultTheme={scheme}>
        <Alert variant="warning" action={<Palette id="default" />} />
      </ThestralUIProvider>
    )
    expect(view.getByTestId('default').textContent).toBe(scheme + '_yellow')
  }
)
