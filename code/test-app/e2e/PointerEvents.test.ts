/**
 * Native tests for pointer events
 * Verifies touch events map correctly to pointer events on native
 */

import { by, element, expect, waitFor } from 'detox'
import { remountDirectUseCase } from './utils/navigation'
import { safeLaunchApp } from './utils/detox'

describe('PointerEvents', () => {
  beforeAll(async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'PointerEventsCase' },
    })
    await waitFor(element(by.id('pointer-events-root')))
      .toExist()
      .withTimeout(180000)
  })

  beforeEach(async () => {
    await remountDirectUseCase('pointer-events-root')
  })

  it('should render the test case', async () => {
    await expect(element(by.id('pointer-target'))).toExist()
    await expect(element(by.id('down-count'))).toHaveText('Down: 0')
    await expect(element(by.id('up-count'))).toHaveText('Up: 0')
  })

  it('should fire pointerDown and pointerUp on tap', async () => {
    await element(by.id('pointer-target')).tap()

    await expect(element(by.id('down-count'))).toHaveText('Down: 1')
    await expect(element(by.id('up-count'))).toHaveText('Up: 1')
  })

  it('should fire pointerEnter on touch start', async () => {
    await element(by.id('pointer-target')).tap()

    await expect(element(by.id('enter-count'))).toHaveText('Enter: 1')
  })

  it('should fire pointerLeave on touch end', async () => {
    await element(by.id('pointer-target')).tap()

    await expect(element(by.id('leave-count'))).toHaveText('Leave: 1')
  })

  it('should fire pointerMove during drag', async () => {
    // Start on the right side of the square, clear of Android's left-edge Back gesture.
    await element(by.id('pointer-target')).swipe('left', 'slow', 0.2, 0.8, 0.5)
    await waitFor(element(by.id('move-count')))
      .not.toHaveText('Move: 0')
      .withTimeout(3000)
  })

  it('should fire pointerLeave when dragging off element', async () => {
    await element(by.id('pointer-target')).swipe('right', 'slow', 0.65, 0.5, 0.5)
    await waitFor(element(by.id('leave-count')))
      .toHaveText('Leave: 1')
      .withTimeout(3000)
    await expect(element(by.id('drag-leave-count'))).toHaveText('DragLeave: 1')
  })

  it('should handle multiple tap cycles', async () => {
    await element(by.id('pointer-target')).tap()
    await element(by.id('pointer-target')).tap()
    await element(by.id('pointer-target')).tap()

    await expect(element(by.id('down-count'))).toHaveText('Down: 3')
    await expect(element(by.id('up-count'))).toHaveText('Up: 3')
    await expect(element(by.id('enter-count'))).toHaveText('Enter: 3')
    await expect(element(by.id('leave-count'))).toHaveText('Leave: 3')
  })

  it('should receive moves outside bounds when pointer is captured', async () => {
    await expect(element(by.id('capture-outside-count'))).toHaveText('CapOutside: 0')
    await element(by.id('capture-target')).swipe('right', 'slow', 0.65, 0.5, 0.5)
    await waitFor(element(by.id('capture-outside-count')))
      .not.toHaveText('CapOutside: 0')
      .withTimeout(3000)
    await expect(element(by.id('capture-move-count'))).not.toHaveText('CapMove: 0')
  })
})
