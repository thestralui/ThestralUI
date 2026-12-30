import './configure'
import '@thestralui/private-ui/navigation-stack'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, test, vi } from 'vitest'
import { Pressable } from '../../packages/ui/src/components/navigation/navigation-stack/navigation-primitives'

test('a consumed mouse hold suppresses route selection on release', async () => {
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  const select = vi.fn()
  let consume = false
  const hold = vi.fn((event: { preventDefault(): void }) => {
    if (consume) event.preventDefault()
  })
  vi.useFakeTimers()
  try {
    await act(async () => {
      root.render(
        <Pressable href="#route" onPress={select} onLongPress={hold}>
          Route
        </Pressable>
      )
    })
    const link = host.querySelector('a')!
    async function holdMouse() {
      await act(async () => {
        link.dispatchEvent(
          new PointerEvent('pointerdown', {
            bubbles: true,
            pointerType: 'mouse',
            button: 0,
          })
        )
        link.dispatchEvent(
          new MouseEvent('mousedown', {
            bubbles: true,
            button: 0,
            buttons: 1,
            cancelable: true,
          })
        )
        await vi.advanceTimersByTimeAsync(1000)
        link.dispatchEvent(
          new MouseEvent('mouseup', { bubbles: true, button: 0, cancelable: true })
        )
        link.dispatchEvent(
          new MouseEvent('click', {
            bubbles: true,
            button: 0,
            detail: 1,
            cancelable: true,
          })
        )
      })
    }
    await holdMouse()
    expect(hold).toHaveBeenCalledTimes(1)
    expect(select).toHaveBeenCalledTimes(1)
    consume = true
    await holdMouse()
    expect(hold).toHaveBeenCalledTimes(2)
    expect(select).toHaveBeenCalledTimes(1)
  } finally {
    await act(async () => root.unmount())
    host.remove()
    vi.useRealTimers()
  }
})
