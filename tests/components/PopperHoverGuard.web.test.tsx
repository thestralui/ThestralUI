import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { PopperAnchor, PopperProviderSlow } from 'thestralui/unstyled'
import { Tooltip } from '@thestralui/ui/components/overlays/tooltip/index'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

afterEach(cleanup)

test('a controlled tooltip cancels its hover delay without requesting a close', () => {
  const onOpenChange = vi.fn()
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Tooltip open={false} delay={{ open: 1000, close: 0 }} onOpenChange={onOpenChange}>
        <Tooltip.Trigger asChild>
          <button type="button">Details</button>
        </Tooltip.Trigger>
        <Tooltip.Content>Hint</Tooltip.Content>
      </Tooltip>
    </ThestralUIProvider>
  )
  const trigger = view.getByRole('button')
  vi.useFakeTimers()
  try {
    fireEvent.mouseEnter(trigger)
    fireEvent.mouseMove(trigger)
    act(() => {
      vi.advanceTimersByTime(100)
    })
    fireEvent.mouseLeave(trigger, { relatedTarget: document.body })
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(onOpenChange).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})

test('a tooltip closes when the pointer leaves before its content mounts', () => {
  const view = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      {['First', 'Second'].map((label) => (
        <Tooltip key={label} delay={0} restMs={0}>
          <Tooltip.Trigger asChild>
            <button type="button">{label}</button>
          </Tooltip.Trigger>
          <Tooltip.Content>{label} hint</Tooltip.Content>
        </Tooltip>
      ))}
    </ThestralUIProvider>
  )
  const [first, second] = view.getAllByRole('button')
  // Keep both pointer moves in one batch so the first tooltip's portal
  // hasn't committed when its trigger receives mouseleave.
  act(() => {
    fireEvent.mouseEnter(first)
    fireEvent.mouseMove(first)
    fireEvent.mouseLeave(first, { relatedTarget: second })
    fireEvent.mouseEnter(second, { relatedTarget: first })
    fireEvent.mouseMove(second)
  })
  expect(view.getAllByRole('tooltip').map((hint) => hint.textContent)).toEqual([
    'Second hint',
  ])
})

test('a tooltip keeps tracking the pointer across repositioning and releases a replaced trigger', () => {
  const onOpenChange = vi.fn()
  const tooltip = (offset: number, key: string) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Tooltip open offset={offset} onOpenChange={onOpenChange}>
        <Tooltip.Trigger asChild>
          <button key={key} type="button">
            Details
          </button>
        </Tooltip.Trigger>
        <Tooltip.Content>Hint</Tooltip.Content>
      </Tooltip>
    </ThestralUIProvider>
  )
  const view = render(tooltip(0, 'original'))
  const trigger = view.getByRole('button')
  const hint = view.getByRole('tooltip')
  fireEvent.mouseLeave(trigger, { relatedTarget: hint })
  view.rerender(tooltip(12, 'original'))
  expect(view.getByRole('button')).toBe(trigger)
  expect(view.getByRole('tooltip')).toBe(hint)
  expect(onOpenChange).not.toHaveBeenCalled()
  fireEvent.mouseMove(document.body, { clientX: 500, clientY: 500 })
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)

  fireEvent.mouseLeave(trigger, { relatedTarget: hint })
  view.rerender(tooltip(12, 'replacement'))
  expect(view.getByRole('button')).not.toBe(trigger)
  fireEvent.mouseMove(document.body, { clientX: 500, clientY: 500 })
  expect(onOpenChange).toHaveBeenCalledOnce()
})

