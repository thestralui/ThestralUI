import './configure'
import { act, render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { SystemSymbol, useSystemPreferences } from 'thestralui/glass/native'
import { systemColorTokens } from 'thestralui/glass/native'

test('live contrast updates share a single subscription and symbols retain their browser artwork', () => {
  const changes = new Map<string, (value: boolean) => void>()
  const remove = vi.fn()
  const media = vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
    let matches = false
    const target = new EventTarget()
    changes.set(query, (value) => {
      matches = value
      target.dispatchEvent(Object.assign(new Event('change'), { matches, media: query }))
    })
    return {
      media: query,
      onchange: null,
      get matches() {
        return matches
      },
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: target.addEventListener.bind(target),
      removeEventListener: remove,
      dispatchEvent: target.dispatchEvent.bind(target),
    }
  })
  function Preferences() {
    return <span>{String(useSystemPreferences().increaseContrast)}</span>
  }
  const tree = render(
    <>
      <Preferences />
      <Preferences />
      <SystemSymbol name="bookmark" color="black" size={22}>
        <i data-testid="fallback" />
      </SystemSymbol>
    </>
  )
  try {
    expect(tree.getAllByText('false')).toHaveLength(2)
    act(() => changes.get('(prefers-contrast: more)')!(true))
    expect(tree.getAllByText('true')).toHaveLength(2)
    expect(media).toHaveBeenCalledTimes(4)
    expect(tree.getByTestId('fallback')).toBeTruthy()
    expect(systemColorTokens('light').systemLabel).not.toBe(
      systemColorTokens('dark').systemLabel
    )
  } finally {
    tree.unmount()
    media.mockRestore()
  }
  expect(remove).toHaveBeenCalledTimes(4)
})
