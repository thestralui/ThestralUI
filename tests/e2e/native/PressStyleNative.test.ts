/**
 * Detox E2E tests for native press style behaviors
 *
 * Tests verify:
 * 1. Press events fire correctly (onPressIn/onPressOut)
 * 2. Press state doesn't get stuck after tap or drag-off
 * 3. Both non-animated and animated (transition) pressables work
 * 4. Actual pixel colors are verified via screenshots
 */

import { by, element, expect, waitFor } from 'detox'
import * as assert from 'assert'
import { getDominantColor, isBlueish } from './utils/colors'
import { remountDirectUseCase } from './utils/navigation'
import { safeLaunchApp } from './utils/detox'

const simple = 'color-test-pressable'
const animated = 'animated-color-test-pressable'

async function waitForRelease(target: string, count: number) {
  const prefix = target === simple ? 'simple' : 'animated'
  await waitFor(element(by.id(`${prefix}-press-out-count`)))
    .toHaveText(`Out: ${count}`)
    .withTimeout(5000)
}

async function tapAndRelease(target: string) {
  await element(by.id(target)).tap()
  await waitForRelease(target, 1)
}

async function dragOff(target: string, count = 1) {
  // The other surface is fully visible and outside the source's press bounds.
  // Hold before moving to exercise an active press leaving its retention area.
  const destination = target === simple ? animated : simple
  await element(by.id(target)).longPressAndDrag(
    500,
    0.5,
    0.5,
    element(by.id(destination)),
    0.5,
    0.5,
    'fast',
    0
  )
  await waitForRelease(target, count)
}

describe('PressStyleNative', () => {
  beforeAll(async () => {
    await safeLaunchApp({
      newInstance: true,
      launchArgs: { directUseCase: 'PressStyleNative' },
    })
    await waitFor(element(by.id('color-test-pressable')))
      .toExist()
      .withTimeout(180000)
  })

  beforeEach(async () => {
    await remountDirectUseCase('color-test-pressable')
  })

  it('should render the test case screen', async () => {
    await expect(element(by.id('color-test-pressable'))).toBeVisible()
    await expect(element(by.id('animated-color-test-pressable'))).toBeVisible()
  })

  describe('press clause without transition', () => {
    it('should fire pressIn and pressOut events on tap', async () => {
      await expect(element(by.id('simple-press-in-count'))).toHaveText('In: 0')
      await expect(element(by.id('simple-press-out-count'))).toHaveText('Out: 0')

      await tapAndRelease(simple)

      await expect(element(by.id('simple-press-in-count'))).toHaveText('In: 1')
      await expect(element(by.id('simple-press-out-count'))).toHaveText('Out: 1')
    })

    it('should not be stuck in pressed state after tap', async () => {
      await tapAndRelease(simple)
      await expect(element(by.id('simple-is-pressed'))).toHaveText('Pressed: NO')
    })

    it('should show blue background at rest', async () => {
      const restScreenshot = await element(by.id('color-test-pressable')).takeScreenshot(
        'color-test-rest'
      )

      const color = getDominantColor(restScreenshot)
      assert.ok(
        isBlueish(color),
        `Expected blue at rest, got RGB(${color.r}, ${color.g}, ${color.b})`
      )
    })

    it('should unpress when finger drags off element', async () => {
      await expect(element(by.id('simple-press-in-count'))).toHaveText('In: 0')
      await expect(element(by.id('simple-press-out-count'))).toHaveText('Out: 0')

      await dragOff(simple)

      await expect(element(by.id('simple-press-in-count'))).toHaveText('In: 1')
      await expect(element(by.id('simple-press-out-count'))).toHaveText('Out: 1')
      await expect(element(by.id('simple-is-pressed'))).toHaveText('Pressed: NO')
    })

    it('should return to blue after drag off', async () => {
      await dragOff(simple)

      const afterDragScreenshot = await element(
        by.id('color-test-pressable')
      ).takeScreenshot('color-test-after-drag')

      const color = getDominantColor(afterDragScreenshot)
      assert.ok(
        isBlueish(color),
        `Expected blue after drag off, got RGB(${color.r}, ${color.g}, ${color.b})`
      )
    })

    it('should handle multiple press-drag-off cycles', async () => {
      await expect(element(by.id('simple-press-in-count'))).toHaveText('In: 0')
      await expect(element(by.id('simple-press-out-count'))).toHaveText('Out: 0')

      for (let i = 0; i < 3; i++) {
        await dragOff(simple, i + 1)
      }

      await expect(element(by.id('simple-press-in-count'))).toHaveText('In: 3')
      await expect(element(by.id('simple-press-out-count'))).toHaveText('Out: 3')
      await expect(element(by.id('simple-is-pressed'))).toHaveText('Pressed: NO')
    })
  })

  describe('press clause with transition (animation driver)', () => {
    it('should fire pressIn and pressOut events on animated pressable', async () => {
      await expect(element(by.id('animated-press-in-count'))).toHaveText('In: 0')
      await expect(element(by.id('animated-press-out-count'))).toHaveText('Out: 0')

      await tapAndRelease(animated)

      await expect(element(by.id('animated-press-in-count'))).toHaveText('In: 1')
      await expect(element(by.id('animated-press-out-count'))).toHaveText('Out: 1')
    })

    it('should not be stuck in pressed state after tap (animated)', async () => {
      await tapAndRelease(animated)
      await expect(element(by.id('animated-is-pressed'))).toHaveText('Pressed: NO')
    })

    it('should show blue background at rest (animated)', async () => {
      await waitFor(element(by.id(animated)))
        .toBeVisible()
        .withTimeout(5000)
      const restScreenshot = await element(
        by.id('animated-color-test-pressable')
      ).takeScreenshot('animated-color-test-rest')

      const color = getDominantColor(restScreenshot)
      assert.ok(
        isBlueish(color),
        `Expected blue at rest (animated), got RGB(${color.r}, ${color.g}, ${color.b})`
      )
    })

    it('should unpress when finger drags off animated element', async () => {
      await expect(element(by.id('animated-press-in-count'))).toHaveText('In: 0')
      await expect(element(by.id('animated-press-out-count'))).toHaveText('Out: 0')

      await dragOff(animated)

      await expect(element(by.id('animated-press-in-count'))).toHaveText('In: 1')
      await expect(element(by.id('animated-press-out-count'))).toHaveText('Out: 1')
      await expect(element(by.id('animated-is-pressed'))).toHaveText('Pressed: NO')
    })
  })
})
