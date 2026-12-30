import { expect, test, vi } from 'vitest'
import { act, render } from '@testing-library/react'
import { createAnimations } from 'thestralui/animations/css'
import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { ThestralUIProvider, View, createThestralUI } from 'thestralui/styling'
import { Spinner } from '@thestralui/ui/components/feedback/spinner/index'

const preference = vi.hoisted(() => {
  let reduced = true
  const listeners = new Set<() => void>()
  const old = window.matchMedia
  window.matchMedia = (query) =>
    query !== '(prefers-reduced-motion: reduce)'
      ? old(query)
      : {
          ...old(query),
          get matches() {
            return reduced
          },
          addListener: (cb) => {
            if (cb) listeners.add(cb as () => void)
          },
          removeListener: (cb) => {
            if (cb) listeners.delete(cb as () => void)
          },
        }
  return (value: boolean) => {
    reduced = value
    listeners.forEach((cb) => cb())
  }
})
const config = createThestralUI({
  ...getDefaultThestralUIConfig(),
  animations: createAnimations({ slow: 'opacity 1000ms linear' }),
})

test('reduced motion stops Spinner and suppresses the authored component transition', () => {
  const cancel = vi.fn()
  const animate = vi.fn(() => ({ cancel }))
  const original = SVGElement.prototype.animate
  Object.defineProperty(SVGElement.prototype, 'animate', {
    value: animate,
    configurable: true,
  })
  const rendered = render(
    <ThestralUIProvider config={config} defaultTheme="light">
      <Spinner />
      <View data-testid="animated" transition="slow" opacity={0.5} />
    </ThestralUIProvider>
  )
  try {
    expect(animate).not.toHaveBeenCalled()
    expect(rendered.getByTestId('animated').style.transition).not.toMatch(/1000ms|1s/)
    act(() => preference(false))
    expect(animate).toHaveBeenCalledOnce()
    expect(rendered.getByTestId('animated').style.transition).toMatch(/1000ms|1s/)
    act(() => preference(true))
    expect(cancel).toHaveBeenCalledOnce()
    expect(rendered.getByTestId('animated').style.transition).not.toMatch(/1000ms|1s/)
  } finally {
    rendered.unmount()
    Object.defineProperty(SVGElement.prototype, 'animate', {
      value: original,
      configurable: true,
    })
  }
})

test('a mounted view can start observing reduced motion when it gains a transition', () => {
  const useAnimations = vi.fn(() => null)
  const dynamicConfig = createThestralUI({
    ...getDefaultThestralUIConfig(),
    animations: { ...createAnimations({ slow: 'opacity 1000ms linear' }), useAnimations },
  })
  const view = (animated: boolean) => (
    <ThestralUIProvider config={dynamicConfig} defaultTheme="light">
      <View {...(animated && { transition: 'slow' })} />
    </ThestralUIProvider>
  )
  const rendered = render(view(false))
  try {
    expect(useAnimations).not.toHaveBeenCalled()
    rendered.rerender(view(true))
    expect(useAnimations).toHaveBeenLastCalledWith(
      expect.objectContaining({
        styleState: expect.objectContaining({ effectiveTransition: '0ms' }),
      })
    )
    act(() => preference(false))
    expect(useAnimations).toHaveBeenLastCalledWith(
      expect.objectContaining({
        styleState: expect.objectContaining({ effectiveTransition: 'slow' }),
      })
    )
  } finally {
    rendered.unmount()
    act(() => preference(true))
  }
})

import { renderToString } from 'react-dom/server'
import { hydrateRoot } from 'react-dom/client'

test('hydration honors reduced motion before any spin and replacement SVGs start once', async () => {
  const cancel = vi.fn()
  const animate = vi.fn(() => ({ cancel }))
  const original = SVGElement.prototype.animate
  Object.defineProperty(SVGElement.prototype, 'animate', {
    value: animate,
    configurable: true,
  })
  const scene = (tag: 'div' | 'span') => (
    <ThestralUIProvider config={config} disableInjectCSS>
      <Spinner render={tag} />
    </ThestralUIProvider>
  )
  const container = document.createElement('div')
  let root: ReturnType<typeof hydrateRoot> | undefined
  try {
    act(() => preference(true))
    container.innerHTML = renderToString(scene('div'))
    await act(async () => {
      root = hydrateRoot(container, scene('div'))
    })
    expect(animate).not.toHaveBeenCalled()
    act(() => preference(false))
    const old = container.querySelector('svg')
    expect(animate).toHaveBeenCalledOnce()
    act(() => root!.render(scene('span')))
    expect(container.querySelector('svg')).not.toBe(old)
    expect(cancel).toHaveBeenCalledOnce()
    expect(animate).toHaveBeenCalledTimes(2)
    expect(animate.mock.contexts[1]).toBe(container.querySelector('svg'))
  } finally {
    act(() => root?.unmount())
    act(() => preference(true))
    Object.defineProperty(SVGElement.prototype, 'animate', {
      value: original,
      configurable: true,
    })
  }
})
