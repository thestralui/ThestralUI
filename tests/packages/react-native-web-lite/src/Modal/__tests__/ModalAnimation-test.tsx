import { fireEvent, render } from '@testing-library/react'
import React from 'react'
import { ModalAnimation } from '@thestralui/web/react-native-compat/Modal/ModalAnimation'

declare const expect: typeof import('@jest/globals').expect
declare const test: typeof import('@jest/globals').test

test('the modal keeps its children through exit and ignores child animation events', () => {
  const calls: string[] = []
  const modal = (visible: boolean) => (
    <ModalAnimation
      animationType="fade"
      visible={visible}
      onShow={() => calls.push('show')}
      onDismiss={() => calls.push('dismiss')}
    >
      <span>message</span>
    </ModalAnimation>
  )
  const view = render(modal(true))
  const content = view.getByText('message')
  const container = content.parentElement!
  expect(container.tagName).toBe('DIV')
  // React selects the prefixed event in DOMs with WebKit styles but no
  // AnimationEvent constructor, including jsdom.
  const eventName =
    !('AnimationEvent' in window) && 'WebkitAnimation' in container.style
      ? 'webkitAnimationEnd'
      : 'animationend'
  const finish = (node: Element) =>
    fireEvent(node, new Event(eventName, { bubbles: true }))
  finish(content)
  expect(calls).toEqual([])
  finish(container)
  expect(calls).toEqual(['show'])
  view.rerender(modal(false))
  expect(view.getByText('message')).toBe(content)
  finish(container)
  expect(calls).toEqual(['show', 'dismiss'])
  expect(view.queryByText('message')).toBeNull()
})
