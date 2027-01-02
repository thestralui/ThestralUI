import { cleanup, render } from '@testing-library/react'
import {
  CloseMark,
  ControlSymbol,
} from '@thestralui/ui/components/media/icon/control-symbol'
import { Button } from 'thestralui/button'
import { TypographyProvider } from 'thestralui/styling'
import { afterEach, expect, test } from 'vitest'
import { wrap } from './controlFixture'

afterEach(cleanup)

test('scales the symbol frame and ink in root text units, except for fixed slots', () => {
  const page = render(
    wrap(
      <TypographyProvider scale={1.25}>
        <ControlSymbol name="right" />
        <ControlSymbol name="check" size={14} />
        <ControlSymbol name="plus" baseSize="label" />
      </TypographyProvider>
    )
  )
  const arrow = page.getByTestId('symbol-right')
  expect(getComputedStyle(arrow).width).toBe('1.25rem')
  const ink = getComputedStyle(arrow.firstElementChild!)
  expect(ink.width).toMatch(/rem$/)
  expect(parseFloat(ink.width)).toBeCloseTo(0.5875)
  expect(ink.borderRightWidth).toMatch(/rem$/)
  expect(getComputedStyle(page.getByTestId('symbol-check')).width).toBe('14px')
  expect(getComputedStyle(page.getByTestId('symbol-plus')).width).toBe('1.171875rem')
})

test('a button preset follows root text size while explicit icon sizes still win', () => {
  function CustomIcon({ size }: { size?: number }) {
    return <span data-testid="custom-icon" data-size={size} />
  }
  const page = render(
    wrap(
      <>
        <Button icon={<CustomIcon />}>Custom</Button>
        <Button icon={<CloseMark />}>Clear</Button>
        <Button icon={<ControlSymbol name="right" />}>Next</Button>
        <Button icon={<ControlSymbol name="down" />} iconSize={28}>
          Expand
        </Button>
        <Button icon={<ControlSymbol name="up" size={12} />}>Collapse</Button>
      </>
    )
  )
  expect(Number(page.getByTestId('custom-icon').dataset.size)).toBeGreaterThan(0)
  expect(getComputedStyle(page.getByTestId('symbol-close')).width).toMatch(/rem$/)
  expect(getComputedStyle(page.getByTestId('symbol-right')).width).toMatch(/rem$/)
  expect(getComputedStyle(page.getByTestId('symbol-down')).width).toBe('28px')
  expect(getComputedStyle(page.getByTestId('symbol-up')).width).toBe('12px')
})
