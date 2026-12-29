process.env.THESTRALUI_TARGET = 'web'

import { PresenceContext, usePresence } from '@thestralui/use-presence'
import type { PresenceContextProps } from '@thestralui/web'
import { render } from '@testing-library/react'
import { memo, useMemo } from 'react'
import { describe, expect, test, vi } from 'vitest'

const AnimatedChild = memo(() => {
  const registration = useMemo(() => ({ shouldRegisterPresence: true }), [])
  usePresence(registration)
  return null
})

function PlainChild() {
  const registration = useMemo(() => ({ shouldRegisterPresence: false }), [])
  usePresence(registration)
  return null
}

function LateAnimatedChild({ animated }: { animated: boolean }) {
  const registration = useMemo(() => ({ shouldRegisterPresence: animated }), [animated])
  usePresence(registration)
  return null
}

describe('presence registration', () => {
  test('removing a plain sibling preserves the animated registration', () => {
    let registered = false
    const register = vi.fn(() => {
      registered = true
      return () => {
        registered = false
      }
    })
    const context: PresenceContextProps = {
      id: 'frame',
      isPresent: true,
      register,
    }

    const rendered = render(
      <PresenceContext.Provider value={context}>
        <AnimatedChild />
        <PlainChild />
      </PresenceContext.Provider>
    )

    expect(register).toHaveBeenCalledTimes(1)
    expect(registered).toBe(true)

    rendered.rerender(
      <PresenceContext.Provider value={context}>
        <AnimatedChild />
      </PresenceContext.Provider>
    )

    expect(register).toHaveBeenCalledTimes(1)
    expect(registered).toBe(true)
  })

  test('a registration that widens after mount registers on the next render', () => {
    const register = vi.fn(() => vi.fn())
    const context: PresenceContextProps = {
      id: 'frame',
      isPresent: true,
      register,
    }
    const rendered = render(
      <PresenceContext.Provider value={context}>
        <LateAnimatedChild animated={false} />
      </PresenceContext.Provider>
    )

    expect(register).not.toHaveBeenCalled()
    rendered.rerender(
      <PresenceContext.Provider value={context}>
        <LateAnimatedChild animated />
      </PresenceContext.Provider>
    )
    expect(register).toHaveBeenCalledTimes(1)
  })
})
