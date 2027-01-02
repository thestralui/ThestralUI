import '@testing-library/jest-dom'

import { Chip, TagGroup } from 'thestralui'
import { ChipContent } from '@thestralui/private-ui/chip'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, createThestralUI } from 'thestralui/styling'
import { act, fireEvent, render, waitFor, within } from '@testing-library/react'
import { useState, type PropsWithChildren } from 'react'
import { expect, it, vi } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig())

function Provider({ children }: PropsWithChildren) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      {children}
    </ThestralUIProvider>
  )
}

it('exposes independent selection and removal actions for a standalone chip', () => {
  const select = vi.fn()
  const remove = vi.fn()
  const { getByRole, getByTestId } = render(
    <Chip
      defaultSelected
      icon={
        <span aria-hidden="true" data-testid="icon">
          ★
        </span>
      }
      onSelectedChange={select}
      onRemove={remove}
      removeLabel="Clear favorite"
      messages={{ removeMark: '−' }}
    >
      Favorite
    </Chip>,
    { wrapper: Provider }
  )
  const chip = getByRole('button', { name: 'Favorite', pressed: true })
  expect(getByTestId('icon')).toBeVisible()
  const close = getByRole('button', { name: 'Clear favorite' })
  expect(chip).toHaveAttribute('type', 'button')
  expect(close).toHaveAttribute('type', 'button')
  expect(within(close).getByText('−')).toHaveAttribute('aria-hidden', 'true')
  expect(chip).not.toContainElement(close)
  fireEvent.click(close)
  expect(remove).toHaveBeenCalledOnce()
  expect(select).not.toHaveBeenCalled()
  fireEvent.click(chip)
  expect(select).toHaveBeenCalledWith(false)
  expect(chip).toHaveAttribute('aria-pressed', 'false')
})

it('places decorative leading and trailing symbols on either side of the accessible name', () => {
  const view = render(
    <Chip
      icon={<svg data-testid="filter-icon" />}
      trailingIcon={<svg data-testid="disclosure-icon" />}
    >
      Filters
    </Chip>,
    { wrapper: Provider }
  )
  const button = view.getByRole('button', { name: 'Filters' })
  const label = within(button).getByText('Filters')
  const leading = view.getByTestId('filter-icon')
  const trailing = view.getByTestId('disclosure-icon')
  expect(leading.closest('[aria-hidden="true"]')).toBeTruthy()
  expect(trailing.closest('[aria-hidden="true"]')).toBeTruthy()
  expect(
    leading.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING
  ).toBeTruthy()
  expect(
    label.compareDocumentPosition(trailing) & Node.DOCUMENT_POSITION_FOLLOWING
  ).toBeTruthy()
})

it('shares ChipContent with custom chip surfaces through the private entry', () => {
  const view = render(
    <button type="button">
      <ChipContent icon="+" trailingIcon="×">
        Dining
      </ChipContent>
    </button>,
    { wrapper: Provider }
  )
  const button = view.getByRole('button', { name: 'Dining' })
  expect(button.textContent).toBe('+Dining×')
})

it('tracks multiple choices and respects a controlled single value', () => {
  const change = vi.fn()
  const children = (
    <>
      <Chip value="mint">Mint</Chip>
      <Chip value="sage">Sage</Chip>
    </>
  )
  const { getByRole, rerender } = render(
    <TagGroup aria-label="Herbs" defaultValue={['sage']} onValueChange={change}>
      {children}
    </TagGroup>,
    { wrapper: Provider }
  )
  const group = within(getByRole('group', { name: 'Herbs' }))
  fireEvent.click(group.getByRole('button', { name: 'Mint', pressed: false }))
  expect(change).toHaveBeenLastCalledWith(['sage', 'mint'])
  fireEvent.click(group.getByRole('button', { name: 'Sage', pressed: true }))
  expect(change).toHaveBeenLastCalledWith(['mint'])
  expect(group.getByRole('button', { name: 'Mint' })).toHaveAttribute(
    'aria-pressed',
    'true'
  )

  function single(value: string) {
    return (
      <TagGroup
        key="single"
        aria-label="Herbs"
        type="single"
        value={value}
        onValueChange={change}
      >
        {children}
      </TagGroup>
    )
  }
  rerender(single('sage'))
  fireEvent.click(getByRole('button', { name: 'Mint', pressed: false }))
  expect(change).toHaveBeenLastCalledWith('mint')
  expect(getByRole('button', { name: 'Sage' })).toHaveAttribute('aria-pressed', 'true')
  rerender(single('mint'))
  expect(getByRole('button', { name: 'Mint' })).toHaveAttribute('aria-pressed', 'true')
  expect(getByRole('button', { name: 'Sage' })).toHaveAttribute('aria-pressed', 'false')
})

