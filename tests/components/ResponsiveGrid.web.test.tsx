import '@testing-library/jest-dom'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { createThestralUI, ThestralUIProvider } from '@thestralui/core'
import { ContentContainer, ResponsiveGrid, YStack } from '@thestralui/stacks'
import { render } from '@testing-library/react'
import { expect, test } from 'vitest'

const config = createThestralUI(getDefaultThestralUIConfig('web'))

test('a centered content column admits narrow viewports and its grid fills the available columns', () => {
  const page = render(
    <ThestralUIProvider config={config}>
      <ContentContainer testID="content">
        <ResponsiveGrid minColumnWidth={200} gap={18} testID="cards">
          <YStack testID="first" />
          <YStack testID="second" />
        </ResponsiveGrid>
      </ContentContainer>
    </ThestralUIProvider>
  )
  expect(page.getByTestId('content')).toHaveStyle({
    width: '100%',
    maxWidth: '1120px',
    alignSelf: 'center',
    paddingInline: '24px',
  })
  const cards = page.getByTestId('cards')
  const css = getComputedStyle(cards)
  expect(css.display).toBe('grid')
  expect(css.gridTemplateColumns).toBe('repeat(auto-fill, minmax(min(100%, 200px), 1fr))')
  expect(css.gap).toBe('18px')
  expect(css.alignItems).toBe('stretch')
  expect(Array.from(cards.children)).toEqual([
    page.getByTestId('first'),
    page.getByTestId('second'),
  ])
})

test('ContentContainer centers narrow viewports and ResponsiveGrid fills the available columns', () => {
  const grid = (minimum: number, gap: number) => (
    <ThestralUIProvider config={config}>
      <ContentContainer testID="column" maxWidth={360}>
        <ResponsiveGrid minColumnWidth={minimum} gap={gap} testID="responsive">
          <YStack testID="card" />
        </ResponsiveGrid>
      </ContentContainer>
    </ThestralUIProvider>
  )
  const page = render(grid(240, 12))
  const card = page.getByTestId('card')
  const cells = page.getByTestId('responsive')
  expect(page.getByTestId('column')).toHaveStyle({
    maxWidth: '360px',
    alignSelf: 'center',
  })
  expect(getComputedStyle(cells).gridTemplateColumns).toContain('240px')
  page.rerender(grid(0, -4))
  expect(getComputedStyle(cells).gridTemplateColumns).toBe(
    'repeat(auto-fill, minmax(min(100%, 1px), 1fr))'
  )
  expect(getComputedStyle(cells).gap).toMatch(/^0(?:px)?$/)
  expect(page.getByTestId('card')).toBe(card)
})
