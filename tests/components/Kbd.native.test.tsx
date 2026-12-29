import { render } from '@testing-library/react-native'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, Theme, ThestralUIProvider } from 'thestralui/styling'
import { Kbd } from '@thestralui/private-ui/kbd'
import type { ReactNode } from 'react'
import { expect, test, vi } from 'vitest'

vi.hoisted(() => {
  require('react-native').Platform.OS = 'ios'
})
vi.mock('react-native', async (load) => ({
  ...(await load<typeof import('react-native')>()),
  Platform: require('react-native').Platform,
}))

const config = createThestralUI({
  ...getDefaultThestralUIConfig('native'),
  themes: {
    light: { color: '#222222', background: '#eeeeee' },
    dark: { color: '#eeeeee', background: '#222222' },
    dark_blue: { color: '#abcdef', background: '#112233' },
  },
})

function wrapper({ children }: { children: ReactNode }) {
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      {children}
    </ThestralUIProvider>
  )
}

test('iOS displays Command and forwards accessibility props to the native text', () => {
  const { getByTestId, rerender } = render(
    <Kbd testID="shortcut" keys={['Mod', 'K']} accessibilityHint="Search commands" />,
    { wrapper }
  )
  const node = getByTestId('shortcut', { includeHiddenElements: true })
  expect(node.type).toBe('Text')
  expect(node.children).toEqual(['⌘K'])
  expect(Object.assign({}, ...[node.props.style].flat(Infinity))).toMatchObject({
    writingDirection: 'ltr',
    alignSelf: 'center',
    textAlign: 'center',
  })
  expect(node.props).toMatchObject({
    accessible: true,
    accessibilityRole: 'text',
    accessibilityLabel: 'Command + K',
    accessibilityHint: 'Search commands',
  })
  rerender(<Kbd testID="shortcut" keys={['Mod', 'K']} accessibilityLabel="Open search" />)
  expect(
    getByTestId('shortcut', { includeHiddenElements: true }).props.accessibilityLabel
  ).toBe('Open search')
})

test('native text resolves scheme, sub-theme and size tokens', () => {
  const { getByTestId } = render(
    <>
      <Kbd testID="small" size="small">
        J
      </Kbd>
      <Kbd testID="default">J</Kbd>
      <Theme name="dark">
        <Kbd testID="medium" size="medium">
          J
        </Kbd>
        <Theme name="blue">
          <Kbd testID="large" size="large">
            J
          </Kbd>
        </Theme>
      </Theme>
    </>,
    { wrapper }
  )
  const style = (id: string) =>
    Object.assign(
      {},
      ...[getByTestId(id, { includeHiddenElements: true }).props.style].flat(Infinity)
    )
  expect(style('small')).toMatchObject({
    fontSize: 12,
    backgroundColor: '#eeeeee',
    color: '#222222',
  })
  expect(style('default').fontSize).toBe(14)
  expect(style('medium')).toMatchObject({
    fontSize: 14,
    backgroundColor: '#222222',
    color: '#eeeeee',
  })
  expect(style('large')).toMatchObject({
    fontSize: 16,
    backgroundColor: '#112233',
    color: '#abcdef',
  })
})