describe('scoped Popper hover guard', () => {
  test.each([
    ['defaultPrevented', true],
    ['isCanceled', true],
    ['defaultPrevented', false],
    ['isCanceled', false],
  ] as const)(
    '%s keeps the accepted reference and skips repositioning (interaction props: %s)',
    (signal, hasInteractionProps) => {
      const accepted = document.createElement('div')
      const reference = { current: accepted }
      const setReference = vi.fn((node) => {
        reference.current = node
      })
      const update = vi.fn()
      const onHoverReference = vi.fn()
      const guard = vi.fn((event) => {
        if (signal === 'defaultPrevented') event.preventDefault()
        else event.isCanceled = true
      })
      const { getByTestId } = render(
        <ThestralUIProvider config={config} defaultTheme="light">
          <PopperProviderSlow
            scope="grouped-menu"
            refs={{ setReference } as any}
            update={update}
            getReferenceProps={hasInteractionProps ? (props) => props : undefined}
            onHoverReference={onHoverReference}
          >
            <PopperAnchor
              scope="grouped-menu"
              data-testid="rejected-trigger"
              onPointerEnter={guard}
            />
          </PopperProviderSlow>
        </ThestralUIProvider>
      )

      fireEvent.mouseEnter(getByTestId('rejected-trigger'))

      expect(guard).toHaveBeenCalledOnce()
      expect(reference.current).toBe(accepted)
      expect(setReference).not.toHaveBeenCalled()
      expect(update).not.toHaveBeenCalled()
      expect(onHoverReference).not.toHaveBeenCalled()
    }
  )

  test.each([true, false])(
    'accepted hover updates reference before position and hover callback (interaction props: %s)',
    (hasInteractionProps) => {
      const calls: string[] = []
      const setReference = vi.fn(() => calls.push('reference'))
      const { getByTestId } = render(
        <ThestralUIProvider config={config} defaultTheme="light">
          <PopperProviderSlow
            scope="grouped-menu"
            refs={{ setReference } as any}
            update={() => {
              calls.push('update')
            }}
            getReferenceProps={
              hasInteractionProps
                ? (props) => ({
                    ...props,
                    onPointerEnter: () => {
                      calls.push('guard')
                    },
                  })
                : undefined
            }
            onHoverReference={() => {
              calls.push('hover')
            }}
          >
            <PopperAnchor scope="grouped-menu" data-testid="accepted-trigger" />
          </PopperProviderSlow>
        </ThestralUIProvider>
      )

      const trigger = getByTestId('accepted-trigger')
      fireEvent.mouseEnter(trigger)

      expect(setReference).toHaveBeenCalledWith(trigger)
      expect(calls).toEqual(
        hasInteractionProps
          ? ['guard', 'reference', 'update', 'hover']
          : ['reference', 'update']
      )
    }
  )

  test('an asChild consumer can reject a sibling hover', () => {
    const setReference = vi.fn()
    const update = vi.fn()
    const guard = vi.fn((event) => event.preventDefault())
    const { getByTestId } = render(
      <ThestralUIProvider config={config} defaultTheme="light">
        <PopperProviderSlow
          scope="grouped-menu"
          refs={{ setReference } as any}
          update={update}
        >
          <PopperAnchor scope="grouped-menu" asChild>
            <div data-testid="child-trigger" onPointerEnter={guard} />
          </PopperAnchor>
        </PopperProviderSlow>
      </ThestralUIProvider>
    )

    fireEvent.mouseEnter(getByTestId('child-trigger'))

    expect(guard).toHaveBeenCalledOnce()
    expect(setReference).not.toHaveBeenCalled()
    expect(update).not.toHaveBeenCalled()
  })
})

test('changing tooltip stacking preserves the draft and focus in its trigger', () => {
  const hint = (zIndex?: number) => (
    <ThestralUIProvider config={config} defaultTheme="light">
      <Tooltip zIndex={zIndex}>
        <Tooltip.Trigger asChild>
          <input aria-label="Details" />
        </Tooltip.Trigger>
        <Tooltip.Content>More details</Tooltip.Content>
      </Tooltip>
    </ThestralUIProvider>
  )
  const view = render(hint())
  const input = view.getByRole('textbox') as HTMLInputElement
  act(() => input.focus())
  fireEvent.change(input, { target: { value: 'Draft' } })
  for (const zIndex of [100, undefined]) {
    view.rerender(hint(zIndex))
    expect(view.getByRole('textbox')).toBe(input)
    expect(input.value).toBe('Draft')
    expect(document.activeElement).toBe(input)
  }
})