it('disables selection and removal when the group is disabled', () => {
  const change = vi.fn()
  const remove = vi.fn()
  const { getByRole } = render(
    <TagGroup disabled defaultValue={['mint']} onValueChange={change} onRemove={remove}>
      <Chip value="mint">Mint</Chip>
    </TagGroup>,
    { wrapper: Provider }
  )
  const chip = getByRole('button', { name: 'Mint', pressed: true })
  const close = getByRole('button', { name: 'Remove Mint' })
  expect(chip).toBeDisabled()
  expect(close).toBeDisabled()
  fireEvent.click(chip)
  fireEvent.click(close)
  fireEvent.keyDown(chip, { key: 'Delete' })
  expect(change).not.toHaveBeenCalled()
  expect(remove).not.toHaveBeenCalled()
})

it('roves in reading order across enabled chips in RTL', async () => {
  const { getByRole } = render(
    <TagGroup dir="rtl" aria-label="Herbs">
      <Chip value="mint">Mint</Chip>
      <Chip value="sage" disabled>
        Sage
      </Chip>
      <Chip value="dill">Dill</Chip>
      <Chip value="basil">Basil</Chip>
    </TagGroup>,
    { wrapper: Provider }
  )
  const mint = getByRole('button', { name: 'Mint' })
  const dill = getByRole('button', { name: 'Dill' })
  const basil = getByRole('button', { name: 'Basil' })
  act(() => mint.focus())
  fireEvent.keyDown(mint, { key: 'ArrowLeft' })
  await waitFor(() => expect(dill).toHaveFocus())
  expect(dill).toHaveAttribute('tabindex', '0')
  expect(mint).toHaveAttribute('tabindex', '-1')
  fireEvent.keyDown(dill, { key: 'ArrowRight' })
  await waitFor(() => expect(mint).toHaveFocus())
  fireEvent.keyDown(mint, { key: 'End' })
  await waitFor(() => expect(basil).toHaveFocus())
  fireEvent.keyDown(basil, { key: 'Home' })
  await waitFor(() => expect(mint).toHaveFocus())
})

it('keeps focus on a remaining chip after Delete and Backspace', async () => {
  const remove = vi.fn()
  function RemovableGroup() {
    const [items, setItems] = useState(['Mint', 'Dill', 'Sage'])
    return (
      <TagGroup
        aria-label="Herbs"
        onRemove={(value) => {
          remove(value)
          setItems((old) => old.filter((item) => item !== value))
        }}
      >
        {items.map((item) => (
          <Chip key={item} value={item}>
            {item}
          </Chip>
        ))}
      </TagGroup>
    )
  }
  const { getByRole, queryByRole } = render(<RemovableGroup />, { wrapper: Provider })
  const dill = getByRole('button', { name: 'Dill' })
  const sage = getByRole('button', { name: 'Sage' })
  act(() => dill.focus())
  fireEvent.keyDown(dill, { key: 'Delete' })
  expect(remove).toHaveBeenLastCalledWith('Dill')
  expect(queryByRole('button', { name: 'Dill' })).toBeNull()
  await waitFor(() => expect(sage).toHaveFocus())
  fireEvent.keyDown(sage, { key: 'Backspace' })
  expect(remove.mock.calls).toEqual([['Dill'], ['Sage']])
  await waitFor(() => expect(getByRole('button', { name: 'Mint' })).toHaveFocus())
})

it('removes the browser button border on both targets without a page reset', () => {
  const tree = render(<Chip onRemove={() => {}}>Mint</Chip>, { wrapper: Provider })
  for (const name of ['Mint', 'Remove Mint']) {
    const button = tree.getByRole('button', { name })
    expect.soft(getComputedStyle(button).borderTopWidth).toBe('0px')
  }
})
